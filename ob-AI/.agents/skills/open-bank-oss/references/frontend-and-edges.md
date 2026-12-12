# Frontend, BFFs, UI Routes & Fields

External actors never call internal Quarkus microservices directly. All traffic enters through a dedicated edge or BFF.

## 1. `openbank-admin-ui` (Operator Backoffice — Next.js + BFF)

- **Location**: `openbank-admin-ui/src/` (`app/`, `components/`, `lib/`, `types/`, `auth.ts`, `instrumentation*.ts`).
- **Key rule**: The browser talks only to the Next.js server-side BFF (`/api/*`); backend service URLs stay server-side (ADR-0056). Graceful degradation renders `<DataUnavailable />` (`data-testid="data-unavailable-{not_deployed|unreachable|unauthorized|no_data}"`) on `404`, `502`, `401`/`403`, or empty results.

### Key UI Page Routes (`openbank-admin-ui/src/app/**/page.tsx`)
- **Auth & Shell**: `/auth/login`, `/auth/error`, `/auth/forbidden`, `/dashboard`, `/settings`, `/feedback`
- **Core Banking**: `/accounts`, `/accounts/new`, `/accounts/[id]`, `/parties`, `/parties/new`, `/parties/[id]`, `/customer-360`, `/transactions`, `/ledger`, `/interest`, `/standing-orders`, `/sdd`, `/fx`, `/fees`
- **Payments & Clearing**: `/payments`, `/payments/[id]`, `/sepa-instant`, `/swift`, `/swift/[id]`, `/clearing`, `/settlements`, `/settlements/[id]`
- **Compliance & Risk**: `/aml`, `/aml/[id]`, `/sanctions`, `/kyc`, `/business-onboarding`, `/onboarding`, `/onboarding/analytics`, `/fraud`, `/pid`, `/consents`, `/privacy`, `/identity-cases`, `/legal-process`
- **Lending, Cards & Products**: `/lending`, `/lending/applications/[id]`, `/lending/compliance-packs`, `/lending/risk`, `/cards`, `/cards/[id]`, `/cards/capabilities`, `/cards/disputes`, `/cards/tokens`, `/disputes`, `/product-catalog`, `/product-studio`
- **Treasury, Balance Sheet & Regulatory**: `/treasury`, `/treasury/deals`, `/treasury/deals/new`, `/treasury/approvals`, `/treasury/nostro`, `/treasury/counterparties`, `/treasury/limits`, `/treasury/positions`, `/balance-sheet`, `/balance-sheet/snapshots/[id]`, `/regulatory`, `/reporting`
- **Operations & Growth**: `/day-end`, `/approvals`, `/delegations`, `/delegations/mcp-channel`, `/campaigns`, `/campaigns/new`, `/campaigns/referrals/new`, `/segments`, `/loyalty`, `/communication`, `/notifications`, `/document-templates`
- **AI Ops, Governance & System**: `/devops`, `/finops`, `/iaops`, `/security`, `/system/tests`, `/system/agent`, `/system/health`, `/system/readiness`, `/services`, `/observability`, `/temporal`, `/audit`, `/docs/adr`, `/docs/threat-models`

### Key BFF API Routes (`openbank-admin-ui/src/app/api/**/route.ts`)
- `/api/auth/[...nextauth]`, `/api/auth/federated-logout`
- `/api/sepa-payments`, `/api/domestic-payments`, `/api/settlements/[id]`, `/api/settlements/approvals/[id]`, `/api/fx/rates`, `/api/fx/history`
- `/api/customer-360/[partyId]`, `/api/customer-360/[partyId]/graph`, `/api/onboarding/funnel-analytics`
- `/api/sanctions/screen`, `/api/sanctions/lists`, `/api/sanctions/approvals`, `/api/compliance/ask`, `/api/compliance/controls`, `/api/compliance/trace`
- `/api/closings/runs`, `/api/closings/runs/latest`, `/api/closings/runs/[runId]/failures`, `/api/approvals/pending`
- `/api/product-catalog`, `/api/product-catalog/fees`, `/api/campaigns`, `/api/segments`, `/api/referral-programs`, `/api/disputes`
- `/api/delegations/*`, `/api/agent/chat`, `/api/agent/mcp`, `/api/agent/proposals`
- `/api/devops/*`, `/api/finops/*`, `/api/iaops/*`, `/api/flaky-test-hunter/*`, `/api/security/*`, `/api/test-intelligence/*`
- `/api/svc/[service]/[...path]` (generic service proxy), `/api/catalog/services`, `/api/catalog/openapi/[service]`

### Verified UI Fields, Buttons & Test IDs (`ob-e2e/pages/*.ts`)
- **App Shell (`BasePage`)**:
  - Navigation: `role="navigation"` (`sidebar|main`), `role="banner"` (`header`), `role="main"`
  - Language toggle (`cs` / `en`): button `/language|en|cs/i`
  - Command palette (`Ctrl+K`): dialog `/command palette/i`, placeholder `/search routes|command/i`
- **Accounts (`AccountsPage` — `/accounts`, `/accounts/new`)**:
  - Inputs/Buttons: label `/iban/i`, button `/search/i`, `/load more/i`, `/create account/i`, `/freeze/i`, `/close account/i`
  - Test IDs: `iban-validation-hint`, `account-row`, `account-status-badge`
- **Payments (`PaymentsPage` — `/payments`, `/sepa-instant`, `/swift`)**:
  - Inputs/Buttons: label `/creditor iban/i`, `/payee name/i`, `/amount/i`; buttons `/verify payee|vop/i`, `/submit payment/i`, `/approve/i`
  - Test IDs: `vop-result-badge`, `payment-row`
- **Compliance (`CompliancePage` — `/aml`, `/sanctions`, `/kyc`)**:
  - Inputs/Buttons: label `/entity name|screen/i`, `/status filter/i`; buttons `/propose/i`, `/approve/i`, `/run screen/i`
  - Test IDs: `aml-case-row`, `aml-decision-status`, `sanctions-result`, `pending-list-approval`
- **Operations (`OperationsPage` — `/day-end`, `/approvals`, `/cards`)**:
  - Buttons/Dialogs: `/run catch-up close/i`, `/verify step-up/i`, `/publish/i`, `/issue card/i`, dialog `/step-up/i`, `/issue card/i`
  - Test IDs: `close-run-status`, `approval-queue-row`
- **Governance (`GovernancePage` — `/security`, `/devops`, `/system/tests`, `/services`)**:
  - Buttons: `/approve insight/i`
  - Test IDs: `security-source-badge`, `security-stale-warning`, `agent-insights-panel`, `detector-chip`, `system-test-row`, `service-map-graph`

## 2. Other Edges & Gateways
- **`openbank-customer-edge`**: Mobile BFF for KMP app; OPA **enforce** mode (ADR-0065).
- **`openbank-psd2-service` & `openbank-developer-portal`**: Berlin Group NextGenPSD2 + Czech ČOBS XS2A (`developer.open-bank.tech`).
- **`openbank-api-gateway`**: Kong ingress, rate limiting, Keycloak JWT (`api.open-bank.tech`, `kc.open-bank.tech/realms/openbank`).
- **`openbank-agent-service` & `openbank-copilot-service`**: Policy-gated MCP tools (OPA + audit) and customer LLM (`copilot.open-bank.tech/api/v1/copilot`).
