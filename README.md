# RAG Testing POC (`ob-AI` + `ob-e2e`)

A proof-of-concept workspace combining **AI-assisted RAG codebase indexing & Playwright failure triage** (`ob-AI`) with a **Playwright + TypeScript live UI automation framework** (`ob-e2e`) for the OpenBank Admin Portal (`https://admin.open-bank.tech`).

---

## Repository Structure

| Project | Purpose | Details |
|---|---|---|
| [`ob-e2e/`](./ob-e2e/README.md) | Live Playwright + TypeScript UI automation | Page Object Model (`pages/`), custom fixtures (`fixtures/uiFixture.ts`), reusable `storageState` auth (`tests/web/auth.setup.ts` → `auth/auth.json`), and POM-aligned live specs (`tests/web/*.spec.ts`) |
| [`ob-AI/`](./ob-AI/README.md) | TypeScript + LangChain RAG assistant & triage | Hybrid vector store (`LocalHashEmbeddings` / `OpenAIEmbeddings` + BM25/RRF), RAG evaluation suite, and Playwright JUnit XML failure triage (`rag/triageJunit.ts`) |

---

## Quick Start

### 1. `ob-e2e` (Live UI Tests)

```powershell
cd ob-e2e
npm install
npx playwright install chromium
```

Configure `ob-e2e/.env` (see `ob-e2e/.env.example`):

```env
LIVE_BASE_URL=https://admin.open-bank.tech
OB_OPERATOR_USER=<keycloak-username>
OB_OPERATOR_PASS=<keycloak-password>
```

Run typecheck and the live Playwright suite (authenticates once via `auth.setup.ts`, stores session in `auth/auth.json`, and refreshes automatically if expired):

```powershell
npm run typecheck
npm test
```

View the HTML report:

```powershell
npm run test:report
```

### 2. `ob-AI` (RAG Assistant & Failure Triage)

```powershell
cd ob-AI
npm install
```

Configure `ob-AI/.env` (see `ob-AI/.env.example`), then run indexing, queries, evaluation, or Playwright JUnit triage—see [`ob-AI/README.md`](./ob-AI/README.md) for full CLI commands.
