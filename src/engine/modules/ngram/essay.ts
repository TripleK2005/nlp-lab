import { escapeLatexToken } from '../../core/tokenizer';
import type { NgramOrder, NgramSimulationResult } from './engine';
import { formatProbability } from './engine';

export interface SentenceCitation {
  sentenceNumber: number;
  sentenceText: string;
  occurrences: number;
}

export interface FrequencyFact {
  labelLatex: string;
  plainLabel: string;
  count: number;
  citations: SentenceCitation[];
}

export interface GuidedEssayStep {
  stepNumber: number;
  title: string;
  goal: string;
  formulaLatex: string;
  numeratorLabel: string;
  numeratorCount: number;
  numeratorCitations: SentenceCitation[];
  denominatorLabel: string;
  denominatorCount: number;
  denominatorCitations: SentenceCitation[];
  probabilityText: string;
  cumulativeText: string;
  isZero: boolean;
  tip: string;
}

export interface CleanEssaySection {
  modelName: string;
  generalFormulaLatex: string;
  chainRuleLatex: string;
  preparedCorpusLines: { index: number; text: string }[];
  preparedQueryText: string;
  frequencyFacts: FrequencyFact[];
  stepFormulasLatex: string[];
  finalSubstitutionLatex: string;
  conclusionText: string;
  logConclusionText: string;
  plainTextEssay: string;
}

export interface GuidedEssaySection {
  roadmap: { step: number; title: string; detail: string }[];
  guidedSteps: GuidedEssayStep[];
  commonPitfalls: string[];
}

export interface NgramEssaySolution {
  n: NgramOrder;
  clean: CleanEssaySection;
  guided: GuidedEssaySection;
}

function getModelDisplayName(n: NgramOrder): string {
  if (n === 1) return 'Unigram (n = 1)';
  if (n === 2) return 'Bigram (n = 2)';
  return 'Trigram (n = 3)';
}

function getGeneralFormulaLatex(n: NgramOrder): string {
  if (n === 1) {
    return 'P(w_i) = \\frac{C(w_i)}{N}, \\qquad P(w_1 w_2 \\dots w_m) = \\prod_{i=1}^{m} P(w_i)';
  }
  if (n === 2) {
    return 'P(w_i \\mid w_{i-1}) = \\frac{C(w_{i-1},\\; w_i)}{C(w_{i-1})}, \\qquad P(W) = \\prod_{i=1}^{m} P(w_i \\mid w_{i-1})';
  }
  return 'P(w_i \\mid w_{i-2},\\; w_{i-1}) = \\frac{C(w_{i-2},\\; w_{i-1},\\; w_i)}{C(w_{i-2},\\; w_{i-1})}, \\qquad P(W) = \\prod_{i=1}^{m} P(w_i \\mid w_{i-2},\\; w_{i-1})';
}

/**
 * Counts how many times a contiguous token sequence `pattern` appears inside each sentence.
 * When `asPrefixOfOrder` is provided (e.g. context of length n-1 for n-gram), counts only
 * positions that actually serve as a valid prefix (i.e. followed by at least 1 token).
 */
function findSequenceCitations(
  tokenizedCorpus: string[][],
  pattern: string[],
  mustHaveFollowingToken: boolean
): SentenceCitation[] {
  if (pattern.length === 0) return [];
  const citations: SentenceCitation[] = [];

  for (let sIdx = 0; sIdx < tokenizedCorpus.length; sIdx++) {
    const sent = tokenizedCorpus[sIdx];
    const maxStart = mustHaveFollowingToken
      ? sent.length - pattern.length - 1
      : sent.length - pattern.length;

    let count = 0;
    for (let i = 0; i <= maxStart; i++) {
      let matched = true;
      for (let j = 0; j < pattern.length; j++) {
        if (sent[i + j] !== pattern[j]) {
          matched = false;
          break;
        }
      }
      if (matched) count += 1;
    }

    if (count > 0) {
      citations.push({
        sentenceNumber: sIdx + 1,
        sentenceText: sent.join(' '),
        occurrences: count,
      });
    }
  }

  return citations;
}

