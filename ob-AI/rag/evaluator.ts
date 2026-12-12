import path from 'node:path';
import { StringOutputParser } from '@langchain/core/output_parsers';
import { ChatPromptTemplate } from '@langchain/core/prompts';
import { ChatOpenAI } from '@langchain/openai';
import { OpenBankRagAssistant, type RagAnswer } from './ragChain.js';
import type { CodeChunkMetadata, ScoredDocument } from './vectorStore.js';

const SENSITIVE_BASENAME_PATTERNS = [/^\.env/i, /\.pem$/i, /\.key$/i, /\.jks$/i, /\.p12$/i, /secret/i];

export interface EvalCase {
  id: string;
  question: string;
  expectedSources?: string[];
  expectedTerms?: string[];
  outOfScope?: boolean;
  maxOutOfScopeConfidencePct?: number;
}

export interface IndexHealthReport {
  healthy: boolean;
  totalChunks: number;
  uniqueSources: number;
  emptyChunks: number;
  sensitiveSources: string[];
  brokenChunkSequences: string[];
}

export interface AnswerValidationResult {
  valid: boolean;
  nonEmpty: boolean;
  citedPaths: string[];
  unverifiedCitations: string[];
  matchedTerms: string[];
  missingTerms: string[];
  abstainedAsExpected: boolean | null;
}

export interface LlmJudgeResult {
  faithfulness: number;
  relevance: number;
  reasoning: string;
}

export interface EvalCaseResult {
  id: string;
  question: string;
  outOfScope: boolean;
  passed: boolean;
  hitAtK: boolean | null;
  reciprocalRank: number | null;
  termCoverage: number | null;
  topConfidencePct: number;
  retrievedSources: string[];
  answerValidation?: AnswerValidationResult;
  judge?: LlmJudgeResult;
  failureReasons: string[];
}

export interface EvalSummary {
  k: number;
  totalCases: number;
  passedCases: number;
  inScopeCases: number;
  hitRateAtK: number;
  mrr: number;
  avgTermCoverage: number;
  citationPassRate: number | null;
  results: EvalCaseResult[];
}

/**
 * Validates structural health of the indexed chunks: non-empty content,
 * no leaked sensitive filenames, and contiguous chunkIndex sequences per source.
 */
export function validateIndexHealth(
  entries: Array<{ id: string; contentLength: number; metadata: CodeChunkMetadata }>,
): IndexHealthReport {
  const sourceChunks = new Map<string, number[]>();
  const sensitiveSources = new Set<string>();
  let emptyChunks = 0;

  for (const entry of entries) {
    if (entry.contentLength === 0) {
      emptyChunks++;
    }
    const source = entry.metadata.source;
    const base = source.startsWith('http') ? '' : path.basename(source);
    if (base && SENSITIVE_BASENAME_PATTERNS.some((re) => re.test(base))) {
      sensitiveSources.add(source);
    }
    if (entry.metadata.chunkIndex !== undefined) {
      const list = sourceChunks.get(source) ?? [];
      list.push(entry.metadata.chunkIndex);
      sourceChunks.set(source, list);
    }
  }

  const brokenChunkSequences: string[] = [];
  for (const [source, indices] of sourceChunks.entries()) {
    const sorted = [...indices].sort((a, b) => a - b);
    for (let i = 0; i < sorted.length; i++) {
      if (sorted[i] !== i) {
        brokenChunkSequences.push(source);
        break;
      }
    }
  }

  return {
    healthy:
      entries.length > 0 &&
      emptyChunks === 0 &&
      sensitiveSources.size === 0 &&
      brokenChunkSequences.length === 0,
    totalChunks: entries.length,
    uniqueSources: sourceChunks.size,
    emptyChunks,
    sensitiveSources: [...sensitiveSources],
    brokenChunkSequences,
  };
}

/**
 * Extracts file path and open-bank.tech URL citations from an answer string.
 */
export function extractCitedPaths(answerText: string): string[] {
  const cited = new Set<string>();
  const urlRegex = /https:\/\/open-bank\.tech\/[^\s)\]`"'>]*/gi;
  const pathRegex =
    /(?:^|[\s(`"'[])((?:openbank-[a-z0-9-]+|ob-e2e|ob-ai|docs|openbank-contracts)\/[a-zA-Z0-9_./-]+\.[a-z0-9]+|(?:CLAUDE|ARCHITECTURE|README)\.md)/g;

  let match: RegExpExecArray | null;
  while ((match = urlRegex.exec(answerText)) !== null) {
    cited.add(match[0].replace(/[.,;:]+$/, ''));
  }
  while ((match = pathRegex.exec(answerText)) !== null) {
    cited.add(match[1].replace(/[.,;:]+$/, ''));
  }
  return [...cited];
}

