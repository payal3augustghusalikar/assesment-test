import type { CreateOnboardingCaseInput, OnboardingCase } from "../domain/contracts.js";
import { CaseRepository } from "../repositories/case-repository.js";

export class CaseService {
  constructor(private readonly cases: CaseRepository) {}

  create(input: CreateOnboardingCaseInput): OnboardingCase {
    return this.cases.create(input);
  }

  list(): OnboardingCase[] {
    return this.cases.list();
  }

  getById(id: string): OnboardingCase | null {
    return this.cases.findById(id);
  }
}
