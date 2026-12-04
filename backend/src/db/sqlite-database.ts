import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import Database from "better-sqlite3";
import type { Database as SqliteConnection } from "better-sqlite3";

const schema = `
  CREATE TABLE IF NOT EXISTS onboarding_cases (
    id TEXT PRIMARY KEY,
    created_at TEXT NOT NULL,
    customer_type TEXT NOT NULL CHECK (customer_type IN ('individual', 'company')),
    display_name TEXT NOT NULL,
    date_of_birth TEXT,
    identity_document_type TEXT NOT NULL,
    identity_document_reference TEXT NOT NULL,
    identity_issuing_country TEXT NOT NULL,
    identity_expires_on TEXT,
    address_line1 TEXT NOT NULL,
    address_city TEXT NOT NULL,
    address_region TEXT,
    address_postal_code TEXT NOT NULL,
    address_country TEXT NOT NULL,
    relationship_type TEXT NOT NULL CHECK (relationship_type IN ('employment', 'company')),
    organization_name TEXT NOT NULL,
    role_or_business_purpose TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS supporting_documents (
    id TEXT PRIMARY KEY,
    case_id TEXT NOT NULL REFERENCES onboarding_cases(id) ON DELETE CASCADE,
    document_type TEXT NOT NULL,
    file_name TEXT NOT NULL,
    provided INTEGER NOT NULL CHECK (provided IN (0, 1)),
    notes TEXT
  );

  CREATE TABLE IF NOT EXISTS risk_indicators (
    id TEXT PRIMARY KEY,
    case_id TEXT NOT NULL REFERENCES onboarding_cases(id) ON DELETE CASCADE,
    category TEXT NOT NULL,
    level TEXT NOT NULL CHECK (level IN ('low', 'medium', 'high')),
    description TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS review_workflows (
    id TEXT PRIMARY KEY,
    case_id TEXT NOT NULL REFERENCES onboarding_cases(id),
    autonomy_mode TEXT NOT NULL CHECK (autonomy_mode IN ('human_approval_required', 'human_review_on_exception')),
    status TEXT NOT NULL CHECK (status IN ('queued', 'running', 'awaiting_human_approval', 'awaiting_manual_review', 'completed', 'failed')),
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS agent_runs (
    id TEXT PRIMARY KEY,
    review_id TEXT NOT NULL REFERENCES review_workflows(id) ON DELETE CASCADE,
    agent_key TEXT NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('pending', 'running', 'succeeded', 'failed', 'incomplete')),
    attempt INTEGER NOT NULL CHECK (attempt > 0),
    input_json TEXT,
    output_json TEXT,
    error TEXT,
    started_at TEXT,
    completed_at TEXT
  );

  CREATE TABLE IF NOT EXISTS final_recommendations (
    review_id TEXT PRIMARY KEY REFERENCES review_workflows(id) ON DELETE CASCADE,
    outcome TEXT NOT NULL CHECK (outcome IN ('approve', 'reject', 'refer_for_manual_review')),
    basis_json TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS review_trace (
    id TEXT PRIMARY KEY,
    review_id TEXT NOT NULL REFERENCES review_workflows(id) ON DELETE CASCADE,
    sequence INTEGER NOT NULL,
    event_type TEXT NOT NULL,
    message TEXT NOT NULL,
    metadata_json TEXT,
    occurred_at TEXT NOT NULL,
    UNIQUE(review_id, sequence)
  );

  CREATE TABLE IF NOT EXISTS human_review_events (
    id TEXT PRIMARY KEY,
    review_id TEXT NOT NULL REFERENCES review_workflows(id) ON DELETE CASCADE,
    event_type TEXT NOT NULL CHECK (event_type IN ('recommendation_approved', 'manual_review_required', 'manual_review_completed')),
    note TEXT,
    occurred_at TEXT NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_supporting_documents_case_id ON supporting_documents(case_id);
  CREATE INDEX IF NOT EXISTS idx_risk_indicators_case_id ON risk_indicators(case_id);
  CREATE INDEX IF NOT EXISTS idx_review_workflows_case_id ON review_workflows(case_id);
  CREATE INDEX IF NOT EXISTS idx_agent_runs_review_id ON agent_runs(review_id);
  CREATE INDEX IF NOT EXISTS idx_review_trace_review_sequence ON review_trace(review_id, sequence);
  CREATE INDEX IF NOT EXISTS idx_human_review_events_review_id ON human_review_events(review_id);
`;

export class SqliteDatabase {
  public readonly connection: SqliteConnection;

  constructor(databasePath = process.env.DATABASE_PATH ?? "./data/onboarding.sqlite") {
    const resolvedPath = databasePath === ":memory:" ? databasePath : resolve(databasePath);
    if (resolvedPath !== ":memory:") {
      mkdirSync(dirname(resolvedPath), { recursive: true });
    }

    this.connection = new Database(resolvedPath);
    this.connection.pragma("foreign_keys = ON");
    this.connection.pragma("journal_mode = WAL");
    this.connection.exec(schema);
  }

  close(): void {
    this.connection.close();
  }
}