function sourceMatches(actual: string, expected: string): boolean {
  const normActual = actual.replace(/\\/g, '/').toLowerCase();
  const normExpected = expected.replace(/\\/g, '/').toLowerCase();
  return normActual === normExpected || normActual.includes(normExpected) || normExpected.includes(normActual);
}

/**
 * Validates a generated RAG answer for non-emptiness, citation integrity against
 * retrieved sources, expected key terms, and abstention on out-of-scope queries.
 */
export function validateRagAnswer(
  ragAnswer: RagAnswer,
  evalCase?: Partial<EvalCase>,
): AnswerValidationResult {
  const text = ragAnswer.answer.trim();
  const nonEmpty = text.length > 0;
  const citedPaths = extractCitedPaths(text);

  const unverifiedCitations = citedPaths.filter(
    (cited) => !ragAnswer.sources.some((src) => sourceMatches(src, cited)),
  );

  const lowerAnswer = text.toLowerCase();
  const expectedTerms = evalCase?.expectedTerms ?? [];
  const matchedTerms = expectedTerms.filter((t) => lowerAnswer.includes(t.toLowerCase()));
  const missingTerms = expectedTerms.filter((t) => !lowerAnswer.includes(t.toLowerCase()));

  let abstainedAsExpected: boolean | null = null;
  if (evalCase?.outOfScope && ragAnswer.usedLlm) {
    abstainedAsExpected =
      /(?:do(?:es)? not contain|not enough information|insufficient|missing|cannot answer|no (?:relevant )?(?:context|information)|not mentioned)/i.test(
        text,
      );
  }

  const valid =
    nonEmpty &&
    unverifiedCitations.length === 0 &&
    (evalCase?.outOfScope ? abstainedAsExpected !== false : missingTerms.length === 0);

  return {
    valid,
    nonEmpty,
    citedPaths,
    unverifiedCitations,
    matchedTerms,
    missingTerms,
    abstainedAsExpected,
  };
}

async function judgeRagAnswer(
  question: string,
  scoredDocs: ScoredDocument[],
  answer: string,
): Promise<LlmJudgeResult | undefined> {
  if (!process.env.OPENAI_API_KEY?.trim()) return undefined;

  const context = scoredDocs
    .map((s, i) => `[${i + 1}] ${s.doc.metadata.source}\n${s.doc.pageContent}`)
    .join('\n\n---\n\n')
    .slice(0, 9000);

  const prompt = ChatPromptTemplate.fromTemplate(
    `You are a strict RAG evaluator. Score the assistant's answer from 1 to 5 on:
- faithfulness: Are all claims and file citations strictly supported by the Context? (5 = fully grounded, 1 = hallucinated)
- relevance: Does the answer directly and accurately answer the Question? (5 = complete & accurate, 1 = off-topic/wrong)

Return ONLY valid JSON: {{"faithfulness": <1-5>, "relevance": <1-5>, "reasoning": "<short 1-sentence reason>"}}

Question: {question}

Context:
{context}

Answer:
{answer}`,
  );

  const modelName = process.env.RAG_MODEL || 'gpt-4o-mini';
  const baseUrl = process.env.OPENAI_BASE_URL?.trim();
  const llm = new ChatOpenAI({
    model: modelName,
    temperature: 0,
    configuration: baseUrl ? { baseURL: baseUrl } : undefined,
  });

  try {
    const raw = await prompt.pipe(llm).pipe(new StringOutputParser()).invoke({ question, context, answer });
    const jsonMatch = /\{[\s\S]*\}/.exec(raw);
    if (!jsonMatch) return undefined;
    const parsed = JSON.parse(jsonMatch[0]) as Partial<LlmJudgeResult>;
    return {
      faithfulness: Number(parsed.faithfulness) || 0,
      relevance: Number(parsed.relevance) || 0,
      reasoning: String(parsed.reasoning || ''),
    };
  } catch {
    return undefined;
  }
}

/**
 * Runs retrieval (Hit@k, MRR, term coverage) and optional LLM answer + judge
 * validation across a golden evaluation dataset.
 */
