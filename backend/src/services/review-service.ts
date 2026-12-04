import type { CreateReviewInput, ReviewWorkflow } from "../domain/contracts.js";
import { HttpError } from "../domain/http-error.js";
import { CaseRepository } from "../repositories/case-repository.js";
import { ReviewRepository } from "../repositories/review-repository.js";
import { ReviewOrchestrator } from "./review-orchestrator.js";

export class ReviewService {
  constructor(
    private readonly cases: CaseRepository,
    private readonly reviews: ReviewRepository,
    private readonly orchestrator: ReviewOrchestrator,
  ) {}

  async create(input: CreateReviewInput): Promise<ReviewWorkflow> {
    if (!this.cases.findById(input.caseId)) {
      throw new HttpError(404, "Onboarding case was not found.");
    }
    const workflow = this.reviews.create(input);
    return this.orchestrator.execute(workflow);
  }

  getById(id: string): ReviewWorkflow | null {
    return this.reviews.findById(id);
  }

  approve(reviewId: string, approved: boolean, note?: string): ReviewWorkflow {
    const workflow = this.requireWorkflow(reviewId);
    if (workflow.status !== "awaiting_human_approval") {
      throw new HttpError(409, "This workflow is not waiting for human approval.");
    }

    this.reviews.recordHumanEvent(
      reviewId,
      approved ? "recommendation_approved" : "manual_review_required",
      approved ? "completed" : "awaiting_manual_review",
      note,
    );
    return this.requireWorkflow(reviewId);
  }

  completeManualReview(reviewId: string, note?: string): ReviewWorkflow {
    const workflow = this.requireWorkflow(reviewId);
    if (workflow.status !== "awaiting_manual_review") {
      throw new HttpError(409, "This workflow is not waiting for manual review.");
    }

    this.reviews.recordHumanEvent(reviewId, "manual_review_completed", "completed", note);
    return this.requireWorkflow(reviewId);
  }

  private requireWorkflow(reviewId: string): ReviewWorkflow {
    const workflow = this.reviews.findById(reviewId);
    if (!workflow) throw new HttpError(404, "Review workflow was not found.");
    return workflow;
  }
}
