# Multi-Agent Onboarding Case Reviewer

A full-stack assessment project that reviews **synthetic-only** onboarding cases using a supervised set of typed specialist agents and produces an explainable recommendation. This is a local demonstration, not a banking decision system.

## Quick start

Requires Node.js 20+ and npm.

1. In `backend/`, install dependencies: `npm install`.
2. Copy `backend/.env.example` to `backend/.env` and adjust values if needed. No secrets or AI credentials are required.
3. From `backend/`, start the API: `npm run dev`. By default, it serves `http://localhost:4000`, creates `backend/data/onboarding.sqlite`, and seeds one sample if the database has no cases.
4. In a separate terminal, from `frontend/`, install dependencies: `npm install`.
5. From `frontend/`, run `npm run dev`. Vite prints the local URL and proxies `/api` to `http://localhost:4000`.

To verify: from `backend/`, run `npm run typecheck`, `npm test`, and `npm run build`; from `frontend/`, run `npm run build` and `npm run lint`.

## Architecture

- `frontend/`: React + TypeScript single-page interface for synthetic case creation/selection, review modes, findings, recommendation, trace, and reviewer workflow actions.
- `backend/`: Node.js + TypeScript Express API, validation, services, repositories, SQLite initialization, and deterministic mock agents.
- `sample-data/`: standalone synthetic case input sample.
- `planning/`: phase plans and review gates.

The frontend communicates with the backend over JSON HTTP endpoints. The backend persists cases, supporting-document metadata, risk indicators, workflow state, agent attempts/results, recommendation basis, ordered trace events, and human review events in SQLite. Typed contracts are in the backend domain layer; Zod validates API inputs and agent outputs at runtime.

## Agent responsibilities

1. **Document Completeness Agent** — identifies case-listed documents marked not provided. It does not invent a required-document checklist.
2. **Identity Consistency Agent** — flags the configured synthetic discrepancy between identity issuing country and address country. It does not verify identity.
3. **Risk Indicator Agent** — summarizes supplied synthetic indicators and upstream findings. High/medium/low map to critical/warning/info findings for this demo only.
4. **Recommendation Agent** — consolidates typed results and returns an outcome and basis. It has no executable-action interface.

## Workflow and orchestration

The supervisor runs agents in controlled order: document and identity checks, risk assessment using their findings, then recommendation. Each output is checked against its agent-specific schema, persisted, and added to an ordered execution trace. Agent exceptions, schema-invalid results, and incomplete results are retried up to two total attempts. If the result remains invalid/incomplete, the workflow waits for manual review and does not create a recommendation.

Autonomy modes:

- **Human approval required:** after a recommendation, the workflow waits for explicit sign-off. Declining sign-off routes to manual review.
- **Human review only on exception:** any warning/critical finding or exhausted agent output waits for manual review; otherwise the workflow completes.

Reviewer transitions change workflow/audit state only. The system never executes a banking action.

## Synthetic demo policy and assumptions

The recommendation policy was not defined in the original requirements. For this demonstration, the agreed policy is: a missing case-listed document, the configured country discrepancy, or any high-labelled risk indicator yields `refer_for_manual_review`; otherwise the result is `approve`. No `reject` criteria were provided, so the mock does not produce `reject`. These are explicit demo rules, not banking policy, and must not be used for real cases.

Further scope decisions: SQLite; API case creation plus list/retrieve selection; no case-file import; supporting documents are metadata only with no binary upload or content analysis; deterministic mock implementation rather than an external LLM.

## Completed functionality

- Synthetic case create/list/retrieve API and seeded data.
- SQLite relational schema and synthetic sample input.
- Four specialized typed agents with supervisor hand-offs, validation, retry, trace, and recommendation basis.
- Both autonomy modes and human approval/manual review transitions.
- React UI for case creation/selection, case details, agent findings, recommendation, workflow status, and trace.
- Four automated backend orchestration tests covering successful workflow, human approval, exception routing/manual completion, and incomplete-agent retry/fallback.

## Known limitations

- The AI implementation is deterministic mock logic; no LLM/provider integration is configured.
- The synthetic policy is deliberately narrow; no rejection policy or general banking rules are present.
- No document file upload, storage, OCR, or document-content analysis.
- No authentication/authorization, multi-user access controls, or production deployment setup.
- Review execution is synchronous in the API request; a long-running production workflow would need an appropriate durable execution model.
- Frontend and backend contracts are maintained separately rather than generated from one shared package.
- Human review completion records workflow completion only; it is not an approval to execute an external action.

## Security considerations

Use synthetic data only. Do not enter real customer, identity, address, employment, or banking information. The local demo has no authentication and is not suitable for network exposure. Keep `.env` files and secrets out of Git; `.env.example` contains only non-secret local defaults. Recommendations are advisory demonstration output and are not identity verification or banking actions.

## Productionisation considerations

Before any real-world use, replace demo rules with approved, versioned policy and obtain appropriate legal, compliance, risk, and security review. Add authentication/authorization, least-privilege access, encryption and key management, secure secret handling, privacy controls, input/output validation, retention/deletion rules, protected and tamper-evident audit logs, operational monitoring, availability controls, and independent testing. Review provider data handling before any external LLM use. Define a separately authorized action service with strict controls; agent recommendations must not directly invoke it.

## Safe autonomy progression

1. Keep all agent results in recommendation-only mode with human approval for every case.
2. Measure decision quality on synthetic and appropriately governed validation data; retain trace, versioned rules, and exception analysis.
3. Consider exception-only completion only for narrowly defined, validated low-risk synthetic/approved categories, while routing uncertainty, failures, policy changes, and out-of-scope inputs to people.
4. Require formal governance, monitoring, rollback, access controls, and independent approval before any greater autonomy. Any future executable action must remain a separate, explicitly authorized workflow with human oversight appropriate to the risk.

No increased autonomy or external action execution is implemented by this project.

## AI development tools and decision attribution

- AI development assistance used for this repository: GitHub Copilot Chat (GPT-6 Luna) for planning, code drafting, and refinement. Update this disclosure if any additional tools were used.
- Choices confirmed by the candidate during the implementation session included SQLite, create/select-sample case entry, deterministic mock agents, the documented conservative synthetic recommendation policy, and the two autonomy gates.
- The candidate should review the final source and amend this section to accurately identify any architecture or implementation decisions they personally made, changed, or validated. AI-assisted implementation is not represented as solely candidate-authored work.

## Commit history

The repository contains phase-oriented commits on `main`; use `git log --oneline` to review them. Keep future commits focused on one reviewed phase or coherent change. This README does not claim that a new Phase 4 commit has been created.
