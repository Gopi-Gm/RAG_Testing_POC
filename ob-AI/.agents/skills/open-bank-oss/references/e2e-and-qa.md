# E2E Testing & QA (`ob-e2e`)

`ob-e2e` is the Playwright + TypeScript UI automation framework targeting `openbank-admin-ui` (default `APP_BASE_URL=http://localhost:3000`).

## 1. Framework Structure (`ob-e2e/`)

| Component | Path | Purpose |
|---|---|---|
| **Constants** | `constants/routes.ts`, `constants/users.ts` | Centralized `ROUTES` paths and `OPERATOR_USERS` role profiles |
| **Page Objects** | `pages/*.ts` | POM classes extending `BasePage` |
| **Fixtures** | `fixtures/uiFixture.ts` | Playwright DI exposing `UiFixtures` |
| **Test Data & Utils** | `testdata/users.json`, `utils/` | Role capability matrix, `RandomDataUtil`, `DataProvider`, `Helper` |
| **Test Suites** | `tests/web/*.spec.ts` | 8 Playwright test suites |
| **Guides & Plans** | `playwright-mcp-context.md`, `prompts/testplan.md`, `docs/Framework-Step-By-Step.md`, `docs/test-cases.md` | Coding conventions, test inventory, and step-by-step docs |

## 2. Page Objects & Suites

- **Page Objects (`ob-e2e/pages/`)**: `BasePage.ts` (shell locators, `navigateTo()`, `signInAs(role)`), `LoginPage.ts`, `DashboardPage.ts`, `AccountsPage.ts`, `PaymentsPage.ts`, `CompliancePage.ts`, `GovernancePage.ts`, `OperationsPage.ts`.
- **Operator Roles (`constants/users.ts`)**: `ROLE_OPERATOR`, `ROLE_VIEWER`, `ROLE_ADMIN`, `ROLE_COMPLIANCE`, `ROLE_PAYMENTS`, `ROLE_TREASURY_DEALER`, `ROLE_TREASURY_SENIOR_APPROVER`, `ROLE_MARKETING`, `ROLE_SUPERVISOR`.
- **Test Suites (`ob-e2e/tests/web/`)**:
  - `auth.spec.ts` — Unauthenticated gates, BFF `401` relay, login.
  - `auth-rbac.spec.ts` — RBAC & four-eyes segregation (`ROLE_VIEWER` vs privileged roles).
  - `core-banking.spec.ts` — Accounts, IBANs, Customer 360, SEPA Instant, SWIFT, Treasury.
  - `compliance-ai.spec.ts` — AML, sanctions, KYC, `AgentInsightsPanel` HITL controls.
  - `governance-observability.spec.ts` — Security scanner freshness, `/system/tests`, service map, audit.
  - `graceful-degradation.spec.ts` — `<DataUnavailable />` rendering for `404`/`502`/`401`/`403`/`200 []`.
  - `operations-domains.spec.ts` — Day-end close, approvals, cards, lending, ledger, interest, catalog, campaigns, settings.
  - `ux-a11y-i18n.spec.ts` — `cs` / `en` i18n parity, keyboard nav, accessibility.

## 3. Running & Triaging

- Commands (in `ob-e2e/`): `npm run typecheck`, `npm test`, `npm run test:smoke`.
- JUnit results are written to `ob-e2e/reports/results.xml` and can be triaged automatically via `ob-AI` (`npm run rag:triage`).
