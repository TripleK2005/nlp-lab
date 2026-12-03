import {
  END_TOKEN,
  START_TOKEN,
  applyBoundaryTokens,
  escapeLatexToken,
  parseCorpus,
  tokenizeLine,
} from '../../core/tokenizer';
import type { ExecutionStep } from '../../core/types';

export type NgramOrder = 1 | 2 | 3;

export interface NgramInput {
  corpusText: string;
  querySentence: string;
  n: NgramOrder;
  lowercase: boolean;
  stripPunctuation: boolean;
  addBoundaryTokens: boolean;
}

export interface NgramStepDetail {
  context: string[];
  target: string;
  contextIndices: number[];
  targetIndex: number;
  numerator: number;
  denominator: number;
  probability: number;
  log10Probability: number | null;
  cumulativeProbability: number;
  cumulativeLog10: number | null;
  isZero: boolean;
  zeroReason?: 'unseen_context' | 'unseen_ngram';
}

export interface UnigramTableRow {
  token: string;
  count: number;
  total: number;
  probability: number;
}

export interface BigramMatrixData {
  rows: string[];
  cols: string[];
  counts: Record<string, Record<string, number>>;
  probabilities: Record<string, Record<string, number>>;
  rowTotals: Record<string, number>;
}

export interface TrigramTableRow {
  context: [string, string];
  contextKey: string;
  target: string;
  count: number;
  contextCount: number;
  probability: number;
}

export interface NgramCorpusStats {
  sentenceCount: number;
  rawTokenCount: number;
  countedEventTotal: number;
  vocabSize: number;
  vocabulary: string[];
}

export interface NgramSummary {
  sentenceProbability: number;
  log10Probability: number | null;
  hasZeroProbability: boolean;
  zeroStepCount: number;
  overallFormulaLatex: string;
  productLatex: string;
}

export interface NgramSimulationResult {
  n: NgramOrder;
  input: NgramInput;
  corpusStats: NgramCorpusStats;
  tokenizedCorpus: string[][];
  queryTokens: string[];
  steps: ExecutionStep<NgramStepDetail>[];
  summary: NgramSummary;
  tables: {
    unigramRows: UnigramTableRow[];
    bigramMatrix: BigramMatrixData;
    trigramRows: TrigramTableRow[];
  };
  validationError: string | null;
}

const CONTEXT_SEP = '\u0001';

function makeKey(tokens: string[]): string {
  return tokens.join(CONTEXT_SEP);
}

/**
 * Formats a probability value cleanly for KaTeX / UI display.
 */
export function formatProbability(value: number, precision = 4): string {
  if (value === 0) return '0';
  if (value === 1) return '1';
  if (value < 0.0001) {
    return value.toExponential(3);
  }
  const fixed = value.toFixed(precision);
  return fixed.replace(/\.?0+$/, '');
}

function formatProbabilityLatex(value: number, precision = 4): string {
  if (value === 0) return '0';
  if (value === 1) return '1';
  if (value < 0.0001) {
    const [mantissa, exponent] = value.toExponential(3).split('e');
    return `${mantissa} \\times 10^{${Number(exponent)}}`;
  }
  return value.toFixed(precision).replace(/\.?0+$/, '');
}

function isExactDecimal(numerator: number, denominator: number, precision = 4): boolean {
  if (denominator === 0) return true;
  const exact = numerator / denominator;
  const rounded = Number(exact.toFixed(precision));
  return Math.abs(exact - rounded) < 1e-12;
}

function sortTokensAcademic(tokens: string[]): string[] {
  return [...tokens].sort((a, b) => {
    if (a === START_TOKEN && b !== START_TOKEN) return -1;
    if (b === START_TOKEN && a !== START_TOKEN) return 1;
    if (a === END_TOKEN && b !== END_TOKEN) return 1;
    if (b === END_TOKEN && a !== END_TOKEN) return -1;
    return a.localeCompare(b, 'vi');
  });
}

