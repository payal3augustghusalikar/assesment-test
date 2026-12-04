# Frontend — Phase 3

React and TypeScript interface for the synthetic onboarding case review workflow.

## Run locally

1. Start the backend API from `backend/` with `npm run dev` (port 4000 by default).
2. From `frontend/`, install dependencies with `npm install` if needed.
3. Run `npm run dev`; Vite proxies `/api` requests to `http://localhost:4000`.
4. Check the frontend with `npm run build` and `npm run lint`.

## Included interface

- Loads and selects seeded or user-created synthetic cases.
- Creates a case with all requested profile, identity, address, employment/company, document metadata, and basic risk fields.
- Selects either human-approval-required or human-review-on-exception mode and starts the backend review.
- Shows case information, typed agent findings, final recommendation and basis, workflow status, and ordered execution trace.
- Records recommendation approval/decline and manual-review completion through the backend state-transition endpoints.
- Labels the environment and recommendations as synthetic; no action is executed.

Supporting-document entries are metadata only. The interface does not upload documents. Do not enter real customer or banking information.
