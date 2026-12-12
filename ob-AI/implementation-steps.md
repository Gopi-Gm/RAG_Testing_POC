# `ob-AI` — RAG Implementation Steps & Architecture Guide

`ob-AI` is a TypeScript + LangChain Retrieval-Augmented Generation (RAG) assistant, evaluation suite, and Playwright JUnit failure-triage CLI for the `open-bank-oss` repository and `ob-e2e` test suite.

---

## 1. Tech Stack & Project Layout

- **Runtime & Language:** Node.js, TypeScript (`^5.8.2`), `tsx` (`^4.19.3`) with `ES2022` / `Node16` ESM (`tsconfig.json`)
- **RAG & LLM Orchestration:** `@langchain/core` (`^0.3.42`), `@langchain/openai` (`^0.4.4`), `@langchain/textsplitters` (`^0.1.0`)
- **Validation & Config:** `zod` (`^3.24.2`), `dotenv` (`^16.4.7`)
- **Testing:** Built-in `node:test` and `node:assert/strict`

| File | Purpose |
|---|---|
| `rag/cli.ts` | CLI entry point for `index`, `query`, and `chat` |
| `rag/indexer.ts` | File discovery, security filtering, language-aware chunking, metadata tagging |
| `rag/webLoader.ts` | Same-origin HTML crawler for `https://open-bank.tech/index.html` |
| `rag/vectorStore.ts` | `LocalHashEmbeddings` / `OpenAIEmbeddings`, JSON vector store, hybrid Cosine + BM25 RRF retrieval |
| `rag/ragChain.ts` | `OpenBankRagAssistant`: neighbor expansion, `SKILL.md` prompt injection, LLM chain / local fallback, `asLangChainTool()` |
| `rag/triageJunit.ts` | Parses Playwright JUnit XML (`results.xml`) and triages failures |
| `rag/evaluator.ts` | Index health checks, citation integrity validation, Hit@k / MRR / LLM-as-a-Judge evaluation |
| `rag/evalCli.ts` | CLI runner for `npm run rag:eval` |
| `rag/evalDataset.json` | Golden evaluation cases (in-scope + out-of-scope) |
| `tests/rag-assistant.test.ts` | Automated unit & smoke tests |
| `.agents/skills/open-bank-oss/` | Domain skill (`SKILL.md` + 11 `references/*.md` files) indexed and injected into prompts |

---

## 2. End-to-End Pipeline

```mermaid
flowchart TD
    A["Local Repo + ob-AI/.agents/skills"] --> B["indexer.ts: Filter & Language-Aware Chunking"]
    W["https://open-bank.tech/index.html"] --> WL["webLoader.ts: Crawl <=15 Pages & Split"]
    B --> VS["vectorStore.ts: Embed & Save to rag-index/index.json"]
    WL --> VS
    Q["User Question / JUnit Failure"] --> QE["extractQueryTerms(): Domain Query Expansion"]
    QE --> RRF["Hybrid Search: Cosine + BM25/IDF -> RRF + Diversity Cap"]
    VS --> RRF
    RRF --> NB["formatDocsWithNeighbors(): Top 8 + Next Chunk <=10k chars"]
    SK[".agents/skills/open-bank-oss/SKILL.md"] --> PR["ChatPromptTemplate + Ground-Truth Rules"]
    NB --> PR
    PR --> LLM{"OPENAI_API_KEY set?"}
    LLM -- Yes --> OAI["ChatOpenAI (OpenRouter / OpenAI)"]
    LLM -- No --> LOC["Local Retrieval Fallback (extractRelevantExcerpt)"]
    OAI --> OUT["RagAnswer + Metrics + Sources"]
    LOC --> OUT
    OUT --> VAL["evaluator.ts: Citation Integrity, Hit@k, MRR, Judge"]
```

---

## 3. Step-by-Step How It Was Built & Works

### Step 1: Codebase Discovery & Security Filtering (`rag/cli.ts`, `rag/indexer.ts`)
1. **`getDefaultIncludeDirs()`** (`rag/cli.ts`) discovers:
   - Root docs & specs: `CLAUDE.md`, `ARCHITECTURE.md`, `README.md`, `docs`, `openbank-contracts`, `ob-e2e`
   - Skill docs: `ob-AI/.agents/skills/open-bank-oss` (and `.agents/skills/open-bank-oss`)
   - Microservices & UIs: every `openbank-*` directory's `src/main` (or `src`), which includes Flyway `.sql` migrations.
