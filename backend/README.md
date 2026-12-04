# Backend — Phases 1 and 2

Node.js/TypeScript API and SQLite data foundation for synthetic onboarding cases, with Phase 2 deterministic mock-agent orchestration.

## Run locally

Requires Node.js 20 or newer and npm.

1. From this directory, install dependencies with `npm install`.
2. Copy `.env.example` to `.env` if you want to configure the local port/database path. Defaults work without a `.env` file.
3. Start the development API with `npm run dev`.
4. The server listens on `http://localhost:4000`; the first start creates `data/onboarding.sqlite` and seeds one synthetic case.

Optional environment variables: `PORT` (defaults to `4000`) and `DATABASE_PATH` (defaults to `./data/onboarding.sqlite`, relative to the backend working directory).

Build, type-check, and test with `npm run build`, `npm run typecheck`, and `npm test`; run compiled output with `npm start`.

## API in this phase

- `GET /api/health` — liveness response.
- `GET /api/cases` — list cases, including the seeded synthetic sample.
- `GET /api/cases/:caseId` — retrieve one case.
- `POST /api/cases` — validate and create a case; request fields follow the `CreateOnboardingCaseInput` contract.
- `POST /api/reviews` — create and run a workflow for an existing case with an autonomy mode.
- `GET /api/reviews/:reviewId` — retrieve workflow state, agent-run slots, recommendation slot, and trace.
- `POST /api/reviews/:reviewId/approval` — body `{ "approved": boolean, "note"?: string }`; sign off on a recommendation or route it to manual review.
- `POST /api/reviews/:reviewId/manual-review-completion` — mark an awaited manual review complete.

Reviews run synchronously through four typed mock agents: document completeness, identity consistency, risk indicators, and recommendation. Each result is schema-validated and persisted with its inputs, output, attempt status, and ordered trace. Invalid, thrown, or incomplete output is retried once; after two unsuccessful attempts the workflow stops and awaits manual review without generating a recommendation. Supporting documents are metadata only; no file content is uploaded or stored. Case, review, and human-review request bodies are validated; invalid input receives HTTP 400, missing records receive HTTP 404, and invalid state transitions receive HTTP 409.

## Agent and workflow policy

- Document completeness checks only case-listed documents marked as not provided; it does not invent a required-document checklist.
- Identity consistency flags a potential discrepancy when identity issuing country differs from the case address country. It does not claim identity verification.
- Risk indicator summarizes the supplied synthetic indicators; high is critical, medium is warning, low is informational. Upstream warnings are handed forward.
- Recommendation demo policy: missing listed documents, the configured identity discrepancy, or any high-labelled risk indicator yields `refer_for_manual_review`; otherwise it suggests `approve`. No automatic `reject` criterion was supplied, so the mock does not produce `reject`.
- In human-approval mode, every recommendation waits for a human sign-off. In exception-only mode, any warning/critical finding or exhausted agent retries waits for manual review; otherwise the workflow completes automatically. Human transitions only update workflow status and audit trace; they do not execute banking actions.

These are synthetic demonstration rules, not banking policy or real-world identity/risk decisions. The mock provider can be replaced while keeping the typed agent contracts and output validation.

## Data and safety

The SQLite schema in `src/db/schema.sql` is created by the backend on startup. The build copies it beside compiled output. It stores case profile/details and related supporting-document and risk-indicator rows, plus review state, agent-run records, final recommendation, ordered trace, and human-review records. Seed values are synthetic labels and references only; a standalone sample is in `../sample-data/synthetic-onboarding-cases.json`.

This assessment backend is a local synthetic-data demonstration. It has no authentication or authorization, and reviewer endpoints are not protected; do not expose it to a network or use real customer/banking data. Production use would require an approved identity/access model, secure configuration, policy governance, and independent validation before any action could be considered.
