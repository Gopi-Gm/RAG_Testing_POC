---
name: open-bank-oss
description: >-
  Complete domain, architecture, functional flows, database schemas, UI routes/fields,
  E2E testing, governance, and RAG-tooling guide for the open-bank-oss banking
  platform. Use when a RAG agent or coding assistant answers questions about
  OpenBank, traces end-to-end API/UI/DB/Kafka/Temporal flows, looks up Flyway
  tables or UI fields, diagnoses ob-e2e failures, or checks CI/governance rules.
---

# OpenBank (`open-bank-oss`) — Full Project Skill

Use this skill to ground answers, code navigation, and failure triage across the entire `open-bank-oss` monorepo (~74 deployable modules, Kotlin/Quarkus microservices, Next.js `openbank-admin-ui`, `openbank-libs`, `openbank-contracts`, `openbank-infra`, `ob-e2e`, and `ob-AI`).

## Ground-Truth Precedence

When sources disagree, resolve in this order (paths relative to the `open-bank-oss` repo root):
1. `openbank-libs/governance/rules.yaml` — machine-enforced CI rules (authoritative).
2. `docs/adr/README.md` & `docs/adr/DIGEST.md` — Architecture Decision Records (always check `Delivery-Status`: `Shipped` vs `Partial` vs `Planned`).
3. `ARCHITECTURE.md` & `CLAUDE.md` — contributor architecture map and engineering pitfalls.
4. `README.md` & `docs/ROADMAP.md` — platform status and sandbox capabilities.

Never claim a `Planned` or `Partial` ADR capability is fully live without verifying the service's `src/main` and `ob-e2e` tests.

## Reference Documents (Progressive Disclosure)

Load the reference file(s) matching the question or task:

1. **[Functional Banking Flows](./references/functional-flows.md)** — End-to-end flows: account opening & Customer 360, payments/SEPA/VoP/clearing/FX, double-entry ledger & day-end close, KYC/KYB/AML/sanctions, lending/cards/disputes, PSD2/SCA/consent/delegations, treasury/reporting, and AI ops.
2. **[Database Schemas & Flyway Inventory](./references/database-schemas.md)** — Database-per-service rules, outbox & partitioning conventions, and verified Flyway table names across all core microservices.
3. **[Frontend, BFFs, UI Routes & Fields](./references/frontend-and-edges.md)** — `openbank-admin-ui` pages, Next.js BFF `/api/*` routes, verified UI form fields/buttons/`data-testid`s, and `customer-edge` / `psd2-service` / `api-gateway` / `agent-service`.
4. **[Services & Bounded Contexts](./references/services-and-bounded-contexts.md)** — Full catalog of `openbank-*` microservices, AI/auditor agents, and `openbank-libs*` shared libraries.
5. **[Architecture & Backend Patterns](./references/architecture-and-patterns.md)** — Hexagonal layout (`domain/`, `application/`, `infrastructure/`), transactional outbox + Kafka, Temporal workflows, `openbank-contracts/` + `pacts/`, and `openbank-infra`.
6. **[E2E Testing & QA (`ob-e2e`)](./references/e2e-and-qa.md)** — Playwright + TypeScript POM framework (`constants/`, `pages/`, `fixtures/`, `tests/web/`), operator roles, test suites, and JUnit failure triage.
7. **[RAG & AI Tooling (`ob-AI`)](./references/rag-and-ai-tooling.md)** — LangChain hybrid RAG pipeline (`indexer.ts`, `vectorStore.ts`, `ragChain.ts`, `triageJunit.ts`, `webLoader.ts`), CLI commands, and how to inject/index this skill.
8. **[Governance, CI & Pitfalls](./references/governance-and-pitfalls.md)** — `rules.yaml`, commit/PR/release-please rules, `gates.yaml`, Gradle build commands, and high-frequency Quarkus/Kotlin/Postgres pitfalls.
9. **[Exact SQL Column Definitions](./references/db-column-details.md)** — Verified column names, data types, defaults, and constraints from Flyway migrations (`accounts`, `gl_accounts`, `journal_entries`, `balances`, `transactions`, `parties`, `sepa_payments`, `sct_inst_payments`, `aml_cases`, `sanctions_checks`, `kyc_cases`, `loan_application`, `loan`, `cards`, `consents`).
10. **[API Contracts & JSON Schemas](./references/api-contracts-schemas.md)** — Exact JSON request/response fields, headers (`Idempotency-Key`, `X-Customer-Party-Id`), and status codes for Accounts, SEPA Payments, and Next.js BFF routes.
11. **[Core Implementation Logic](./references/core-implementation-logic.md)** — Verified Kotlin/Quarkus idempotency, coroutine `SecurityIdentity`, IDOR `404` guard, and Next.js BFF proxy/timeout patterns.

## End-to-End Trace Workflow (for RAG & Investigation)

When answering a cross-cutting question (e.g., *"How does X work from UI to DB?"*):
1. **UI & BFF**: Check `openbank-admin-ui/src/app/` (`page.tsx` and `api/*/route.ts`) and `ob-e2e/pages/` + `ob-e2e/constants/routes.ts`.
2. **Contract**: Check `openbank-contracts/<service>/` or `<service>/openapi.yaml`.
3. **Service Core**: Trace `infrastructure/rest/` -> `application/port/in/` -> `application/usecase/` -> `domain/` -> `application/port/out/`.
4. **Persistence & Events**: Check `infrastructure/persistence/`, `src/main/resources/db/migration/V*.sql`, and `infrastructure/kafka/` (or `messaging/`) + `pacts/`.
5. **Cite exact file paths** and distinguish implemented code from `Partial`/`Planned` ADRs.
