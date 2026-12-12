import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import { evaluateRagDataset, validateIndexHealth, type EvalCase } from './evaluator.js';
import { OpenBankRagAssistant } from './ragChain.js';

dotenv.config();

async function main() {
  const args = process.argv.slice(2);
  const runLlm = args.includes('--llm');
  const runJudge = args.includes('--judge');
  const datasetArg = args.find((a) => !a.startsWith('--'));

  const indexPath = path.resolve(process.cwd(), process.env.RAG_INDEX_PATH || './rag-index/index.json');
  const datasetPath = path.resolve(process.cwd(), datasetArg || './rag/evalDataset.json');

  if (!fs.existsSync(indexPath)) {
    console.error(`RAG index not found at ${indexPath}. Run \`npm run rag:index\` first.`);
    process.exit(1);
  }
  if (!fs.existsSync(datasetPath)) {
    console.error(`Evaluation dataset not found at ${datasetPath}.`);
    process.exit(1);
  }

  const assistant = new OpenBankRagAssistant(indexPath);
  const health = validateIndexHealth(assistant.getIndexEntries());

  console.log('=== Index Health ===');
  console.log(
    `Healthy: ${health.healthy ? 'YES' : 'NO'} | Chunks: ${health.totalChunks} | Unique sources: ${health.uniqueSources} | Empty: ${health.emptyChunks} | Sensitive leaks: ${health.sensitiveSources.length} | Broken chunk sequences: ${health.brokenChunkSequences.length}`,
  );
  if (!health.healthy) {
    if (health.sensitiveSources.length > 0) {
      console.error(`Sensitive sources detected: ${health.sensitiveSources.join(', ')}`);
    }
    if (health.brokenChunkSequences.length > 0) {
      console.error(`Broken chunk sequences: ${health.brokenChunkSequences.slice(0, 5).join(', ')}`);
    }
  }

  const cases = JSON.parse(fs.readFileSync(datasetPath, 'utf8')) as EvalCase[];
  const summary = await evaluateRagDataset(assistant, cases, { k: 8, runLlm, runJudge });

  console.log('\n=== RAG Evaluation Results ===');
  for (const r of summary.results) {
    const status = r.passed ? 'PASS' : 'FAIL';
    if (r.outOfScope) {
      console.log(`[${status}] ${r.id} (out-of-scope) | topConf=${r.topConfidencePct}%`);
    } else {
      const rr = r.reciprocalRank !== null ? r.reciprocalRank.toFixed(2) : 'n/a';
      const cov = r.termCoverage !== null ? `${Math.round(r.termCoverage * 100)}%` : 'n/a';
      const judgeInfo = r.judge ? ` | judge=(F:${r.judge.faithfulness}/5, R:${r.judge.relevance}/5)` : '';
      console.log(
        `[${status}] ${r.id} | hit@${summary.k}=${r.hitAtK} | RR=${rr} | termCov=${cov} | topConf=${r.topConfidencePct}%${judgeInfo}`,
      );
    }
    if (!r.passed) {
      console.log(`       Reasons: ${r.failureReasons.join('; ')}`);
      console.log(`       Top retrieved: ${r.retrievedSources.slice(0, 3).join(', ')}`);
    }
  }

  console.log('\n=== Summary ===');
  console.log(
    `Passed: ${summary.passedCases}/${summary.totalCases} | HitRate@${summary.k}: ${Math.round(summary.hitRateAtK * 100)}% | MRR: ${summary.mrr.toFixed(3)} | Avg Term Coverage: ${Math.round(summary.avgTermCoverage * 100)}%`,
  );
  if (summary.citationPassRate !== null) {
    console.log(`Citation Integrity Pass Rate: ${Math.round(summary.citationPassRate * 100)}%`);
  }

  if (!health.healthy || summary.passedCases < summary.totalCases) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
