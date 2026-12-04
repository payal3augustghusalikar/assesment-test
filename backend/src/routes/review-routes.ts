import { Router } from "express";
import { createReviewSchema } from "../domain/case-schemas.js";
import { HttpError } from "../domain/http-error.js";
import { ReviewService } from "../services/review-service.js";

export function createReviewRouter(service: ReviewService): Router {
  const router = Router();

  router.post("/", (request, response) => {
    const parsed = createReviewSchema.safeParse(request.body);
    if (!parsed.success) {
      response.status(400).json({ error: "validation_error", issues: parsed.error.issues });
      return;
    }
    response.status(202).json({ review: service.create(parsed.data) });
  });

  router.get("/:reviewId", (request, response) => {
    const review = service.getById(request.params.reviewId ?? "");
    if (!review) {
      throw new HttpError(404, "Review workflow was not found.");
    }
    response.json({ review });
  });

  return router;
}
