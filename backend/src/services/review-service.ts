import type { CreateReviewInput, ReviewWorkflow } from "../domain/contracts.js";
import { HttpError } from "../domain/http-error.js";
import { CaseRepository } from "../repositories/case-repository.js";
import { ReviewRepository } from "../repositories/review-repository.js";

export class ReviewService {
  constructor(
    private readonly cases: CaseRepository,
    private readonly reviews: ReviewRepository,
  ) {}

  create(input: CreateReviewInput): ReviewWorkflow {
    if (!this.cases.findById(input.caseId)) {
      throw new HttpError(404, "Onboarding case was not found.");
    }
    return this.reviews.create(input);
  }

  getById(id: string): ReviewWorkflow | null {
    return this.reviews.findById(id);
  }
}
