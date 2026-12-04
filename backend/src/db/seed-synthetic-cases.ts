import type { CreateOnboardingCaseInput } from "../domain/contracts.js";
import { CaseRepository } from "../repositories/case-repository.js";

const syntheticCases: CreateOnboardingCaseInput[] = [
  {
    customerProfile: {
      customerType: "individual",
      displayName: "Example Person Alpha",
      dateOfBirth: "1990-01-15",
    },
    identityDetails: {
      documentType: "synthetic_identity_card",
      documentReference: "SYN-ID-0001",
      issuingCountry: "Exampleland",
      expiresOn: "2030-01-15",
    },
    addressDetails: {
      line1: "100 Example Street",
      city: "Sampleville",
      region: "Example Region",
      postalCode: "EX0 0AA",
      country: "Exampleland",
    },
    employmentOrCompany: {
      relationshipType: "employment",
      organizationName: "Synthetic Example Works",
      roleOrBusinessPurpose: "Example analyst",
    },
    supportingDocuments: [
      {
        documentType: "synthetic_identity_document",
        fileName: "synthetic-identity-alpha.txt",
        provided: true,
        notes: "Synthetic metadata only; no document image is stored.",
      },
      {
        documentType: "synthetic_address_document",
        fileName: "synthetic-address-alpha.txt",
        provided: true,
        notes: "Synthetic metadata only; no document image is stored.",
      },
    ],
    riskIndicators: [
      {
        category: "synthetic_sample_marker",
        level: "low",
        description: "Synthetic demonstration indicator; not a banking risk assessment.",
      },
    ],
  },
];

export function seedSyntheticCases(repository: CaseRepository): number {
  if (repository.count() > 0) {
    return 0;
  }

  for (const syntheticCase of syntheticCases) {
    repository.create(syntheticCase);
  }
  return syntheticCases.length;
}