2. **`walkFiles()` & `collectAllowedFile()`** (`rag/indexer.ts`) enforce strict filters:
   - **Allowed extensions:** `.ts`, `.tsx`, `.js`, `.kt`, `.java`, `.md`, `.yaml`, `.yml`, `.json`, `.sql`.
   - **Excluded directories:** `.git`, `.gradle`, `build`, `node_modules`, `quarkus-app`, `reports`, `rag-index`, `test-results`, `allure-results`.
   - **Sensitive files excluded:** anything matching `/^\.env/i`, `/\.pem$/i`, `/\.key$/i`, `/\.jks$/i`, `/\.p12$/i`, `/secret/i`.
   - **Size limits:** skips empty files (`0` bytes) and files larger than `250 * 1024` bytes (`250 KB`).

### Step 2: Web Documentation Crawling (`rag/webLoader.ts`)
- Unless `--no-web` is passed to `rag:index`, `loadWebDocsChunks()` crawls up to `15` same-origin HTML/text pages starting from `https://open-bank.tech/index.html` (or `RAG_DOCS_URL`).
- Strips `<script>`, `<style>`, `<noscript>`, `<svg>`, and HTML tags via `htmlToReadableText()`, extracts same-origin `.html`/`/` links, and splits content into `1200`-char chunks (`150` overlap) tagged with `service: 'open-bank-docs'`, `layer: 'docs'`, `ext: '.html'`.

### Step 3: Language-Aware Chunking & Metadata Tagging (`rag/indexer.ts`)
- **Metadata (`CodeChunkMetadata`):** Every chunk is tagged with:
  - `source`: repo-relative path (or URL)
  - `service`: detected `openbank-*`, `ob-e2e`, `ob-ai` (case-insensitive), or `repo-root`
  - `layer`: `test` | `contract` | `docs` | `config` | `source`
  - `ext`: file extension
  - `chunkIndex`: `0, 1, 2, ...` per file
- **Chunking & Overlap:**
  - `.ts`, `.tsx`, `.js`, `.kt`, `.java`, `.md` use `RecursiveCharacterTextSplitter.fromLanguage(lang, { chunkSize: 1200, chunkOverlap: 180 })`.
  - `.yaml`, `.yml`, `.json`, `.sql` use `new RecursiveCharacterTextSplitter({ chunkSize: 1000, chunkOverlap: 150 })`.
- **Context Headers:** Every chunk is prefixed with `[Service: <service> | File: <relPath>]`. For `.sql` files, `CREATE TABLE` names are extracted and appended as `| Tables: ...`.
- **Incremental Appending:** Passing `--append` to `npm run rag:index` loads the existing `rag-index/index.json` first and appends new chunks instead of overwriting it.

### Step 4: Embeddings & Vector Persistence (`rag/vectorStore.ts`)
- **`createEmbeddings()`** selects the embedding provider:
  - **`LocalHashEmbeddings` (default offline/OpenRouter):** Used when `RAG_EMBEDDINGS_PROVIDER=local`, `OPENAI_API_KEY` is empty, or `OPENAI_BASE_URL` is non-OpenAI (e.g., `https://openrouter.ai/api/v1`). Embeds tokens (`weight = 1.5`) and character trigrams (`weight = 0.5`) into a `256`-dimensional L2-normalized vector using FNV-1a hashing.
  - **`OpenAIEmbeddings`:** Used when `OPENAI_API_KEY` is set for `api.openai.com` (`text-embedding-3-small`).
- **`LocalCodeVectorStore`** saves all chunks, metadata, and vectors to `rag-index/index.json` (`save()` / `load()`), and builds an in-memory inverted document-frequency map (`docFreq`) and `(source, chunkIndex)` lookup map (`indexBySourceAndChunk`).

### Step 5: Hybrid Retrieval & Ranking (`rag/vectorStore.ts`)
When `similaritySearchWithScore(query, k = 8, filter?)` runs:
1. **Metadata Filtering:** Optionally filters candidates by `service`, `layer`, or `ext`.
2. **Query Expansion (`extractQueryTerms`):** Strips stop words and expands domain synonyms:
   - `db`/`database`/`table`/`tables` → adds `create`, `table`, `schema`, `migration`
   - `customer` → adds `party`, `account`
   - `auth`/`login` → adds `session`, `jwt`, `rbac`
3. **Dual Scoring:**
   - **Dense Vector Score:** Cosine similarity between query vector and chunk vector.
   - **BM25/IDF Lexical Score:** Term-frequency saturated (`tf` capped at `5`) IDF score over chunk content + `1.5 * idf` bonus for matches in `service` / `source` path.
   - **Intent Boosts:** `+0.35` for overview queries (`how ... work`, `overview`, `architecture`, `what is`) matching `open-bank-docs` or `architecture.md`/`readme.md`/`claude.md`; `+0.35` for DB queries matching `.sql` files.