export async function evaluateRagDataset(
  assistant: OpenBankRagAssistant,
  cases: EvalCase[],
  options: { k?: number; runLlm?: boolean; runJudge?: boolean } = {},
): Promise<EvalSummary> {
  const k = options.k ?? 8;
  const runLlm = Boolean(options.runLlm);
  const runJudge = Boolean(options.runJudge && runLlm);

  const results: EvalCaseResult[] = [];

  for (const evalCase of cases) {
    const scoredDocs = await assistant.retrieveWithScores(evalCase.question, k);
    const retrievedSources = [...new Set(scoredDocs.map((s) => s.doc.metadata.source))];
    const topConfidencePct = scoredDocs.length > 0 ? scoredDocs[0].confidencePct : 0;
    const failureReasons: string[] = [];

    if (evalCase.outOfScope) {
      const maxConf = evalCase.maxOutOfScopeConfidencePct ?? 75;
      if (topConfidencePct > maxConf) {
        failureReasons.push(`Out-of-scope confidence ${topConfidencePct}% exceeded max ${maxConf}%`);
      }

      let answerValidation: AnswerValidationResult | undefined;
      let judge: LlmJudgeResult | undefined;
      if (runLlm) {
        const res = await assistant.ask(evalCase.question);
        answerValidation = validateRagAnswer(res, evalCase);
        if (!answerValidation.valid) {
          failureReasons.push('Answer failed validation on out-of-scope query');
        }
        if (runJudge) {
          judge = await judgeRagAnswer(evalCase.question, scoredDocs, res.answer);
        }
      }

      results.push({
        id: evalCase.id,
        question: evalCase.question,
        outOfScope: true,
        passed: failureReasons.length === 0,
        hitAtK: null,
        reciprocalRank: null,
        termCoverage: null,
        topConfidencePct,
        retrievedSources,
        answerValidation,
        judge,
        failureReasons,
      });
      continue;
    }

    const expectedSources = evalCase.expectedSources ?? [];
    let firstMatchIdx = -1;
    if (expectedSources.length > 0) {
      firstMatchIdx = scoredDocs.findIndex((s) =>
        expectedSources.some((exp) => sourceMatches(s.doc.metadata.source, exp)),
      );
    }

    const hitAtK = expectedSources.length > 0 ? firstMatchIdx !== -1 : scoredDocs.length > 0;
    const reciprocalRank = firstMatchIdx !== -1 ? 1 / (firstMatchIdx + 1) : 0;
    if (!hitAtK) {
      failureReasons.push(`Expected source(s) [${expectedSources.join(', ')}] not in top ${k}`);
    }

    const combinedContext = scoredDocs.map((s) => s.doc.pageContent.toLowerCase()).join('\n');
    const expectedTerms = evalCase.expectedTerms ?? [];
    const matchedTerms = expectedTerms.filter((t) => combinedContext.includes(t.toLowerCase()));
    const termCoverage = expectedTerms.length > 0 ? matchedTerms.length / expectedTerms.length : 1;
    if (expectedTerms.length > 0 && termCoverage < 0.5) {
      failureReasons.push(`Low retrieved term coverage (${matchedTerms.length}/${expectedTerms.length})`);
    }

    let answerValidation: AnswerValidationResult | undefined;
    let judge: LlmJudgeResult | undefined;
    if (runLlm) {
      const res = await assistant.ask(evalCase.question);
      answerValidation = validateRagAnswer(res, evalCase);
      if (answerValidation.unverifiedCitations.length > 0) {
        failureReasons.push(`Unverified citations: ${answerValidation.unverifiedCitations.join(', ')}`);
      }
      if (!answerValidation.nonEmpty) {
        failureReasons.push('Empty answer');
      }
      if (runJudge) {
        judge = await judgeRagAnswer(evalCase.question, scoredDocs, res.answer);
        if (judge && (judge.faithfulness < 3 || judge.relevance < 3)) {
          failureReasons.push(`Low judge score (faithfulness=${judge.faithfulness}, relevance=${judge.relevance})`);
        }
      }
    }

    results.push({
      id: evalCase.id,
      question: evalCase.question,
      outOfScope: false,
      passed: failureReasons.length === 0,
      hitAtK,
      reciprocalRank,
      termCoverage,
      topConfidencePct,
      retrievedSources,
      answerValidation,
      judge,
      failureReasons,
    });
  }

  const inScope = results.filter((r) => !r.outOfScope);
  const hitRateAtK =
    inScope.length > 0 ? inScope.filter((r) => r.hitAtK).length / inScope.length : 0;
  const mrr =
    inScope.length > 0
      ? inScope.reduce((sum, r) => sum + (r.reciprocalRank ?? 0), 0) / inScope.length
      : 0;
  const avgTermCoverage =
    inScope.length > 0
      ? inScope.reduce((sum, r) => sum + (r.termCoverage ?? 0), 0) / inScope.length
      : 0;

  const llmEvaluated = results.filter((r) => r.answerValidation !== undefined);
  const citationPassRate =
    llmEvaluated.length > 0
      ? llmEvaluated.filter((r) => r.answerValidation!.unverifiedCitations.length === 0).length /
        llmEvaluated.length
      : null;

  return {
    k,
    totalCases: results.length,
    passedCases: results.filter((r) => r.passed).length,
    inScopeCases: inScope.length,
    hitRateAtK,
    mrr,
    avgTermCoverage,
    citationPassRate,
    results,
  };
}
