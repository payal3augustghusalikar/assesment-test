import { randomUUID } from "node:crypto";
import type { Database as SqliteConnection } from "better-sqlite3";
import type {
  AgentKey,
  AgentOutput,
  AgentRun,
  AgentRunStatus,
  AutonomyMode,
  CreateReviewInput,
  ExecutionTraceEvent,
  FinalRecommendation,
  RecommendationOutcome,
  ReviewStatus,
  ReviewWorkflow,
} from "../domain/contracts.js";

type ReviewRow = {
  id: string;
  case_id: string;
  autonomy_mode: AutonomyMode;
  status: ReviewStatus;
  created_at: string;
  updated_at: string;
};

type AgentRunRow = {
  id: string;
  agent_key: AgentKey;
  status: AgentRunStatus;
  attempt: number;
  input_json: string | null;
  output_json: string | null;
  error: string | null;
  started_at: string | null;
  completed_at: string | null;
};

type RecommendationRow = {
  outcome: RecommendationOutcome;
  basis_json: string;
  created_at: string;
};

type TraceRow = {
  id: string;
  sequence: number;
  event_type: string;
  message: string;
  metadata_json: string | null;
  occurred_at: string;
};

export class ReviewRepository {
  constructor(private readonly db: SqliteConnection) {}

  create(input: CreateReviewInput): ReviewWorkflow {
    const id = randomUUID();
    const timestamp = new Date().toISOString();
    const createWorkflow = this.db.transaction(() => {
      this.db.prepare(`
        INSERT INTO review_workflows (id, case_id, autonomy_mode, status, created_at, updated_at)
        VALUES (?, ?, ?, 'queued', ?, ?)
      `).run(id, input.caseId, input.autonomyMode, timestamp, timestamp);

      this.db.prepare(`
        INSERT INTO review_trace (id, review_id, sequence, event_type, message, metadata_json, occurred_at)
        VALUES (?, ?, 1, 'workflow_created', ?, ?, ?)
      `).run(
        randomUUID(),
        id,
        "Review workflow created and queued for orchestration.",
        JSON.stringify({ autonomyMode: input.autonomyMode }),
        timestamp,
      );
    });

    createWorkflow();
    const workflow = this.findById(id);
    if (!workflow) {
      throw new Error("Created review workflow could not be read back from the database.");
    }
    return workflow;
  }

  findById(id: string): ReviewWorkflow | null {
    const row = this.db.prepare("SELECT * FROM review_workflows WHERE id = ?").get(id) as ReviewRow | undefined;
    if (!row) {
      return null;
    }

    const runs = this.db.prepare(`
      SELECT id, agent_key, status, attempt, input_json, output_json, error, started_at, completed_at
      FROM agent_runs WHERE review_id = ? ORDER BY rowid
    `).all(id) as AgentRunRow[];
    const recommendation = this.db.prepare(`
      SELECT outcome, basis_json, created_at FROM final_recommendations WHERE review_id = ?
    `).get(id) as RecommendationRow | undefined;
    const traceRows = this.db.prepare(`
      SELECT id, sequence, event_type, message, metadata_json, occurred_at
      FROM review_trace WHERE review_id = ? ORDER BY sequence
    `).all(id) as TraceRow[];

    const agentRuns: AgentRun[] = runs.map((run) => ({
      id: run.id,
      agent: run.agent_key,
      status: run.status,
      attempt: run.attempt,
      ...(run.input_json === null ? {} : { input: JSON.parse(run.input_json) as unknown }),
      ...(run.output_json === null ? {} : { output: JSON.parse(run.output_json) as AgentOutput }),
      ...(run.error === null ? {} : { error: run.error }),
      ...(run.started_at === null ? {} : { startedAt: run.started_at }),
      ...(run.completed_at === null ? {} : { completedAt: run.completed_at }),
    }));

    let finalRecommendation: FinalRecommendation | null = null;
    if (recommendation) {
      finalRecommendation = {
        outcome: recommendation.outcome,
        basis: JSON.parse(recommendation.basis_json) as string[],
        createdAt: recommendation.created_at,
      };
    }

    const trace: ExecutionTraceEvent[] = traceRows.map((event) => ({
      id: event.id,
      sequence: event.sequence,
      type: event.event_type,
      message: event.message,
      occurredAt: event.occurred_at,
      ...(event.metadata_json === null
        ? {}
        : { metadata: JSON.parse(event.metadata_json) as Record<string, unknown> }),
    }));

    return {
      id: row.id,
      caseId: row.case_id,
      autonomyMode: row.autonomy_mode,
      status: row.status,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      agentRuns,
      recommendation: finalRecommendation,
      trace,
    };
  }
}
