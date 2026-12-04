import { z } from "zod";
import type {
  AddressDetails,
  AgentFinding,
  AgentKey,
  AgentOutput,
  IdentityDetails,
  RiskIndicator,
  SupportingDocument,
} from "../domain/contracts.js";

const findingSchema = z.object({
  code: z.string().min(1),
  severity: z.enum(["info", "warning", "critical"]),
  message: z.string().min(1),
  evidence: z.array(z.string()),
}).strict();

const baseOutput = {
  summary: z.string().min(1),
  findings: z.array(findingSchema),
  completion: z.enum(["complete", "incomplete"]),
} as const;

export const agentOutputSchemas = {
  document_completeness: z.object({
    ...baseOutput,
    agent: z.literal("document_completeness"),
    details: z.object({ missingDocuments: z.array(z.string()) }).strict(),
  }).strict(),
  identity_consistency: z.object({
    ...baseOutput,
    agent: z.literal("identity_consistency"),
    details: z.object({ discrepancies: z.array(z.string()) }).strict(),
  }).strict(),
  risk_indicator: z.object({
    ...baseOutput,
    agent: z.literal("risk_indicator"),
    details: z.object({ assessedIndicators: z.number().int().nonnegative(), highRiskCount: z.number().int().nonnegative() }).strict(),
  }).strict(),
  recommendation: z.object({
    ...baseOutput,
    agent: z.literal("recommendation"),
    details: z.object({
      outcome: z.enum(["approve", "reject", "refer_for_manual_review"]),
      basis: z.array(z.string().min(1)).min(1),
    }).strict(),
  }).strict(),
} satisfies Record<AgentKey, z.ZodType<AgentOutput>>;

export interface Agent<I, K extends AgentKey = AgentKey> {
  readonly key: K;
  readonly goal: string;
  run(input: I): Promise<AgentOutput & { agent: K }>;
}

export interface DocumentCompletenessInput {
  supportingDocuments: SupportingDocument[];
}

export interface IdentityConsistencyInput {
  identityDetails: IdentityDetails;
  addressDetails: AddressDetails;
}

export interface RiskIndicatorInput {
  riskIndicators: RiskIndicator[];
  documentFindings: AgentFinding[];
  identityFindings: AgentFinding[];
}

export interface RecommendationInput {
  riskIndicators: RiskIndicator[];
  documentOutput: AgentOutput & { agent: "document_completeness" };
  identityOutput: AgentOutput & { agent: "identity_consistency" };
  riskOutput: AgentOutput & { agent: "risk_indicator" };
}
