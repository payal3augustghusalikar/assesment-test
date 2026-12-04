# Phase 4 — Verification and Submission

## Goal

Verify the requested behavior and prepare the repository for review with source code, setup information, synthetic data, and an auditable implementation history.

## Phase 4 completion

- Added the repository README and backend `.env.example`.
- Added a standalone synthetic onboarding case JSON sample.
- Moved the SQLite schema into `backend/src/db/schema.sql` and added build copying so it is used in development and included with compiled output.
- Enabled loading the backend's local `.env` file.
- Confirmed four automated orchestration tests pass; backend typecheck/build and frontend build/lint pass.
- Existing Git history contains separate backend foundation, orchestration, and frontend commits. No commit was created for these final submission docs/artifacts.

## Planned verification

- Add at least one meaningful automated test. It should verify a core requirement such as supervisor hand-off/termination, recommendation behavior from synthetic typed findings, or safe handling of an agent failure/incomplete result. Select the specific test with the implementation and agreed recommendation policy.
- Verify both autonomy modes and the expected human approval/review gate.
- Verify a successful review exposes trace, findings, recommendation, and basis.
- Verify an agent failure or incomplete result does not silently become a completed, unsupported recommendation.
- Verify only synthetic data is used in sample/test data.

## Submission items

- Complete source code with clear frontend/backend separation.
- Setup instructions.
- `.env.example` containing variable names and safe placeholders only; no secrets.
- Synthetic sample onboarding data.
- Database schema or seed script, where applicable.
- README covering:
  - Architecture.
  - Agent responsibilities.
  - Workflow and orchestration approach.
  - Assumptions.
  - Completed functionality.
  - Known limitations.
  - Security considerations.
  - How the solution would be productionised.
  - How autonomy could be increased safely over time.
  - AI development tools used and which architectural/implementation decisions were made personally.
- Clear commit history. Keep commits understandable and aligned with completed/reviewed phases where practical.

## Productionisation and safe autonomy discussion

Document future considerations rather than adding them as unrequested implementation scope. Explain how real-world use would require approved policies, stronger validation and oversight, security/privacy controls, and controlled authorization before any action. Describe a staged path from the required human gates toward increased autonomy, with exception handling and auditability retained. Do not claim production readiness or authorize real banking decisions.

## Final review gate

Check the repository against the cross-phase acceptance checklist in [00-project-plan.md](00-project-plan.md). Report completed functionality, known limitations, and actual AI tools used. The remaining known requirement limitation is that no automatic `Reject` rule was specified; the recommendation agent therefore emits Approve or Refer for manual review under the agreed synthetic demo policy. Screen sharing is to be handled by the candidate during the exercise; the current workspace already has a Git repository.
