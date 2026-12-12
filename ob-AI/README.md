# `ob-AI` — OpenBank RAG Assistant, Evaluator & Playwright Failure Triage

`ob-AI` is a TypeScript + LangChain Retrieval-Augmented Generation (RAG) assistant, evaluation suite, and Playwright JUnit failure-triage CLI for `open-bank-oss` and `ob-e2e`. It indexes the codebase, OpenAPI contracts, Flyway SQL migrations, `.agents/skills/open-bank-oss/` docs, `open-bank.tech` web docs, and `ob-e2e` tests into a local hybrid vector store (`rag-index/index.json`) so you can query the project, triage test failures, and validate retrieval/answer accuracy.

---

## Tools & Technologies

| Category | Technology / Tool | Purpose |
|---|---|---|
| **Runtime & Language** | Node.js, TypeScript (`^5.8.2`), `tsx` (`^4.19.3`) | ESM TypeScript execution (`ES2022` / `Node16`) without a separate build step |
| **RAG & Orchestration** | `@langchain/core` (`^0.3.42`), `@langchain/openai` (`^0.4.4`) | `ChatPromptTemplate`, `RunnableSequence`, `ChatOpenAI`, and `asLangChainTool()` |
| **Chunking** | `@langchain/textsplitters` (`^0.1.0`) | Language-aware splitting (`js`, `java`, `markdown`, generic text) |
| **LLM Provider** | OpenRouter (`https://openrouter.ai/api/v1`) or OpenAI | Default OpenRouter free model: `nvidia/nemotron-3-ultra-550b-a55b:free` (or `gpt-4o-mini` on OpenAI) |
| **Embeddings & Search** | `LocalHashEmbeddings` (256-dim FNV-1a) / `OpenAIEmbeddings` | Zero-cost offline embeddings + hybrid Cosine & BM25/IDF Reciprocal Rank Fusion (RRF) |
| **Validation & Config** | `zod` (`^3.24.2`), `dotenv` (`^16.4.7`) | LangChain tool schema validation and `.env` loading |
| **Evaluation & Testing** | `rag/evaluator.ts`, `node:test`, `node:assert/strict` | Index health, Hit@k, MRR, citation integrity, LLM-as-a-Judge, and unit tests |

---

## How It Works (Step-by-Step Pipeline)

1. **Codebase, Skill & Web Discovery ([`rag/cli.ts`](rag/cli.ts), [`rag/indexer.ts`](rag/indexer.ts), [`rag/webLoader.ts`](rag/webLoader.ts))**
   - `getDefaultIncludeDirs()` discovers `CLAUDE.md`, `ARCHITECTURE.md`, `README.md`, `docs/`, `openbank-contracts/`, `ob-e2e/`, `ob-AI/.agents/skills/open-bank-oss/`, and `src/main` (or `src`) across all `openbank-*` microservices and UIs (including Flyway `.sql` migrations).
   - Crawls up to `15` same-origin HTML pages from `https://open-bank.tech/index.html` (skip with `--no-web`).
   - Excludes sensitive files (`.env*`, `.pem`, `.key`, `.jks`, `.p12`, `*secret*`), build/vendor folders (`node_modules`, `build`, `.git`, `.gradle`, `reports`, `rag-index`, `test-results`, `allure-results`), empty files, and files `> 250 KB`.

2. **Language-Aware Chunking & Metadata ([`rag/indexer.ts`](rag/indexer.ts))**
   - Splits `.ts`/`.tsx`/`.js`/`.kt`/`.java`/`.md` at `1200` chars (`180` overlap) and `.yaml`/`.yml`/`.json`/`.sql` at `1000` chars (`150` overlap).
   - Prepends `[Service: <service> | File: <relPath>]` headers (plus `Tables: ...` extracted from `CREATE TABLE` statements for `.sql` files) and stores `service`, `layer`, `ext`, and `chunkIndex` metadata.
   - Supports `--append` to add new folders into an existing `rag-index/index.json` without overwriting it.

3. **Hybrid Vector Store & Retrieval ([`rag/vectorStore.ts`](rag/vectorStore.ts))**
   - Persists chunks, metadata, and vectors to `rag-index/index.json`.
   - Automatically uses `LocalHashEmbeddings` (256-dim FNV-1a token + character-trigram) when `RAG_EMBEDDINGS_PROVIDER=local`, `OPENAI_API_KEY` is empty, or `OPENAI_BASE_URL` is non-OpenAI (e.g., OpenRouter); otherwise uses `OpenAIEmbeddings` (`text-embedding-3-small`).
   - Expands domain terms (`db`/`table`, `customer`, `auth`/`login`), scores candidates with **Cosine Similarity + BM25/IDF** combined via **Reciprocal Rank Fusion (RRF)** (`rrfK = 60`, `1.4x` BM25 weight), applies intent boosts for overview docs and `.sql` migrations, and caps at `2` chunks per source.

