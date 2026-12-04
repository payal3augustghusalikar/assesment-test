# Multi-Agent Onboarding Case Reviewer — Project Plan

## Purpose and scope

The project is a full-stack application that reviews **synthetic** banking-onboarding cases through a supervised workflow of specialised AI agents and presents an explainable consolidated recommendation. This plan tracks the requested product and submission requirements and records choices confirmed during implementation.

## Required stack and permitted choices

- Frontend: React with TypeScript.
- Backend: Node.js with TypeScript.
- Persistence: SQLite relational database.
- Agent coordination: an orchestration framework or a custom TypeScript implementation.
- AI: an LLM provider or a mocked implementation.

## Phases and review gates

Each phase is a separate review point. Review and approve its scope and outputs before proceeding to the next phase.

1. **Backend and data foundation** — synthetic case shape, relational persistence, typed API/workflow contracts, and workflow state.
2. **AI agents and orchestration** — defined agent responsibilities, typed hand-offs, supervisor, autonomy modes, trace, outcomes, and failure handling.
3. **Frontend** — case entry, workflow execution/approval interactions, findings, trace, and recommendation display. Implemented in Phase 3.
4. **Verification and submission** — automated test, synthetic sample data, setup and environment example, README, and clear commits. Submission artifacts and validation completed in Phase 4.

The detailed phase plans are in [01-backend-and-data.md](01-backend-and-data.md), [02-ai-and-orchestration.md](02-ai-and-orchestration.md), [03-frontend.md](03-frontend.md), and [04-verification-and-submission.md](04-verification-and-submission.md).

## Cross-phase acceptance checklist

- [x] User can create or select a synthetic onboarding case. Upload/import was not selected.
- [x] Case information covers customer profile, identity, address, employment/company, supporting documents, and basic risk indicators.
- [x] At least three specialised agents have explicit goals, inputs, outputs, and responsibilities.
- [x] Typed structured outputs pass between agents through a supervised workflow with controlled hand-offs and termination conditions.
- [x] Final recommendation uses the applicable approved demo outcomes and includes its basis. Reject is represented in the contract but no mock rule is configured to produce it.
- [x] UI exposes execution trace, agent findings, and final outcome.
- [x] Agent failure or incomplete output is handled without silently producing an unsupported decision.
- [x] Both autonomy modes are supported: human approval required and human review only on exception.
- [x] Recommendations are kept separate from executable actions.
- [x] Only synthetic data is used.
- [x] README, backend `.env.example`, setup instructions, synthetic sample data, database schema/seed, and meaningful automated tests are included.
- [x] README covers architecture, responsibilities, workflow, assumptions, completed functionality, limitations, security, productionisation, safe autonomy progression, and AI-tool/decision disclosure.
- [x] Commit history contains phase-focused commits; no new commit is created by the Phase 4 documentation update.

## Concerns to resolve before implementation

These are unspecified by the request and must be agreed or recorded as explicit assumptions before implementation; this plan does not choose answers:

1. **Case entry:** Phase 1 supports creating a case and selecting seeded samples via list/retrieve API. File upload/import is not included because an upload format was not specified.
2. **Database:** SQLite is selected for Phase 1.
3. **AI implementation:** resolved for Phase 2: deterministic mock agents; no provider/model credentials are used.
4. **Recommendation policy:** resolved for the synthetic demo: missing case-listed documents, a configured identity/address country discrepancy, or any high-labelled risk indicator yields manual referral; otherwise recommend approval. No rejection rule was supplied, so automatic reject is not used.
5. **Autonomy gates:** resolved for Phase 2: all recommendations wait for sign-off in human-approval mode; exception-only mode routes warning/critical findings or exhausted agent results to manual review. Reviewer actions update workflow/audit state only; no banking action is executed.
6. **Supporting documents:** Phase 1 stores synthetic document metadata only. File upload/storage and document-content analysis were not specified and are not included.
7. **Repository/session logistics:** the workspace already contains a Git repository. The request to create the repository at the beginning is therefore already satisfied at workspace level; screen sharing throughout is a session action for the candidate and cannot be performed by this coding assistant.

## Explicit scope boundaries

- Use synthetic information only; do not introduce real customer or banking data.
- Do not infer real banking policy, identity verification standards, risk thresholds, or automated banking actions.
- Do not add authentication, deployment, monitoring, external integrations, or other product features not required here unless the user later requests them.
