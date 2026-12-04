import "dotenv/config";
import { createApp } from "./app.js";
import { seedSyntheticCases } from "./db/seed-synthetic-cases.js";
import { SqliteDatabase } from "./db/sqlite-database.js";
import { CaseRepository } from "./repositories/case-repository.js";
import { ReviewRepository } from "./repositories/review-repository.js";
import { CaseService } from "./services/case-service.js";
import { ReviewOrchestrator } from "./services/review-orchestrator.js";
import { ReviewService } from "./services/review-service.js";

const database = new SqliteDatabase();
const caseRepository = new CaseRepository(database.connection);
const reviewRepository = new ReviewRepository(database.connection);
const seededCount = seedSyntheticCases(caseRepository);
if (seededCount > 0) {
  console.info(`Seeded ${seededCount} synthetic onboarding case(s).`);
}

const caseService = new CaseService(caseRepository);
const reviewOrchestrator = new ReviewOrchestrator(caseRepository, reviewRepository);
const reviewService = new ReviewService(caseRepository, reviewRepository, reviewOrchestrator);
const app = createApp(caseService, reviewService);
const port = Number(process.env.PORT ?? 4000);

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error("PORT must be an integer between 1 and 65535.");
}

const server = app.listen(port, () => {
  console.info(`Onboarding case reviewer API listening on http://localhost:${port}`);
});

function shutdown(): void {
  server.close(() => {
    database.close();
    process.exit(0);
  });
}

process.once("SIGINT", shutdown);
process.once("SIGTERM", shutdown);