4. **Context Assembly, Skill Injection & Answer Chain ([`rag/ragChain.ts`](rag/ragChain.ts))**
   - Retrieves top `8` chunks and appends adjacent `chunkIndex + 1` neighbor chunks (`formatDocsWithNeighbors`, up to `10,000` chars).
   - Loads [`.agents/skills/open-bank-oss/SKILL.md`](.agents/skills/open-bank-oss/SKILL.md) into `ChatPromptTemplate` so the LLM follows OpenBank's ground-truth precedence and layer-by-layer trace rules.
   - Calls `ChatOpenAI` via `RunnableSequence` (or falls back to `extractRelevantExcerpt` local retrieval if `OPENAI_API_KEY` is unset) and returns `RagMetrics` (`retrievalMs`, `llmMs`, `totalMs`, `topConfidencePct`, `avgConfidencePct`, `sourceScores`).
   - Exposes `asLangChainTool()` (`search_openbank_codebase`) for agent integration.

5. **Playwright Failure Triage ([`rag/triageJunit.ts`](rag/triageJunit.ts))**
   - Parses `<testcase>` `<failure>`/`<error>` entries from `../ob-e2e/reports/results.xml` (`JUNIT_REPORT_PATH`) and uses `triageTestFailure()` to classify the likely root-cause layer (`UI`, `BFF`, `microservice`, `config`, or `test`).

6. **RAG Validation & Evaluation ([`rag/evaluator.ts`](rag/evaluator.ts), [`rag/evalCli.ts`](rag/evalCli.ts), [`rag/evalDataset.json`](rag/evalDataset.json))**
   - `validateIndexHealth()`: Checks for empty chunks, sensitive file leaks, and broken `chunkIndex` sequences.
   - `evaluateRagDataset()`: Computes `HitRate@k`, `MRR`, `Avg Term Coverage`, and out-of-scope checks against `rag/evalDataset.json`.
   - `validateRagAnswer()`: Verifies citation integrity (catches hallucinated file paths/URLs not present in `sources`) and optional LLM-as-a-Judge scoring (`faithfulness` and `relevance`).

---

## Setup

1. **Install dependencies:**
   ```powershell
   cd d:\RAG_Testing\ob-AI
   npm install
   ```

2. **Configure environment variables:**
   Copy `.env.example` to `.env` and choose your mode:
   - **OpenRouter (free models supported):**
     ```env
     OPENAI_API_KEY=sk-or-v1-...
     OPENAI_BASE_URL=https://openrouter.ai/api/v1
     RAG_MODEL=nvidia/nemotron-3-ultra-550b-a55b:free
     RAG_EMBEDDINGS_PROVIDER=local
     RAG_REPO_ROOT=..
     RAG_INDEX_PATH=./rag-index/index.json
     RAG_DOCS_URL=https://open-bank.tech/index.html
     JUNIT_REPORT_PATH=../ob-e2e/reports/results.xml
     ```
   - **OpenAI:** Set `OPENAI_API_KEY=sk-...`, leave `OPENAI_BASE_URL` empty, and set `RAG_MODEL=gpt-4o-mini`.
   - **Offline / No API Key:** Leave `OPENAI_API_KEY` empty to run in local retrieval mode (returns matching sources and excerpts).

---

## How to Run

### 1. Build or Update the RAG Index
- **Full index** (local repo + `.agents/skills/open-bank-oss` + `open-bank.tech` web docs):
  ```powershell
  npm run rag:index
  ```
- **Offline index of specific folders:**
  ```powershell
  npm run rag:index -- --no-web ob-e2e ob-AI/.agents/skills/open-bank-oss
  ```
- **Append a folder to an existing index without overwriting:**
  ```powershell
  npm run rag:index -- --no-web --append ob-AI/.agents/skills/open-bank-oss
  ```

### 2. Query & Chat
- **Ask a single question:**
  ```powershell
  npm run rag:query -- "How does transactional outbox work for Kafka events?"
  ```
- **Interactive Q&A chat** (type `exit` or `quit` to stop):
  ```powershell
  npm run rag:chat
  ```

### 3. Triage Playwright E2E Failures
- Reads `JUNIT_REPORT_PATH` (default `../ob-e2e/reports/results.xml`) and diagnoses each failed test:
  ```powershell
  npm run rag:triage
  ```

### 4. Validate & Evaluate RAG Quality
- **Offline validation** (index health + retrieval `HitRate@8`, `MRR`, and term coverage):
  ```powershell
  npm run rag:eval
  ```
- **Full validation with LLM** (also checks generated answer citations & abstention):
  ```powershell
  npm run rag:eval -- --llm
  ```
- **Full validation + LLM-as-a-Judge** (scores `faithfulness` and `relevance` 1–5):
  ```powershell
  npm run rag:eval -- --llm --judge
  ```

### 5. Typecheck & Unit Tests
```powershell
npm run typecheck
npm test
```

For a deeper technical breakdown of every module, see [`implementation-steps.md`](implementation-steps.md).
