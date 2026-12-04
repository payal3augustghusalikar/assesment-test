import { z } from "zod";

const optionalDate = z.iso.date().optional();
const nonEmptyText = z.string().trim().min(1);

export const createOnboardingCaseSchema = z.object({
  customerProfile: z.object({
    customerType: z.enum(["individual", "company"]),
    displayName: nonEmptyText,
    dateOfBirth: optionalDate,
  }).strict(),
  identityDetails: z.object({
    documentType: nonEmptyText,
    documentReference: nonEmptyText,
    issuingCountry: nonEmptyText,
    expiresOn: optionalDate,
  }).strict(),
  addressDetails: z.object({
    line1: nonEmptyText,
    city: nonEmptyText,
    region: z.string().trim().optional(),
    postalCode: nonEmptyText,
    country: nonEmptyText,
  }).strict(),
  employmentOrCompany: z.object({
    relationshipType: z.enum(["employment", "company"]),
    organizationName: nonEmptyText,
    roleOrBusinessPurpose: nonEmptyText,
  }).strict(),
  supportingDocuments: z.array(z.object({
    documentType: nonEmptyText,
    fileName: nonEmptyText,
    provided: z.boolean(),
    notes: z.string().trim().optional(),
  }).strict()),
  riskIndicators: z.array(z.object({
    category: nonEmptyText,
    level: z.enum(["low", "medium", "high"]),
    description: nonEmptyText,
  }).strict()),
}).strict();

export const createReviewSchema = z.object({
  caseId: z.uuid(),
  autonomyMode: z.enum(["human_approval_required", "human_review_on_exception"]),
}).strict();

export const reviewApprovalSchema = z.object({
  approved: z.boolean(),
  note: z.string().trim().max(500).optional(),
}).strict();

export const manualReviewCompletionSchema = z.object({
  note: z.string().trim().max(500).optional(),
}).strict();

export type CreateOnboardingCaseBody = z.infer<typeof createOnboardingCaseSchema>;
export type CreateReviewBody = z.infer<typeof createReviewSchema>;
export type ReviewApprovalBody = z.infer<typeof reviewApprovalSchema>;
export type ManualReviewCompletionBody = z.infer<typeof manualReviewCompletionSchema>;
