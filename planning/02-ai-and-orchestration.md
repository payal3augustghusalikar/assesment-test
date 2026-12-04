# Phase 2 — AI Agents and Orchestration

## Goal

Implement genuine task decomposition: specialised agents with distinct goals and typed results, coordinated by a supervisor/orchestrator that controls hand-offs, workflow state, termination, failures, and the consolidated recommendation.

## Planned agents

At least three are required. The following responsibilities are examples directly aligned with the requirement; confirm the selected set and policy before implementation.

| Agent | Goal and input | Structured output / responsibility |
|---|---|---|
| Document Completeness Agent | Case document information and the required-document expectations agreed for synthetic cases | Completeness findings, missing/unclear items, and status; does not decide the final case outcome |
| Identity Consistency Agent | Identity, profile, and address details in the case | Consistency findings and discrepancies; does not claim real-world identity verification |
| Risk Indicator Agent | Basic risk indicators and relevant typed findings from prior agents | Risk findings and rationale using only agreed synthetic rules; no unstated policy thresholds |
| Recommendation Agent | Typed outputs from prior agents and case context | Consolidated `Approve`, `Reject`, or `Refer for manual review` recommendation with an explainable basis; not an executable action |

Each agent contract must define goal, required input, output type, responsibility boundary, and failure/incomplete-output status. These are workflow participants with explicit tasks and outputs, not merely functions named “agents.”

## Supervisor/orchestrator plan

1. Accept a case and create a review workflow with an explicit initial state.
2. Schedule the agreed specialist agents and pass only their defined typed inputs.
3. Validate each result before handing it to dependent agents; record findings and execution trace.
4. Apply defined retry/failure handling for agent errors, timeouts if applicable, invalid output, and incomplete output. After the agreed retry limit, stop or refer for human review rather than silently accepting missing results.
5. Invoke the recommendation stage only when required upstream results are valid, or use the agreed safe incomplete-result path.
6. Enforce a termination condition: a completed recommendation, an explicit manual-review/approval wait state, or a terminal failure state that is visible and auditable.
7. Keep recommendation and explanation separate from any executable action.

Retry count, timeout policy, and exact terminal-state names are implementation decisions to confirm during this phase; no values are specified in the request.

## Autonomy modes

- **Human approval required:** workflow presents the proposed recommendation and waits at the agreed approval point before marking the review as approved/completed.
- **Human review only on exception:** workflow may complete without routine approval only when all agreed validation and decision conditions pass; failures, incomplete outputs, or defined exceptions route to human review.

The approval boundary, allowed state transitions, and definition of exception must be agreed. Neither mode authorizes an unspecified banking action.

## AI implementation choice

Use either an LLM provider or a mocked AI implementation, as permitted. Make the choice explicit and record provider/model/configuration if applicable. Agent results must conform to typed contracts regardless of implementation. Use synthetic cases only.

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
