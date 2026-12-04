# Backend — Phase 1

Node.js/TypeScript API and SQLite data foundation for synthetic onboarding cases. AI orchestration is intentionally not implemented in this phase: newly created reviews remain `queued` until Phase 2 connects the supervisor and agents.

## Run locally

Requires Node.js 20 or newer and npm.

1. From this directory, install dependencies with `npm install`.
2. Start the development API with `npm run dev`.
3. The server listens on `http://localhost:4000`; the first start creates `data/onboarding.sqlite` and seeds one synthetic case.

Optional environment variables: `PORT` (defaults to `4000`) and `DATABASE_PATH` (defaults to `./data/onboarding.sqlite`, relative to the backend working directory).

Build and type-check with `npm run build` and `npm run typecheck`; run compiled output with `npm start`.

## API in this phase

- `GET /api/health` — liveness response.
- `GET /api/cases` — list cases, including the seeded synthetic sample.
- `GET /api/cases/:caseId` — retrieve one case.
- `POST /api/cases` — validate and create a case; request fields follow the `CreateOnboardingCaseInput` contract.
- `POST /api/reviews` — create a queued workflow for an existing case with an autonomy mode.
- `GET /api/reviews/:reviewId` — retrieve workflow state, agent-run slots, recommendation slot, and trace.

Review creation does not run agents yet. Supporting documents are metadata only; no file content is uploaded or stored in Phase 1. Case and review request bodies are validated and invalid input receives HTTP 400; missing records receive HTTP 404.

## Data and safety

The SQLite schema is created by the backend on startup. It stores case profile/details and related supporting-document and risk-indicator rows, plus review state, agent-run records, final recommendation, and ordered trace records. Seed values are synthetic labels and references only; no real customer data is included.