function buildStepTip(
  n: NgramOrder,
  context: string[],
  target: string,
  isZero: boolean,
  zeroReason?: 'unseen_context' | 'unseen_ngram'
): string {
  if (isZero) {
    if (zeroReason === 'unseen_context') {
      return `Ngữ cảnh "${context.join(' ')}" hoàn toàn không có trong ngữ liệu nên mẫu số bằng 0. Trong bài thi tự luận MLE (không làm mịn), ghi rõ xác suất thành phần này bằng 0 và suy ra P(W) = 0, đồng thời vẫn nên ghi đủ các bước còn lại để lấy trọn điểm trình bày.`;
    }
    return `Cụm "${[...context, target].join(' ')}" không xuất hiện trong tập ngữ liệu nên tử số bằng 0. Khi làm bài tự luận, cần chỉ rõ C = 0 thay vì bỏ qua bước này.`;
  }

  if (n === 1) {
    return `Với Unigram, mẫu số luôn là tổng số từ N trong toàn bộ tập ngữ liệu (không tính thẻ biên <s>, </s>).`;
  }

  if (context.includes('<s>')) {
    return n === 2
      ? `Thẻ <s> xuất hiện đúng 1 lần ở đầu mỗi câu trong ngữ liệu, nên C(<s>) luôn bằng tổng số câu huấn luyện.`
      : `Với Trigram có gắn thẻ biên, mỗi câu bắt đầu bằng <s> <s> nên ngữ cảnh (<s>, <s>) xuất hiện đúng bằng số câu huấn luyện.`;
  }

  if (target === '</s>') {
    return `Đừng quên bước cuối cùng kết thúc câu với thẻ </s> — đây là lỗi sinh viên rất hay bỏ sót khi làm bài thi tự luận Bigram/Trigram.`;
  }

  return `Chú ý đúng chiều điều kiện P(từ sau | ngữ cảnh trước): tử số là số lần cụm đầy đủ xuất hiện liền nhau, mẫu số là số lần ngữ cảnh đứng trước xuất hiện.`;
}

function buildCommonPitfalls(n: NgramOrder, addBoundaryTokens: boolean): string[] {
  if (n === 1) {
    return [
      'Đếm nhầm tổng số từ N (cần cộng tổng số từ của tất cả các câu trong tập ngữ liệu, không đếm số từ phân biệt |V|).',
      'Nhầm lẫn chữ hoa và chữ thường nếu đề bài có phân biệt (ví dụ "Sam" và "sam").',
      'Quên kiểm tra xem có từ nào trong câu kiểm tra không xuất hiện trong tập huấn luyện hay không (C = 0 làm P(W) = 0).',
    ];
  }

  const pitfalls = [
    'Nhầm chiều xác suất điều kiện: viết P(A | B) nhưng lại chia cho C(A) thay vì chia cho C(B). Luôn nhớ mẫu số là tần suất của phần ĐỨNG SAU dấu gạch đứng "|".',
    'Làm tròn số quá sớm ở từng phân số rồi mới nhân, dẫn đến sai lệch kết quả cuối cùng. Nên giữ dạng phân số rút gọn khi nhân rồi mới đổi sang số thập phân ở bước kết luận.',
  ];

  if (addBoundaryTokens) {
    pitfalls.unshift(
      n === 2
        ? 'Quên gắn thẻ bắt đầu <s> và thẻ kết thúc </s> cho cả tập ngữ liệu lẫn câu kiểm tra, khiến thiếu hệ số P(w1 | <s>) và P(</s> | wm).'
        : 'Với Trigram, quên gắn 2 thẻ bắt đầu <s> <s> ở đầu mỗi câu (nên không tính được P(w1 | <s>, <s>) và P(w2 | <s>, w1)) hoặc quên thẻ </s> cuối câu.'
    );
  }

  return pitfalls;
}

/**
 * Builds both the Exam-Ready Clean Essay Writeup and the Detailed Guided Walkthrough
 * purely from a completed NgramSimulationResult (0% React).
 */