function buildStepLatex(
  n: NgramOrder,
  context: string[],
  target: string,
  numerator: number,
  denominator: number,
  probability: number
): string {
  const tTex = escapeLatexToken(target);
  const probTex = formatProbabilityLatex(probability);
  const eqSign = isExactDecimal(numerator, denominator) ? '=' : '\\approx';

  if (n === 1) {
    if (denominator === 0) {
      return `P(${tTex}) = \\frac{0}{0} = 0`;
    }
    return `P(${tTex}) = \\frac{C(${tTex})}{N} = \\frac{${numerator}}{${denominator}} ${eqSign} ${probTex}`;
  }

  const ctxTex = context.map(escapeLatexToken).join(',\\; ');
  if (denominator === 0) {
    return `P(${tTex} \\mid ${ctxTex}) = \\frac{C(${ctxTex},\\; ${tTex})}{C(${ctxTex})} = \\frac{0}{0} = 0`;
  }
  return `P(${tTex} \\mid ${ctxTex}) = \\frac{C(${ctxTex},\\; ${tTex})}{C(${ctxTex})} = \\frac{${numerator}}{${denominator}} ${eqSign} ${probTex}`;
}

function buildStepExplanation(
  n: NgramOrder,
  context: string[],
  target: string,
  numerator: number,
  denominator: number,
  zeroReason?: 'unseen_context' | 'unseen_ngram'
): string {
  if (n === 1) {
    if (numerator === 0) {
      return `Từ "${target}" không xuất hiện trong tập ngữ liệu huấn luyện (C = 0), nên xác suất bằng 0.`;
    }
    return `Từ "${target}" xuất hiện ${numerator} lần trên tổng số ${denominator} từ trong ngữ liệu.`;
  }

  const ctxDisplay = context.join(' ');
  if (zeroReason === 'unseen_context') {
    return `Ngữ cảnh "${ctxDisplay}" không xuất hiện trong tập ngữ liệu (C = 0), nên xác suất điều kiện bằng 0.`;
  }
  if (zeroReason === 'unseen_ngram') {
    return `Ngữ cảnh "${ctxDisplay}" xuất hiện ${denominator} lần, nhưng không có lần nào theo sau là "${target}" (C = 0).`;
  }
  return `Trong ${denominator} lần ngữ cảnh "${ctxDisplay}" xuất hiện, có ${numerator} lần từ tiếp theo là "${target}".`;
}

/**
 * Pure TypeScript N-gram (Unigram, Bigram, Trigram) MLE simulator.
 */
