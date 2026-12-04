# Phase 3 — Frontend

## Goal

Build the React/TypeScript interface for entering or selecting a synthetic case, observing the supervised review, and understanding its findings and final recommendation.

## Phase 3 implementation

- The frontend is a React/TypeScript Vite application.
- Case selection loads backend cases; case creation captures each required case information group. Supporting document entries remain metadata only.
- The review workspace allows either autonomy mode and shows details, specialist-agent findings, recommendation/basis, workflow status, and ordered trace.
- Reviewer actions call the backend's guarded sign-off and manual-review completion endpoints.
- Synthetic-only and recommendation-not-action notices are visible in the interface.

## Planned work

1. Provide the case-entry path(s) agreed in Phase 1: create, upload, and/or select synthetic case data. Make clear that all displayed/sample information is synthetic.
2. Present the required case information groups: customer profile, identity, address, employment/company, supporting documents, and basic risk indicators.
3. Provide a way to start a review and show its workflow state as backend updates become available.
4. Display the execution trace in workflow order, specialist-agent findings, and final recommendation with its basis.
5. Display incomplete outputs, retry/failure status, and manual-review routing clearly; do not present missing results as successful findings.
6. Implement the human approval interaction for “human approval required” and the exception-review interaction for “human review only on exception,” according to the agreed backend state transitions.
7. Keep the recommendation display distinct from any executable action. No action interface is included unless separately requested.

## Review gate

Review case entry and presentation, trace/finding clarity, failure states, and both autonomy-mode interactions before final verification.

## Acceptance criteria

- [x] Frontend uses React and TypeScript.
- [x] User can create a case or select an existing synthetic case.
- [x] Required case details are visible.
- [x] The workflow trace, agent findings, final outcome, and recommendation basis are visible.
- [x] Failure/incomplete output and human approval/review states are represented.
- [x] The UI does not imply a recommendation has executed a banking action.

Validation: `npm run build` and `npm run lint` passed. A browser smoke check loaded the seeded case, ran the review through the API proxy, displayed all four agent results and trace, and recorded a human approval.
