# Phase 3 — Frontend

## Goal

Build the React/TypeScript interface for entering or selecting a synthetic case, observing the supervised review, and understanding its findings and final recommendation.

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

- Frontend uses React and TypeScript.
- User can use the agreed synthetic case-entry path.
- Required case details are visible.
- The workflow trace, agent findings, final outcome, and recommendation basis are visible.
- Failure/incomplete output and human approval/review states are represented.
- The UI does not imply a recommendation has executed a banking action.
