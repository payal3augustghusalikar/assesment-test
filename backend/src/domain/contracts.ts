export const autonomyModes = [
  "human_approval_required",
  "human_review_on_exception",
] as const;

export type AutonomyMode = (typeof autonomyModes)[number];

export const reviewStatuses = [
  "queued",
  "running",
  "awaiting_human_approval",
  "awaiting_manual_review",
  "completed",
  "failed",
] as const;

export type ReviewStatus = (typeof reviewStatuses)[number];

export const recommendationOutcomes = [
  "approve",
  "reject",
  "refer_for_manual_review",
] as const;

export type RecommendationOutcome = (typeof recommendationOutcomes)[number];

export const agentKeys = [
  "document_completeness",
  "identity_consistency",
  "risk_indicator",
  "recommendation",
] as const;

export type AgentKey = (typeof agentKeys)[number];
export type AgentRunStatus = "pending" | "running" | "succeeded" | "failed" | "incomplete";

export interface CustomerProfile {
  customerType: "individual" | "company";
  displayName: string;
  dateOfBirth?: string | undefined;
}

export interface IdentityDetails {
  documentType: string;
  documentReference: string;
  issuingCountry: string;
  expiresOn?: string | undefined;
}

export interface AddressDetails {
  line1: string;
  city: string;
  region?: string | undefined;
  postalCode: string;
  country: string;
}

export interface EmploymentOrCompanyDetails {
  relationshipType: "employment" | "company";
  organizationName: string;
  roleOrBusinessPurpose: string;
}

export interface SupportingDocument {
  id: string;
  documentType: string;
  fileName: string;
  provided: boolean;
  notes?: string | undefined;
}

export type RiskLevel = "low" | "medium" | "high";

export interface RiskIndicator {
  id: string;
  category: string;
  level: RiskLevel;
  description: string;
}

export interface OnboardingCase {
  id: string;
  createdAt: string;
  customerProfile: CustomerProfile;
  identityDetails: IdentityDetails;
  addressDetails: AddressDetails;
  employmentOrCompany: EmploymentOrCompanyDetails;
  supportingDocuments: SupportingDocument[];
  riskIndicators: RiskIndicator[];
}

export interface CreateOnboardingCaseInput {
  customerProfile: CustomerProfile;
  identityDetails: IdentityDetails;
  addressDetails: AddressDetails;
  employmentOrCompany: EmploymentOrCompanyDetails;
  supportingDocuments: Array<Omit<SupportingDocument, "id">>;
  riskIndicators: Array<Omit<RiskIndicator, "id">>;
}

export interface AgentFinding {
  code: string;
  severity: "info" | "warning" | "critical";
  message: string;
  evidence: string[];
}

export interface AgentOutputBase {
  summary: string;
  findings: AgentFinding[];
  completion: "complete" | "incomplete";
}

export type AgentOutput =
  | (AgentOutputBase & {
      agent: "document_completeness";
      details: { missingDocuments: string[] };
    })
  | (AgentOutputBase & {
      agent: "identity_consistency";
      details: { discrepancies: string[] };
    })
  | (AgentOutputBase & {
      agent: "risk_indicator";
      details: { assessedIndicators: number; highRiskCount: number };
    })
  | (AgentOutputBase & {
      agent: "recommendation";
      details: { outcome: RecommendationOutcome; basis: string[] };
    });

export interface AgentRun {
  id: string;
  agent: AgentKey;
  status: AgentRunStatus;
  attempt: number;
  input?: unknown;
  output?: AgentOutput;
  error?: string;
  startedAt?: string;
  completedAt?: string;
}

export interface FinalRecommendation {
  outcome: RecommendationOutcome;
  basis: string[];
  createdAt: string;
}

export interface ExecutionTraceEvent {
  id: string;
  sequence: number;
  type: string;
  message: string;
  occurredAt: string;
  metadata?: Record<string, unknown>;
}

export interface CreateReviewInput {
  caseId: string;
  autonomyMode: AutonomyMode;
}

export interface ReviewWorkflow {
  id: string;
  caseId: string;
  autonomyMode: AutonomyMode;
  status: ReviewStatus;
  createdAt: string;
  updatedAt: string;
  agentRuns: AgentRun[];
  recommendation: FinalRecommendation | null;
  trace: ExecutionTraceEvent[];
}

export interface HumanReviewInput {
  note?: string;
}
