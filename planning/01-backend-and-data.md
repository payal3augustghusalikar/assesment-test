# Phase 1 — Backend and Data Foundation

## Goal

Establish the Node.js/TypeScript backend and relational data/contracts needed to represent synthetic onboarding cases and manage their review workflow. No AI-provider or UI implementation is in this phase.

## Confirmed Phase 1 choices

- Database: SQLite.
- Case entry: API supports creating a case and listing/retrieving seeded sample cases. File import is not included.
- Supporting documents: metadata only; no file upload or content storage.
- Review creation records a queued workflow and initial trace event. Agent execution belongs to Phase 2.

## Planned work

1. Define TypeScript case contracts for the required information groups:
   - Customer profile.
   - Identity details.
   - Address details.
   - Employment or company information.
   - Supporting-document information.
   - Basic risk indicators.
2. Define typed representations of a review request, workflow state, agent result, final recommendation (`Approve`, `Reject`, or `Refer for manual review`), explanation/basis, and execution trace. Coordinate these contracts with Phase 2 before treating them as stable.
3. Select a relational database only after resolving the open database choice. Plan a schema and, where applicable, a seed script containing synthetic sample case(s).
4. Define backend operations needed to create/select a synthetic case, start or resume its review, retrieve current workflow state/results, and record a human approval/review outcome required by the agreed autonomy behavior.
5. Represent recommendation data separately from any executable action. No banking action is specified in this project scope.
6. Document how invalid, missing, or incomplete case data is surfaced to the workflow rather than treated as valid evidence.

## Review gate

Review the case shape, database/schema choice, backend operations, and cross-agent TypeScript contracts before AI orchestration begins.

## Acceptance criteria

- Backend uses Node.js and TypeScript.
- Case representation includes every required information group and uses synthetic sample data only.
- A relational persistence approach and schema/seed plan are defined.
- Workflow state, results, recommendation, and trace can be represented with typed contracts.
- The backend contract supports the agreed case-entry path and autonomy gates.
- Recommendation information is not coupled to an unrequested executable banking action.

## Decisions held open

The recommendation policy, exact schema refinements, and approval/review boundary are not specified by the request. Resolve or state them as assumptions before the relevant implementation; do not silently invent them.
