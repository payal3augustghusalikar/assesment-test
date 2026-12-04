import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import type { Agent } from "../src/agents/agent-contracts.js";
import type { DocumentCompletenessInput } from "../src/agents/agent-contracts.js";
import type { AgentOutput } from "../src/domain/contracts.js";
import { seedSyntheticCases } from "../src/db/seed-synthetic-cases.js";
import { SqliteDatabase } from "../src/db/sqlite-database.js";
import { CaseRepository } from "../src/repositories/case-repository.js";
import { ReviewRepository } from "../src/repositories/review-repository.js";
import { createMockAgents, ReviewOrchestrator } from "../src/services/review-orchestrator.js";
import { ReviewService } from "../src/services/review-service.js";

const databases: SqliteDatabase[] = [];

afterEach(() => {
  for (const database of databases.splice(0)) database.close();
});

function setup() {
  const database = new SqliteDatabase(":memory:");
  databases.push(database);
  const cases = new CaseRepository(database.connection);
  const reviews = new ReviewRepository(database.connection);
  seedSyntheticCases(cases);
  const orchestrator = new ReviewOrchestrator(cases, reviews);
  const service = new ReviewService(cases, reviews, orchestrator);
  return { cases, reviews, service };
}

test("clean synthetic sample completes in exception-only mode with recommendation and trace", async () => {
  const { cases, service } = setup();
  const sample = cases.list()[0];
  assert.ok(sample);

  const review = await service.create({ caseId: sample.id, autonomyMode: "human_review_on_exception" });

  assert.equal(review.status, "completed");
  assert.equal(review.recommendation?.outcome, "approve");
  assert.equal(review.agentRuns.length, 4);
  assert.ok(review.trace.some((event) => event.type === "agent_started"));
  assert.ok(review.trace.some((event) => event.type === "workflow_completed"));
});

test("human-approval mode waits for sign-off and records the reviewer transition", async () => {
  const { cases, service } = setup();
  const sample = cases.list()[0];
  assert.ok(sample);
  const pending = await service.create({ caseId: sample.id, autonomyMode: "human_approval_required" });

  assert.equal(pending.status, "awaiting_human_approval");
  const completed = service.approve(pending.id, true, "Synthetic review sign-off.");
  assert.equal(completed.status, "completed");
  assert.ok(completed.trace.some((event) => event.type === "recommendation_approved"));
});

test("exception-only mode routes missing-document findings to manual review", async () => {
  const { cases, service } = setup();
  const sample = cases.list()[0];
  assert.ok(sample);
  const caseWithMissingDocument = cases.create({
    customerProfile: sample.customerProfile,
    identityDetails: sample.identityDetails,
    addressDetails: sample.addressDetails,
    employmentOrCompany: sample.employmentOrCompany,
    supportingDocuments: sample.supportingDocuments.map(({ id: _id, ...document }, index) => ({
      ...document,
      provided: index === 0 ? false : document.provided,
    })),
    riskIndicators: sample.riskIndicators.map(({ id: _id, ...indicator }) => indicator),
  });

  const review = await service.create({ caseId: caseWithMissingDocument.id, autonomyMode: "human_review_on_exception" });

  assert.equal(review.status, "awaiting_manual_review");
  assert.equal(review.recommendation?.outcome, "refer_for_manual_review");
  const completed = service.completeManualReview(review.id, "Synthetic manual review acknowledged.");
  assert.equal(completed.status, "completed");
  assert.ok(completed.trace.some((event) => event.type === "manual_review_completed"));
});

test("incomplete agent output is retried and stops safely at manual review", async () => {
  const { cases, reviews } = setup();
  const sample = cases.list()[0];
  assert.ok(sample);
  let attempts = 0;
  const mockAgents = createMockAgents();
  const originalAgent = mockAgents.documents;
  const incompleteAgent: Agent<DocumentCompletenessInput, "document_completeness"> = {
    key: originalAgent.key,
    goal: originalAgent.goal,
    async run(): Promise<AgentOutput & { agent: "document_completeness" }> {
      attempts += 1;
      return {
        agent: "document_completeness",
        completion: "incomplete",
        summary: "Synthetic incomplete output for test coverage.",
        findings: [],
        details: { missingDocuments: [] },
      };
    },
  };
  mockAgents.documents = incompleteAgent;
  const orchestrator = new ReviewOrchestrator(cases, reviews, mockAgents);
  const created = reviews.create({ caseId: sample.id, autonomyMode: "human_review_on_exception" });

  const result = await orchestrator.execute(created);

  assert.equal(attempts, 2);
  assert.equal(result.status, "awaiting_manual_review");
  assert.equal(result.recommendation, null);
  assert.equal(result.agentRuns.filter((run) => run.agent === "document_completeness").length, 2);
  assert.ok(result.agentRuns.every((run) => run.status === "incomplete"));
});
