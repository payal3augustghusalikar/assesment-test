import type {
  AgentFinding,
  AgentKey,
  AgentOutput,
  AutonomyMode,
  OnboardingCase,
  ReviewWorkflow,
} from "../domain/contracts.js";
import { agentOutputSchemas } from "../agents/agent-contracts.js";
import type { Agent } from "../agents/agent-contracts.js";
import type {
  DocumentCompletenessInput,
  IdentityConsistencyInput,
  RecommendationInput,
  RiskIndicatorInput,
} from "../agents/agent-contracts.js";
import {
  DocumentCompletenessAgent,
  IdentityConsistencyAgent,
  RecommendationAgent,
  RiskIndicatorAgent,
} from "../agents/mock-agents.js";
import { CaseRepository } from "../repositories/case-repository.js";
import { ReviewRepository } from "../repositories/review-repository.js";

const MAX_AGENT_ATTEMPTS = 2;

export interface ReviewAgents {
  documents: Agent<DocumentCompletenessInput, "document_completeness">;
  identity: Agent<IdentityConsistencyInput, "identity_consistency">;
  risk: Agent<RiskIndicatorInput, "risk_indicator">;
  recommendation: Agent<RecommendationInput, "recommendation">;
}

export function createMockAgents(): ReviewAgents {
  return {
    documents: new DocumentCompletenessAgent(),
    identity: new IdentityConsistencyAgent(),
    risk: new RiskIndicatorAgent(),
    recommendation: new RecommendationAgent(),
  };
}

export class ReviewOrchestrator {
  constructor(
    private readonly cases: CaseRepository,
    private readonly reviews: ReviewRepository,
    private readonly agents: ReviewAgents = createMockAgents(),
    private readonly maxAttempts = MAX_AGENT_ATTEMPTS,
  ) {}

  async execute(review: ReviewWorkflow): Promise<ReviewWorkflow> {
    const onboardingCase = this.cases.findById(review.caseId);
    if (!onboardingCase) {
      this.reviews.setStatus(review.id, "failed", "Workflow stopped because its onboarding case no longer exists.", "workflow_failed");
      return this.requireWorkflow(review.id);
    }

    this.reviews.setStatus(review.id, "running", "Supervisor started the review workflow.", "workflow_started");

    try {
      const documentOutput = await this.executeAgent(
        review.id,
        this.agents.documents,
        { supportingDocuments: onboardingCase.supportingDocuments },
      );
      if (!documentOutput) return this.routeForManualReview(review.id, "Document Completeness Agent did not produce a valid complete result after retries.");

      const identityOutput = await this.executeAgent(
        review.id,
        this.agents.identity,
        {
          identityDetails: onboardingCase.identityDetails,
          addressDetails: onboardingCase.addressDetails,
        },
      );
      if (!identityOutput) return this.routeForManualReview(review.id, "Identity Consistency Agent did not produce a valid complete result after retries.");

      const riskInput: RiskIndicatorInput = {
        riskIndicators: onboardingCase.riskIndicators,
        documentFindings: documentOutput.findings,
        identityFindings: identityOutput.findings,
      };
      const riskOutput = await this.executeAgent(review.id, this.agents.risk, riskInput);
      if (!riskOutput) return this.routeForManualReview(review.id, "Risk Indicator Agent did not produce a valid complete result after retries.");

      const recommendationInput: RecommendationInput = {
        riskIndicators: onboardingCase.riskIndicators,
        documentOutput,
        identityOutput,
        riskOutput,
      };
      const recommendationOutput = await this.executeAgent(
        review.id,
        this.agents.recommendation,
        recommendationInput,
      );
      if (!recommendationOutput) return this.routeForManualReview(review.id, "Recommendation Agent did not produce a valid complete result after retries.");

      const { outcome, basis } = recommendationOutput.details;
      this.reviews.saveRecommendation(review.id, outcome, basis);

      const needsExceptionReview = hasExceptionFindings([
        documentOutput,
        identityOutput,
        riskOutput,
        recommendationOutput,
      ]);
      const nextStatus = getSuccessfulTerminalOrWaitState(review.autonomyMode, needsExceptionReview);
      const eventType = nextStatus === "awaiting_human_approval"
        ? "awaiting_human_approval"
        : nextStatus === "awaiting_manual_review"
          ? "awaiting_manual_review"
          : "workflow_completed";
      const message = nextStatus === "awaiting_human_approval"
        ? "Recommendation is ready and awaits human approval."
        : nextStatus === "awaiting_manual_review"
          ? "An exception was found; workflow awaits human review."
          : "Review completed under exception-only mode; no exception was detected.";
      this.reviews.setStatus(review.id, nextStatus, message, eventType);
      return this.requireWorkflow(review.id);
    } catch (error) {
      const reason = error instanceof Error ? error.message : "Unknown orchestration error.";
      this.reviews.setStatus(review.id, "failed", `Supervisor stopped after an unexpected orchestration error: ${reason}`, "workflow_failed");
      return this.requireWorkflow(review.id);
    }
  }