export function runNgramSimulation(input: NgramInput): NgramSimulationResult {
  const { corpusText, querySentence, n, lowercase, stripPunctuation, addBoundaryTokens } = input;
  const tokOpts = { lowercase, stripPunctuation };

  const rawCorpus = parseCorpus(corpusText, tokOpts);
  const rawQuery = tokenizeLine(querySentence, tokOpts);

  const rawTokenCount = rawCorpus.reduce((sum, sent) => sum + sent.length, 0);
  const rawVocabSet = new Set<string>();
  for (const sent of rawCorpus) {
    for (const token of sent) {
      rawVocabSet.add(token);
    }
  }

  // Always compute corpus padded for each order's table view cleanly
  const tokenizedCorpus = rawCorpus.map((s) => applyBoundaryTokens(s, n, addBoundaryTokens));
  const queryTokens = applyBoundaryTokens(rawQuery, n, addBoundaryTokens);

  // 1. Unigram counts (always over actual words)
  const unigramCounts = new Map<string, number>();
  for (const sent of rawCorpus) {
    for (const token of sent) {
      unigramCounts.set(token, (unigramCounts.get(token) ?? 0) + 1);
    }
  }
  const unigramRows: UnigramTableRow[] = Array.from(unigramCounts.entries())
    .map(([token, count]) => ({
      token,
      count,
      total: rawTokenCount,
      probability: rawTokenCount > 0 ? count / rawTokenCount : 0,
    }))
    .sort((a, b) => b.count - a.count || a.token.localeCompare(b.token, 'vi'));

  // 2. Bigram counts & matrix
  const bigramCorpus = rawCorpus.map((s) => applyBoundaryTokens(s, 2, addBoundaryTokens));
  const bigramCounts = new Map<string, number>();
  const bigramContextCounts = new Map<string, number>();
  const bigramRowSet = new Set<string>();
  const bigramColSet = new Set<string>();

  for (const sent of bigramCorpus) {
    for (let i = 1; i < sent.length; i++) {
      const prev = sent[i - 1];
      const curr = sent[i];
      const key = makeKey([prev, curr]);
      bigramCounts.set(key, (bigramCounts.get(key) ?? 0) + 1);
      bigramContextCounts.set(prev, (bigramContextCounts.get(prev) ?? 0) + 1);
      bigramRowSet.add(prev);
      bigramColSet.add(curr);
    }
  }

  const bigramRowsSorted = sortTokensAcademic(Array.from(bigramRowSet));
  const bigramColsSorted = sortTokensAcademic(Array.from(bigramColSet));
  const bigramCountsObj: Record<string, Record<string, number>> = {};
  const bigramProbsObj: Record<string, Record<string, number>> = {};
  const bigramRowTotalsObj: Record<string, number> = {};

  for (const row of bigramRowsSorted) {
    const total = bigramContextCounts.get(row) ?? 0;
    bigramRowTotalsObj[row] = total;
    bigramCountsObj[row] = {};
    bigramProbsObj[row] = {};
    for (const col of bigramColsSorted) {
      const count = bigramCounts.get(makeKey([row, col])) ?? 0;
      bigramCountsObj[row][col] = count;
      bigramProbsObj[row][col] = total > 0 ? count / total : 0;
    }
  }

  // 3. Trigram counts & table
  const trigramCorpus = rawCorpus.map((s) => applyBoundaryTokens(s, 3, addBoundaryTokens));
  const trigramCounts = new Map<string, number>();
  const trigramContextCounts = new Map<string, number>();
  const trigramEntries = new Map<string, { context: [string, string]; target: string }>();

  for (const sent of trigramCorpus) {
    for (let i = 2; i < sent.length; i++) {
      const wPrev2 = sent[i - 2];
      const wPrev1 = sent[i - 1];
      const target = sent[i];
      const ctxKey = makeKey([wPrev2, wPrev1]);
      const triKey = makeKey([wPrev2, wPrev1, target]);
      trigramCounts.set(triKey, (trigramCounts.get(triKey) ?? 0) + 1);
      trigramContextCounts.set(ctxKey, (trigramContextCounts.get(ctxKey) ?? 0) + 1);
      if (!trigramEntries.has(triKey)) {
        trigramEntries.set(triKey, { context: [wPrev2, wPrev1], target });
      }
    }
  }

  const trigramRows: TrigramTableRow[] = Array.from(trigramEntries.entries())
    .map(([triKey, { context, target }]) => {
      const ctxKey = makeKey(context);
      const count = trigramCounts.get(triKey) ?? 0;
      const contextCount = trigramContextCounts.get(ctxKey) ?? 0;
      return {
        context,
        contextKey: `${context[0]} ${context[1]}`,
        target,
        count,
        contextCount,
        probability: contextCount > 0 ? count / contextCount : 0,
      };
    })
    .sort(
      (a, b) =>
        b.count - a.count ||
        a.contextKey.localeCompare(b.contextKey, 'vi') ||
        a.target.localeCompare(b.target, 'vi')
    );

  // Validation checks
  let validationError: string | null = null;
  if (rawCorpus.length === 0) {
    validationError = 'Ngữ liệu huấn luyện đang trống. Hãy nhập ít nhất một câu để xây dựng mô hình.';
  } else if (rawQuery.length === 0) {
    validationError = 'Câu kiểm tra đang trống. Hãy nhập câu cần tính xác suất.';
  } else if (queryTokens.length < n) {
    validationError = `Mô hình ${n}-gram (khi tắt thẻ biên) cần câu kiểm tra có ít nhất ${n} từ.`;
  }

  // Step-by-step evaluation for selected order n
  const steps: ExecutionStep<NgramStepDetail>[] = [];
  let cumulativeProb = 1;
  let cumulativeLog10: number | null = 0;
  let zeroStepCount = 0;

  if (!validationError) {
    const startIdx = n - 1;
    for (let i = startIdx; i < queryTokens.length; i++) {
      const context = n === 1 ? [] : queryTokens.slice(i - (n - 1), i);
      const contextIndices =
        n === 1 ? [] : Array.from({ length: n - 1 }, (_, offset) => i - (n - 1) + offset);
      const target = queryTokens[i];

      let numerator = 0;
      let denominator = 0;

      if (n === 1) {
        numerator = unigramCounts.get(target) ?? 0;
        denominator = rawTokenCount;
      } else if (n === 2) {
        numerator = bigramCounts.get(makeKey([context[0], target])) ?? 0;
        denominator = bigramContextCounts.get(context[0]) ?? 0;
      } else {
        numerator = trigramCounts.get(makeKey([context[0], context[1], target])) ?? 0;
        denominator = trigramContextCounts.get(makeKey([context[0], context[1]])) ?? 0;
      }

      const probability = denominator > 0 ? numerator / denominator : 0;
      const isZero = probability === 0;
      let zeroReason: 'unseen_context' | 'unseen_ngram' | undefined;

      if (isZero) {
        zeroStepCount += 1;
        if (n > 1 && denominator === 0) {
          zeroReason = 'unseen_context';
        } else {
          zeroReason = 'unseen_ngram';
        }
      }

      const log10Probability = isZero ? null : Math.log10(probability);
      cumulativeProb *= probability;
      if (isZero || cumulativeLog10 === null || log10Probability === null) {
        cumulativeLog10 = null;
      } else {
        cumulativeLog10 += log10Probability;
      }

      const stepIndex = steps.length;
      const title =
        n === 1
          ? `Bước ${stepIndex + 1}: P(${target})`
          : `Bước ${stepIndex + 1}: P(${target} | ${context.join(' ')})`;

      steps.push({
        index: stepIndex,
        title,
        formulaLatex: buildStepLatex(n, context, target, numerator, denominator, probability),
        explanation: buildStepExplanation(n, context, target, numerator, denominator, zeroReason),
        status: isZero ? 'zero' : 'normal',
        detail: {
          context,
          target,
          contextIndices,
          targetIndex: i,
          numerator,
          denominator,
          probability,
          log10Probability,
          cumulativeProbability: cumulativeProb,
          cumulativeLog10,
          isZero,
          zeroReason,
        },
      });
    }
  }

  // Build overall LaTeX formulas
  const sentenceLatexTokens = queryTokens.map(escapeLatexToken).join('\\; ');
  const factorTerms = steps.map((step) => {
    const tTex = escapeLatexToken(step.detail.target);
    if (n === 1) return `P(${tTex})`;
    const ctxTex = step.detail.context.map(escapeLatexToken).join(',\\; ');
    return `P(${tTex} \\mid ${ctxTex})`;
  });

  const fractionTerms = steps.map((step) => `\\frac{${step.detail.numerator}}{${step.detail.denominator}}`);

  const finalProb = steps.length > 0 ? cumulativeProb : 0;
  const finalLog10 = steps.length > 0 ? cumulativeLog10 : null;
  const overallFormulaLatex =
    steps.length > 0
      ? `P(${sentenceLatexTokens}) = ${factorTerms.join(' \\times ')}`
      : '';

  const productLatex =
    steps.length > 0
      ? `P(W) = ${fractionTerms.join(' \\times ')} = ${formatProbabilityLatex(finalProb, 6)}`
      : '';

  const countedEventTotal =
    n === 1
      ? rawTokenCount
      : n === 2
        ? Array.from(bigramCounts.values()).reduce((a, b) => a + b, 0)
        : Array.from(trigramCounts.values()).reduce((a, b) => a + b, 0);

  return {
    n,
    input,
    corpusStats: {
      sentenceCount: rawCorpus.length,
      rawTokenCount,
      countedEventTotal,
      vocabSize: rawVocabSet.size,
      vocabulary: sortTokensAcademic(Array.from(rawVocabSet)),
    },
    tokenizedCorpus,
    queryTokens,
    steps,
    summary: {
      sentenceProbability: finalProb,
      log10Probability: finalLog10,
      hasZeroProbability: zeroStepCount > 0,
      zeroStepCount,
      overallFormulaLatex,
      productLatex,
    },
    tables: {
      unigramRows,
      bigramMatrix: {
        rows: bigramRowsSorted,
        cols: bigramColsSorted,
        counts: bigramCountsObj,
        probabilities: bigramProbsObj,
        rowTotals: bigramRowTotalsObj,
      },
      trigramRows,
    },
    validationError,
  };
}
