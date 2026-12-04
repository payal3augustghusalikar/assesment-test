import { Router } from "express";
import { createOnboardingCaseSchema } from "../domain/case-schemas.js";
import { HttpError } from "../domain/http-error.js";
import { CaseService } from "../services/case-service.js";

export function createCaseRouter(service: CaseService): Router {
  const router = Router();

  router.get("/", (_request, response) => {
    response.json({ cases: service.list() });
  });

  router.post("/", (request, response) => {
    const parsed = createOnboardingCaseSchema.safeParse(request.body);
    if (!parsed.success) {
      response.status(400).json({ error: "validation_error", issues: parsed.error.issues });
      return;
    }
    response.status(201).json({ case: service.create(parsed.data) });
  });

  router.get("/:caseId", (request, response) => {
    const onboardingCase = service.getById(request.params.caseId ?? "");
    if (!onboardingCase) {
      throw new HttpError(404, "Onboarding case was not found.");
    }
    response.json({ case: onboardingCase });
  });

  return router;
}