  async runAgent<I, K extends AgentKey>(
    reviewId: string,
    agent: Agent<I, K>,
    input: I,
  ): Promise<(AgentOutput & { agent: K }) | null> {
    for (let attempt = 1; attempt <= this.maxAttempts; attempt += 1) {
      const runId = this.reviews.startAgentRun(reviewId, agent.key, attempt, input);
      try {
        const rawOutput: unknown = await agent.run(input);
        const parsed = agentOutputSchemas[agent.key].safeParse(rawOutput);
        if (!parsed.success) {
          const detail = parsed.error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`).join("; ");
          this.reviews.failAgentRun(runId, reviewId, agent.key, "failed", `Output validation failed: ${detail}`, attempt);
          continue;
        }

        if (parsed.data.agent !== agent.key) {
          this.reviews.failAgentRun(runId, reviewId, agent.key, "failed", "Output agent discriminator did not match the executing agent.", attempt);
          continue;
        }

        if (parsed.data.completion === "incomplete") {
          this.reviews.failAgentRun(runId, reviewId, agent.key, "incomplete", "Agent marked its structured output incomplete.", attempt);
          continue;
        }

        const output = parsed.data as AgentOutput & { agent: K };
        this.reviews.completeAgentRun(runId, reviewId, agent.key, output);
        return output;
      } catch (error) {
        const reason = error instanceof Error ? error.message : "Unknown agent execution error.";
        this.reviews.failAgentRun(runId, reviewId, agent.key, "failed", reason, attempt);
      }
    }

    return null;
  }

  private async executeAgent<I, K extends AgentKey>(
    reviewId: string,
    agent: Agent<I, K>,
    input: I,
  ): Promise<(AgentOutput & { agent: K }) | null> {
    return this.runAgent(reviewId, agent, input);
  }

  private routeForManualReview(reviewId: string, reason: string): ReviewWorkflow {
    this.reviews.setStatus(reviewId, "awaiting_manual_review", reason, "awaiting_manual_review");
    return this.requireWorkflow(reviewId);
  }

  private requireWorkflow(reviewId: string): ReviewWorkflow {
    const workflow = this.reviews.findById(reviewId);
    if (!workflow) throw new Error("Review workflow disappeared during orchestration.");
    return workflow;
  }
}

export function getSuccessfulTerminalOrWaitState(
  autonomyMode: AutonomyMode,
  needsExceptionReview: boolean,
): "awaiting_human_approval" | "awaiting_manual_review" | "completed" {
  if (autonomyMode === "human_approval_required") return "awaiting_human_approval";
  return needsExceptionReview ? "awaiting_manual_review" : "completed";
}

function hasExceptionFindings(outputs: AgentOutput[]): boolean {
  return outputs.some((output) => output.findings.some(
    (finding: AgentFinding) => finding.severity === "warning" || finding.severity === "critical",
  ));
}