4. **Reciprocal Rank Fusion (RRF):** Combines vector rank and BM25 rank with `rrfK = 60` and `1.4` weight on BM25 rank, plus `intentBoost * 0.02`.
5. **Diversity Filter & Confidence:** Caps results at **2 chunks per `source`** so multiple files/URLs surface, and normalizes scores into `confidencePct` (`0–100%`).

### Step 6: Context Assembly, Skill Injection & Generation (`rag/ragChain.ts`)
1. **Neighbor Expansion (`formatDocsWithNeighbors`):** For each of the top 8 retrieved chunks, fetches `chunkIndex + 1` via `store.getNeighborContent()` so code/docs split across a chunk boundary stay intact, up to `maxTotalChars = 10000`.
2. **Skill Prompt Injection (`loadSkillGuidance`):** Reads `.agents/skills/open-bank-oss/SKILL.md` (stripping YAML frontmatter and escaping `{`/`}`), injecting OpenBank's ground-truth precedence and end-to-end trace rules directly into `ChatPromptTemplate`.
3. **Answer Synthesis (`OpenBankRagAssistant.ask`):**
   - **With `OPENAI_API_KEY`:** Invokes `RunnableSequence.from([prompt, llm, new StringOutputParser()])` using `ChatOpenAI` (`temperature: 0`, `RAG_MODEL` defaulting to `gpt-4o-mini`, optional `OPENAI_BASE_URL` with OpenRouter headers).
   - **Without `OPENAI_API_KEY`:** Falls back to local retrieval mode (`extractRelevantExcerpt`), returning the top 5 sources with keyword-matched line excerpts.
   - **Metrics (`RagMetrics`):** Reports `retrievalMs`, `llmMs`, `totalMs`, `chunksRetrieved`, `topConfidencePct`, `avgConfidencePct`, `model`, and per-source `sourceScores`.
4. **Agent Tool (`asLangChainTool`):** Exposes `search_openbank_codebase` as a Zod-validated LangChain tool with optional `service` filter.

### Step 7: Playwright Failure Triage (`rag/triageJunit.ts`)
- Reads `JUNIT_REPORT_PATH` (default `../ob-e2e/reports/results.xml`), parses `<testcase>` `<failure>`/`<error>` entries with `parseJunitFailures()`, and calls `assistant.triageTestFailure()` to diagnose the likely root-cause layer (`UI`, `BFF`, `microservice`, `config`, or `test`) and suggest a fix with citations.

### Step 8: RAG Validation & Evaluation (`rag/evaluator.ts`, `rag/evalCli.ts`, `rag/evalDataset.json`)
- **`validateIndexHealth()`:** Verifies non-empty index, `0` empty chunks, `0` sensitive file leaks, and contiguous `chunkIndex` sequences per source.
- **`validateRagAnswer()`:** Verifies non-empty answers, **citation integrity** (ensures file paths / `open-bank.tech` URLs cited in the answer exist in `sources`), expected terms, and abstention on out-of-scope queries.
- **`evaluateRagDataset()`:** Runs `rag/evalDataset.json` to compute **HitRate@k**, **MRR (Mean Reciprocal Rank)**, and **Avg Term Coverage**, with optional `--llm` answer validation and `--judge` (LLM-as-a-Judge scoring `faithfulness` and `relevance` 1–5).

---

## 4. Configuration & Commands

### Environment Variables (`.env`)
```env
OPENAI_API_KEY=your_key_here              # Leave empty for offline local retrieval mode
OPENAI_BASE_URL=https://openrouter.ai/api/v1
RAG_MODEL=nvidia/nemotron-3-ultra-550b-a55b:free
RAG_EMBEDDINGS_PROVIDER=local             # 'local' or omit for OpenAI embeddings on api.openai.com
RAG_REPO_ROOT=..
RAG_INDEX_PATH=./rag-index/index.json
RAG_DOCS_URL=https://open-bank.tech/index.html
JUNIT_REPORT_PATH=../ob-e2e/reports/results.xml
```

### NPM Scripts (`package.json`)
```powershell
npm run rag:index                              # Full rebuild (codebase + .agents skill + web docs)
npm run rag:index -- --no-web --append <dir>   # Append a folder to existing index without web crawl
npm run rag:query -- "<question>"              # Single-shot Q&A with citations & timing stats
npm run rag:chat                               # Interactive CLI chat
npm run rag:triage                             # Triage failed Playwright tests from JUnit XML
npm run rag:eval                               # Validate index health & retrieval metrics (Hit@8, MRR)
npm run rag:eval -- --llm --judge              # Also validate LLM answers, citations & judge scores
npm run typecheck                              # TypeScript check (tsc --noEmit)
npm test                                       # Run unit & smoke tests (tests/rag-assistant.test.ts)
```
