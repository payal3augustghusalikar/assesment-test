import { Router } from "express";
import {
  createReviewSchema,
  manualReviewCompletionSchema,
  reviewApprovalSchema,
} from "../domain/case-schemas.js";
import { HttpError } from "../domain/http-error.js";
import { ReviewService } from "../services/review-service.js";

export function createReviewRouter(service: ReviewService): Router {
  const router = Router();

  router.post("/", async (request, response) => {
    const parsed = createReviewSchema.safeParse(request.body);
    if (!parsed.success) {
      response.status(400).json({ error: "validation_error", issues: parsed.error.issues });
      return;
    }
    response.status(201).json({ review: await service.create(parsed.data) });
  });

  router.get("/:reviewId", (request, response) => {
    const review = service.getById(request.params.reviewId ?? "");
    if (!review) {
      throw new HttpError(404, "Review workflow was not found.");
    }
    response.json({ review });
  });

  router.post("/:reviewId/approval", (request, response) => {
    const parsed = reviewApprovalSchema.safeParse(request.body);
    if (!parsed.success) {
      response.status(400).json({ error: "validation_error", issues: parsed.error.issues });
      return;
    }
    response.json({ review: service.approve(request.params.reviewId ?? "", parsed.data.approved, parsed.data.note) });
  });

  router.post("/:reviewId/manual-review-completion", (request, response) => {
    const parsed = manualReviewCompletionSchema.safeParse(request.body);
    if (!parsed.success) {
      response.status(400).json({ error: "validation_error", issues: parsed.error.issues });
      return;
    }
    response.json({ review: service.completeManualReview(request.params.reviewId ?? "", parsed.data.note) });
  });

  return router;
}
