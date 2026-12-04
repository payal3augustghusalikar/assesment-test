# Phase 2 — AI Agents and Orchestration

## Goal

Implement genuine task decomposition: specialised agents with distinct goals and typed results, coordinated by a supervisor/orchestrator that controls hand-offs, workflow state, termination, failures, and the consolidated recommendation.

## Confirmed implementation choices

- AI implementation: deterministic mocked agents; no external provider or credentials.
- Recommendation demo policy: missing case-listed documents, a configured identity/address country discrepancy, or any high-labelled synthetic risk indicator results in `Refer for manual review`; otherwise recommend `Approve`. No automatic `Reject` rule was supplied, so the mock does not produce `Reject`.
- Retry limit: two attempts per agent. A thrown error, schema-invalid output, or `incomplete` result is retried; exhaustion routes to human review without generating a recommendation.
- Human approval required: every recommendation waits for reviewer sign-off. Sign-off completes the review record; declining sign-off routes to manual review.
- Human review only on exception: any warning/critical finding or exhausted agent output routes to manual review; otherwise the workflow completes. Completing review only changes workflow/audit state and does not execute an action.
- The identity mock compares the case's identity issuing country and address country as a potential discrepancy only. It does not assert identity verification.

## Implemented agents

Four agents are implemented with the following distinct responsibilities and hand-off contracts:

| Agent | Goal and input | Structured output / responsibility |
|---|---|---|
| Document Completeness Agent | Case-listed supporting documents and their provided flags | Missing-document findings; it does not invent a required-document checklist or decide the final outcome |
| Identity Consistency Agent | Identity issuing country and case address country | Potential country discrepancy findings; it does not claim real-world identity verification |
| Risk Indicator Agent | Supplied synthetic risk indicators and document/identity findings | Structured findings: high is critical, medium is warning, low is informational; no external policy thresholds |
| Recommendation Agent | Typed document, identity, and risk outputs | Consolidated `Approve` or `Refer for manual review` with basis under the confirmed synthetic policy; no automatic reject rule is configured, and no action is executed |

Each agent contract must define goal, required input, output type, responsibility boundary, and failure/incomplete-output status. These are workflow participants with explicit tasks and outputs, not merely functions named “agents.”

## Supervisor/orchestrator plan

1. Accept a case and create a review workflow with an explicit initial state.
2. Schedule the agreed specialist agents and pass only their defined typed inputs.
3. Validate each result before handing it to dependent agents; record findings and execution trace.
4. Apply defined retry/failure handling for agent errors, timeouts if applicable, invalid output, and incomplete output. After the agreed retry limit, stop or refer for human review rather than silently accepting missing results.
5. Invoke the recommendation stage only when required upstream results are valid, or use the agreed safe incomplete-result path.
6. Enforce a termination condition: a completed recommendation, an explicit manual-review/approval wait state, or a terminal failure state that is visible and auditable.
7. Keep recommendation and explanation separate from any executable action.

Retry limit is two attempts per agent. No provider timeout has been implemented because the selected agent implementation is deterministic and local. Workflow uses the existing typed states; manual review exhaustion is visible as `awaiting_manual_review` rather than silently accepting missing outputs.

## Autonomy modes

- **Human approval required:** workflow presents the proposed recommendation and waits at the agreed approval point before marking the review as approved/completed.
- **Human review only on exception:** workflow may complete without routine approval only when all agreed validation and decision conditions pass; failures, incomplete outputs, or defined exceptions route to human review.

Confirmed boundary: sign-off approves the recommendation record only, not a banking action. In exception-only mode, any warning/critical finding and any exhausted agent output is an exception. Neither mode authorizes a banking action.

## AI implementation choice

Use the deterministic mocked AI implementation. Agent results conform to typed discriminated contracts, pass runtime schema validation, and use synthetic cases only. An LLM provider is not configured in this phase.

## Review gate

Review agent responsibility/input/output contracts, supervisor state and hand-offs, failure/retry behavior, termination rules, autonomy gates, and decision basis before connecting the frontend.

## Acceptance criteria

- At least three specialised agents have distinct responsibilities and structured typed inputs/outputs.
- A supervisor coordinates execution and controlled hand-offs.
- Findings and agent execution are traceable.
- Retries and invalid/incomplete results have a defined safe outcome.
- Workflow has explicit states and termination conditions.
- Final outcome is one of the required recommendation categories with an explainable basis.
- Both autonomy modes are supported and human review/approval is not confused with executing an action.
