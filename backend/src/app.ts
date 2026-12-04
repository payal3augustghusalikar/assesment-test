import express, { type ErrorRequestHandler } from "express";
import { HttpError } from "./domain/http-error.js";
import { createCaseRouter } from "./routes/case-routes.js";
import { createReviewRouter } from "./routes/review-routes.js";
import { CaseService } from "./services/case-service.js";
import { ReviewService } from "./services/review-service.js";

export function createApp(caseService: CaseService, reviewService: ReviewService) {
  const app = express();
  app.disable("x-powered-by");
  app.use(express.json({ limit: "1mb" }));

  app.get("/api/health", (_request, response) => {
    response.json({ status: "ok" });
  });
  app.use("/api/cases", createCaseRouter(caseService));
  app.use("/api/reviews", createReviewRouter(reviewService));

  app.use((_request, response) => {
    response.status(404).json({ error: "not_found", message: "Route was not found." });
  });

  const errorHandler: ErrorRequestHandler = (error: unknown, _request, response, next) => {
    if (response.headersSent) {
      next(error);
      return;
    }

    if (error instanceof HttpError) {
      response.status(error.statusCode).json({ error: "request_error", message: error.message });
      return;
    }

    if (error instanceof SyntaxError) {
      response.status(400).json({ error: "invalid_json", message: "Request body must contain valid JSON." });
      return;
    }

    console.error("Unhandled API error", error);
    response.status(500).json({ error: "internal_error", message: "An unexpected server error occurred." });
  };
  app.use(errorHandler);

  return app;
}
