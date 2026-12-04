import type { Agent } from "./agent-contracts.js";
import type {
  AgentFinding,
  AgentOutput,
  IdentityDetails,
  RecommendationOutcome,
} from "../domain/contracts.js";
import type {
  DocumentCompletenessInput,
  IdentityConsistencyInput,
  RecommendationInput,
  RiskIndicatorInput,
} from "./agent-contracts.js";

export class DocumentCompletenessAgent implements Agent<DocumentCompletenessInput, "document_completeness"> {
  readonly key = "document_completeness" as const;
  readonly goal = "Identify case-listed supporting documents that have not been marked as provided.";

  async run(input: DocumentCompletenessInput): Promise<AgentOutput & { agent: "document_completeness" }> {
    const missingDocuments = input.supportingDocuments
      .filter((document) => !document.provided)
      .map((document) => `${document.documentType} (${document.fileName})`);
    const findings: AgentFinding[] = missingDocuments.map((document) => ({
      code: "DOCUMENT_NOT_PROVIDED",
      severity: "warning",
      message: `Case-listed supporting document is marked as not provided: ${document}.`,
      evidence: [document],
    }));

    return {
      agent: this.key,
      completion: "complete",
      summary: missingDocuments.length === 0
        ? "All supporting documents listed in this case are marked as provided."
        : `${missingDocuments.length} case-listed supporting document(s) are marked as not provided.`,
      findings,
      details: { missingDocuments },
    };
  }
}

export class IdentityConsistencyAgent implements Agent<IdentityConsistencyInput, "identity_consistency"> {
  readonly key = "identity_consistency" as const;
  readonly goal = "Flag limited synthetic identity/address fields that differ; do not claim real-world identity verification.";

  async run(input: IdentityConsistencyInput): Promise<AgentOutput & { agent: "identity_consistency" }> {
    const discrepancies: string[] = [];
    if (normalize(input.identityDetails.issuingCountry) !== normalize(input.addressDetails.country)) {
      discrepancies.push("Identity issuing country differs from the case address country; this is a potential discrepancy for human consideration.");
    }

    const findings: AgentFinding[] = discrepancies.map((description) => ({
      code: "IDENTITY_FIELD_DISCREPANCY",
      severity: "warning",
      message: description,
      evidence: identityEvidence(input.identityDetails),
    }));

    return {
      agent: this.key,
      completion: "complete",
      summary: discrepancies.length === 0
        ? "No configured synthetic identity/address field discrepancies were found."
        : `${discrepancies.length} synthetic identity/address field discrepancy(ies) were found for human consideration.`,
      findings,
      details: { discrepancies },
    };
  }
}

export class RiskIndicatorAgent implements Agent<RiskIndicatorInput, "risk_indicator"> {
  readonly key = "risk_indicator" as const;
  readonly goal = "Summarize supplied synthetic risk indicators and upstream warnings without inventing banking thresholds.";

  async run(input: RiskIndicatorInput): Promise<AgentOutput & { agent: "risk_indicator" }> {
    const findings: AgentFinding[] = input.riskIndicators.map((indicator) => ({
      code: "SUPPLIED_RISK_INDICATOR",
      severity: indicator.level === "high" ? "critical" : indicator.level === "medium" ? "warning" : "info",
      message: `${indicator.level.toUpperCase()} synthetic risk indicator: ${indicator.category} — ${indicator.description}`,
      evidence: [indicator.id, indicator.category, indicator.level],
    }));

    findings.push(...input.documentFindings.filter((finding) => finding.severity !== "info"));
    findings.push(...input.identityFindings.filter((finding) => finding.severity !== "info"));

    const highRiskCount = input.riskIndicators.filter((indicator) => indicator.level === "high").length;
    return {
      agent: this.key,
      completion: "complete",
      summary: input.riskIndicators.length === 0
        ? "No basic risk indicators were supplied; upstream exception findings were also checked."
        : `${input.riskIndicators.length} supplied synthetic risk indicator(s) were summarized; ${highRiskCount} are labelled high.`,
      findings,
      details: { assessedIndicators: input.riskIndicators.length, highRiskCount },
    };
  }
}

export class RecommendationAgent implements Agent<RecommendationInput, "recommendation"> {
  readonly key = "recommendation" as const;
  readonly goal = "Apply the agreed conservative synthetic demo policy and return an explainable recommendation, not an action.";

  async run(input: RecommendationInput): Promise<AgentOutput & { agent: "recommendation" }> {
    const allOutputs = [input.documentOutput, input.identityOutput, input.riskOutput];
    const findings = allOutputs.flatMap((output) => output.findings);
    const basis = allOutputs.map((output) => output.summary);
    let outcome: RecommendationOutcome;

    const hasMissingDocuments = input.documentOutput.details.missingDocuments.length > 0;
    const hasIdentityDiscrepancies = input.identityOutput.details.discrepancies.length > 0;
    const hasHighRiskIndicator = input.riskOutput.details.highRiskCount > 0;

    if (hasMissingDocuments || hasIdentityDiscrepancies || hasHighRiskIndicator) {
      outcome = "refer_for_manual_review";
      if (hasMissingDocuments) basis.push("One or more case-listed supporting documents are marked as not provided.");
      if (hasIdentityDiscrepancies) basis.push("A configured synthetic identity/address field discrepancy was found.");
      if (hasHighRiskIndicator) basis.push("At least one supplied synthetic risk indicator is labelled high.");
    } else {
      outcome = "approve";
      basis.push("No missing case-listed documents, configured identity discrepancies, or high-labelled risk indicators were found under the synthetic demo policy.");
    }

    if (findings.some((finding) => finding.severity === "warning" || finding.severity === "critical")) {
      basis.push("Any warning or critical finding still triggers the exception-only human-review gate, independently of this recommendation.");
    }
    basis.push("This is a synthetic demonstration recommendation only; it is not a banking action or real-world decision.");
    return {
      agent: this.key,
      completion: "complete",
      summary: `Synthetic demo recommendation: ${outcome}.`,
      findings,
      details: { outcome, basis },
    };
  }
}

function normalize(value: string): string {
  return value.trim().toLocaleLowerCase();
}

function identityEvidence(details: IdentityDetails): string[] {
  return [details.documentType, details.issuingCountry, ...(details.expiresOn ? [details.expiresOn] : [])];
}