export function buildNgramEssaySolution(result: NgramSimulationResult): NgramEssaySolution | null {
  if (result.validationError || result.steps.length === 0) {
    return null;
  }

  const { n, tokenizedCorpus, queryTokens, steps, summary, corpusStats, input } = result;
  const modelName = getModelDisplayName(n);
  const generalFormulaLatex = getGeneralFormulaLatex(n);

  const preparedCorpusLines = tokenizedCorpus.map((sent, idx) => ({
    index: idx + 1,
    text: sent.join(' '),
  }));
  const preparedQueryText = queryTokens.join(' ');

  // Collect unique frequency facts needed for the essay (ordered by appearance in steps)
  const factMap = new Map<string, FrequencyFact>();

  const registerFact = (tokens: string[], count: number, mustHaveFollowingToken: boolean) => {
    const key = `${mustHaveFollowingToken ? 'ctx' : 'full'}::${tokens.join('\u0001')}`;
    if (factMap.has(key)) return;
    const latexInner = tokens.map(escapeLatexToken).join(',\\; ');
    const plainInner = tokens.join(', ');
    factMap.set(key, {
      labelLatex: `C(${latexInner})`,
      plainLabel: `C(${plainInner})`,
      count,
      citations: findSequenceCitations(tokenizedCorpus, tokens, mustHaveFollowingToken),
    });
  };

  const guidedSteps: GuidedEssayStep[] = steps.map((step) => {
    const {
      context,
      target,
      numerator,
      denominator,
      probability,
      cumulativeProbability,
      isZero,
      zeroReason,
    } = step.detail;

    const fullSeq = [...context, target];
    const numeratorCitations = findSequenceCitations(tokenizedCorpus, fullSeq, false);
    const denominatorCitations =
      n === 1 ? [] : findSequenceCitations(tokenizedCorpus, context, true);

    registerFact(fullSeq, numerator, false);
    if (n > 1) {
      registerFact(context, denominator, true);
    }

    const numeratorLabel = `C(${fullSeq.join(', ')})`;
    const denominatorLabel = n === 1 ? `N (tổng số từ ngữ liệu)` : `C(${context.join(', ')})`;

    const goal =
      n === 1
        ? `Tính xác suất xuất hiện độc lập của từ "${target}".`
        : `Tính xác suất từ "${target}" xuất hiện ngay sau ngữ cảnh "${context.join(' ')}".`;

    return {
      stepNumber: step.index + 1,
      title: step.title,
      goal,
      formulaLatex: step.formulaLatex,
      numeratorLabel,
      numeratorCount: numerator,
      numeratorCitations,
      denominatorLabel,
      denominatorCount: denominator,
      denominatorCitations,
      probabilityText: formatProbability(probability),
      cumulativeText: formatProbability(cumulativeProbability, 6),
      isZero,
      tip: buildStepTip(n, context, target, isZero, zeroReason),
    };
  });

  const frequencyFacts = Array.from(factMap.values());
  const stepFormulasLatex = steps.map((s) => s.formulaLatex);

  const probFormatted = formatProbability(summary.sentenceProbability, 6);
  const conclusionText = summary.hasZeroProbability
    ? `Vậy xác suất của câu "${input.querySentence.trim()}" theo mô hình ${modelName} (MLE) là P(W) = 0 (do có ${summary.zeroStepCount} thành phần không xuất hiện trong tập ngữ liệu huấn luyện).`
    : `Vậy xác suất của câu "${input.querySentence.trim()}" theo mô hình ${modelName} (MLE) là P(W) = ${probFormatted}.`;

  const logConclusionText =
    summary.log10Probability !== null
      ? `Biểu diễn theo logarit cơ số 10 (tránh tràn số dưới): log10 P(W) = ${summary.log10Probability.toFixed(4)}.`
      : `Do P(W) = 0 nên log10 P(W) không xác định (-∞).`;

  // Build plain-text copyable version for students
  const plainLines: string[] = [
    `BÀI TRÌNH BÀY TỰ LUẬN — MÔ HÌNH NGÔN NGỮ ${modelName.toUpperCase()} (MLE)`,
    '',
    '1. Chuẩn hóa tập ngữ liệu huấn luyện và câu cần tính:',
    ...preparedCorpusLines.map((l) => `   - Câu ${l.index}: ${l.text}`),
    ...(n === 1 ? [`   - Tổng số từ trong ngữ liệu: N = ${corpusStats.rawTokenCount}`] : []),
    `   - Câu kiểm tra W: ${preparedQueryText}`,
    '',
    '2. Công thức áp dụng:',
    n === 1
      ? '   P(w_i) = C(w_i) / N'
      : n === 2
        ? '   P(w_i | w_{i-1}) = C(w_{i-1}, w_i) / C(w_{i-1})'
        : '   P(w_i | w_{i-2}, w_{i-1}) = C(w_{i-2}, w_{i-1}, w_i) / C(w_{i-2}, w_{i-1})',
    `   P(W) = ${steps
      .map((s) =>
        n === 1
          ? `P(${s.detail.target})`
          : `P(${s.detail.target} | ${s.detail.context.join(', ')})`
      )
      .join(' × ')}`,
    '',
    '3. Thống kê tần suất và tính các xác suất thành phần:',
    ...steps.map((s) => {
      const { context, target, numerator, denominator, probability } = s.detail;
      const lhs = n === 1 ? `P(${target})` : `P(${target} | ${context.join(', ')})`;
      const frac = `${numerator}/${denominator}`;
      return `   - ${lhs} = ${frac} = ${formatProbability(probability)}`;
    }),
    '',
    '4. Thay số và kết luận:',
    `   P(W) = ${steps.map((s) => `(${s.detail.numerator}/${s.detail.denominator})`).join(' × ')} = ${probFormatted}`,
    `   ${conclusionText}`,
    `   ${logConclusionText}`,
  ];

  const roadmap = [
    {
      step: 1,
      title: 'Chuẩn hóa dữ liệu & gắn thẻ biên',
      detail:
        n === 1
          ? `Tách toàn bộ ${corpusStats.sentenceCount} câu thành từ và đếm tổng số từ N = ${corpusStats.rawTokenCount} (mô hình Unigram không cần thẻ biên <s>, </s>).`
          : input.addBoundaryTokens
            ? n === 2
              ? `Thêm 1 thẻ <s> ở đầu và </s> ở cuối mỗi câu cho cả ${corpusStats.sentenceCount} câu huấn luyện lẫn câu kiểm tra.`
              : `Thêm 2 thẻ <s> <s> ở đầu và </s> ở cuối mỗi câu để từ đầu tiên w1 và từ thứ hai w2 đều có đủ ngữ cảnh 2 từ đứng trước.`
            : 'Giữ nguyên chuỗi từ gốc theo tùy chọn không gắn thẻ biên của bạn.',
    },
    {
      step: 2,
      title: 'Phân rã P(W) theo công thức tích',
      detail: `Áp dụng quy tắc chuỗi kết hợp giả thiết Markov bậc ${n} để tách xác suất cả câu thành tích của ${steps.length} xác suất thành phần.`,
    },
    {
      step: 3,
      title: 'Đếm tần suất trên từng câu ngữ liệu',
      detail:
        n === 1
          ? 'Đếm số lần xuất hiện C(w_i) của từng từ trong câu kiểm tra rồi chia cho tổng số từ N.'
          : 'Với mỗi bước, đếm số lần xuất hiện của cụm đầy đủ (tử số) và số lần xuất hiện của ngữ cảnh đứng trước (mẫu số) trên từng câu huấn luyện.',
    },
    {
      step: 4,
      title: 'Nhân các phân số & viết kết luận',
      detail:
        'Giữ dạng phân số khi nhân để tránh sai số làm tròn, sau đó tính giá trị thập phân (và log10 P(W) nếu cần) rồi kết luận rõ ràng.',
    },
  ];

  return {
    n,
    clean: {
      modelName,
      generalFormulaLatex,
      chainRuleLatex: summary.overallFormulaLatex,
      preparedCorpusLines,
      preparedQueryText,
      frequencyFacts,
      stepFormulasLatex,
      finalSubstitutionLatex: summary.productLatex,
      conclusionText,
      logConclusionText,
      plainTextEssay: plainLines.join('\n'),
    },
    guided: {
      roadmap,
      guidedSteps,
      commonPitfalls: buildCommonPitfalls(n, input.addBoundaryTokens),
    },
  };
}
