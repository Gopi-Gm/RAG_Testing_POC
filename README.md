# RAG Testing POC (`ob-AI` + `ob-e2e`)

A proof-of-concept workspace combining **AI-assisted RAG codebase indexing & Playwright failure triage** (`ob-AI`) with a **Playwright + TypeScript live UI automation framework** (`ob-e2e`) for the OpenBank Admin Portal (`https://admin.open-bank.tech`).

---

## Repository Structure

```text
RAG_Testing/
├── ob-e2e/                 # Playwright + TypeScript live UI E2E framework
│   ├── auth/               # Runtime storageState (auth.json, gitignored)
│   ├── fixtures/           # Custom Playwright fixtures (uiFixture.ts)
│   ├── pages/              # Page Object Models extending BasePage
│   ├── reports/            # HTML report & JUnit XML (results.xml)
│   ├── tests/web/          # Auth setup + POM-aligned live UI spec files
│   ├── utils/              # DataReader, dataGenerator, helper
│   └── playwright.config.ts
├── ob-AI/                  # TypeScript + LangChain RAG assistant & triage
│   ├── .agents/skills/     # OpenBank domain skills injected into RAG prompts
│   ├── rag/                # Indexer, hybrid vector store, RAG chain, evaluator, JUnit triage
│   └── tests/              # RAG assistant unit tests
└── .gitignore
```

---

## `ob-e2e` — Live UI Automation

Targets `https://admin.open-bank.tech` with Keycloak SSO (`https://kc.open-bank.tech`).

### Authentication & `storageState`
- [`ob-e2e/tests/web/auth.setup.ts`](./ob-e2e/tests/web/auth.setup.ts) runs as the `setup` project before `chromium`.
- It checks `ob-e2e/auth/auth.json` against `/dashboard`; if valid, it reuses the session, and if missing or expired, it signs in via Keycloak SSO and saves a fresh `auth/auth.json`.
- [`ob-e2e/tests/web/auth.spec.ts`](./ob-e2e/tests/web/auth.spec.ts) uses an empty `storageState` so public/unauthenticated and sign-out tests never invalidate the shared session.

### POM-Aligned Test Suites (`ob-e2e/tests/web/`)
| Spec File | Page Objects | Coverage |
|---|---|---|
| [`auth.spec.ts`](./ob-e2e/tests/web/auth.spec.ts) | `LoginPage`, `PrivacyPage` | Root redirect, EN/CS toggle, `/privacy`, invalid SSO credentials, sign in & sign out |
| [`dashboard.spec.ts`](./ob-e2e/tests/web/dashboard.spec.ts) | `DashboardPage`, `InfrastructurePage` | Dashboard metrics/health/work queues, Quick Search to Infrastructure, theme toggle |
| [`core-banking.spec.ts`](./ob-e2e/tests/web/core-banking.spec.ts) | `PartiesPage`, `AccountsPage`, `TransactionsPage`, `OnboardingPage` | Parties list & detail view, Accounts, Transactions, Onboarding |
| [`payments.spec.ts`](./ob-e2e/tests/web/payments.spec.ts) | `PaymentsPage` | Payments console & rail scope filters (`All`, `SEPA`) |
| [`compliance.spec.ts`](./ob-e2e/tests/web/compliance.spec.ts) | `CompliancePage` | Sanctions Screening metrics, RBAC `/auth/forbidden` on `/aml` & `/kyc` |
| [`governance.spec.ts`](./ob-e2e/tests/web/governance.spec.ts) | `GovernancePage` | Security Scanner, Test Intelligence, Services, ADR Docs, RBAC on `/audit` |
| [`operations.spec.ts`](./ob-e2e/tests/web/operations.spec.ts) | `OperationsPage` | Settings profile details, RBAC `/auth/forbidden` on `/approvals` |

### Setup & Commands (`ob-e2e`)
```powershell
cd ob-e2e
npm install
npx playwright install chromium
```

Configure `ob-e2e/.env` (see [`ob-e2e/.env.example`](./ob-e2e/.env.example)):
```env
LIVE_BASE_URL=https://admin.open-bank.tech
OB_OPERATOR_USER=<keycloak-username>
OB_OPERATOR_PASS=<keycloak-password>
```

| Command | Description |
|---|---|
| `npm run typecheck` | Run TypeScript type checking (`tsc --noEmit`) |
| `npm test` | Run setup + all 16 live UI tests (generates `reports/index.html` and `reports/results.xml`) |
| `npm run test:headed` | Run tests in headed browser mode |
| `npm run test:ui` | Open Playwright UI mode |
| `npm run test:smoke` | Run `@smoke`-tagged tests |
| `npm run test:auth` | Run `@auth`-tagged tests |
| `npm run test:report` | Open the generated HTML report (`reports/`) |

---

## `ob-AI` — RAG Assistant, Evaluator & Failure Triage

A TypeScript + LangChain RAG pipeline that indexes the codebase, OpenAPI contracts, SQL migrations, domain skills, and `ob-e2e` tests into a local hybrid vector store (`rag-index/index.json`).

### Key Capabilities
- **Hybrid Retrieval (`rag/vectorStore.ts`):** Combines `LocalHashEmbeddings` (256-dim FNV-1a, zero-cost offline) or `OpenAIEmbeddings` with BM25/IDF via Reciprocal Rank Fusion (RRF).
- **Skill-Aware Answer Chain (`rag/ragChain.ts`):** Injects `.agents/skills/open-bank-oss/SKILL.md` into `ChatPromptTemplate` for ground-truth layer-by-layer answers.
- **Playwright Failure Triage (`rag/triageJunit.ts`):** Reads `../ob-e2e/reports/results.xml` and classifies failing test cases by root-cause layer (`UI`, `BFF`, `microservice`, `config`, or `test`).
- **Evaluation (`rag/evaluator.ts`, `rag/evalCli.ts`):** Validates index health, `HitRate@k`, `MRR`, citation integrity, and optional LLM-as-a-Judge scoring.

### Setup & Commands (`ob-AI`)
```powershell
cd ob-AI
npm install
```

Configure `ob-AI/.env` (see [`ob-AI/.env.example`](./ob-AI/.env.example)), then run:

| Command | Description |
|---|---|
| `npm run typecheck` | Run TypeScript type checking (`tsc --noEmit`) |
| `npm run rag:index` | Build/update the local vector index (`rag-index/index.json`) |
| `npm run rag:query` | Run a single RAG query from the CLI |
| `npm run rag:chat` | Start interactive RAG chat |
| `npm run rag:triage` | Triage failures from `../ob-e2e/reports/results.xml` |
| `npm run rag:eval` | Run the RAG evaluation dataset & health checks |
| `npm test` | Run `ob-AI` unit tests (`tests/rag-assistant.test.ts`) |

For full configuration and pipeline details, see [`ob-AI/README.md`](./ob-AI/README.md) and [`ob-e2e/README.md`](./ob-e2e/README.md).
