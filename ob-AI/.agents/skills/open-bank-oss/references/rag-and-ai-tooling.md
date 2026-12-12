# RAG & AI Tooling (`ob-AI`)

`ob-AI` is a LangChain-based TypeScript RAG assistant and Playwright failure-triage CLI for `open-bank-oss`.

## 1. Pipeline Architecture (`ob-AI/rag/`)

| File | Responsibility |
|---|---|
| `indexer.ts` | Walks repo (`CLAUDE.md`, `ARCHITECTURE.md`, `README.md`, `docs/`, `openbank-contracts/`, `ob-e2e/`, `openbank-*/src/main`, `.sql` migrations, `.md`, `.yaml`, `.json`), excludes secrets/build dirs, chunks with language-aware splitters (~1000–1200 chars), tags `service`, `layer`, `ext`, and SQL `Tables:`. |
| `webLoader.ts` | Crawls up to 15 same-origin pages from `https://open-bank.tech/index.html` (skip with `--no-web`). |
| `vectorStore.ts` | Persists `rag-index/index.json`. Uses `LocalHashEmbeddings` (256-dim FNV-1a) for OpenRouter/offline or `OpenAIEmbeddings`. Scores via Reciprocal Rank Fusion (RRF) over cosine similarity + BM25/IDF with domain query expansion and per-source diversity caps. |
| `ragChain.ts` | `OpenBankRagAssistant`: retrieves top 8 chunks + neighbor chunks (up to 10,000 chars), calls `ChatOpenAI` (OpenRouter or OpenAI) or returns local excerpts if no key is set. Exposes `asLangChainTool()` (`search_openbank_codebase`). |
| `triageJunit.ts` | Parses `../ob-e2e/reports/results.xml` (`JUNIT_REPORT_PATH`) and calls `triageTestFailure()` to classify root cause (UI, BFF, microservice, config, or test). |
| `cli.ts` | CLI entry point for `index`, `query`, `chat`, and `triage`. |

## 2. Commands (run from `ob-AI/`)

```powershell
npm run rag:index                    # Full codebase + open-bank.tech web docs
npm run rag:index -- --no-web <dirs> # Index specific folders offline
npm run rag:query -- "<question>"    # Single Q&A with citations & confidence metrics
npm run rag:chat                     # Interactive Q&A session
npm run rag:triage                   # Triage failed ob-e2e JUnit test cases
npm run typecheck; npm test          # Typecheck & smoke tests
```

## 3. Providing This Skill to Your RAG Agent (Inside or Outside the Repo)

1. **System Prompt Injection**: Load `SKILL.md` from this skill folder into your agent's system prompt (e.g., `ChatPromptTemplate` in `ob-AI/rag/ragChain.ts` or your external RAG agent's prompt) so the agent knows the architecture, ground-truth precedence, and layer-by-layer triage rules before retrieving chunks.
2. **Vector Index Inclusion**:
   - If the skill is inside `open-bank-oss` (`.agents/skills/open-bank-oss/`), `npm run rag:index` indexes it automatically.
   - If you move this skill folder **outside** the repo (e.g., to `~/.gemini/config/skills/open-bank-oss/` or an external RAG project), pass its path to `ob-AI`:
     ```powershell
     npm run rag:index -- --no-web "C:\path\to\open-bank-oss-skill"
     ```
     (Or load `SKILL.md` + `references/*.md` directly into your external RAG agent's document loader.)
3. **Service Filtering**: When calling `asLangChainTool()` (`search_openbank_codebase`), pass the optional `service` filter (e.g., `openbank-admin-ui`, `openbank-ledger-service`, `ob-e2e`) for targeted high-precision retrieval.
