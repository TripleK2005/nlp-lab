import { END_TOKEN, START_TOKEN, escapeLatexToken } from '../../core/tokenizer';
import type { ExecutionStep } from '../../core/types';
import { formatProbability } from '../ngram/engine';

export interface HmmBigramInput {
  taggedCorpusText: string;
  querySentence: string;
  candidatesText: string;
  includeEndTransition: boolean;
  lowercaseWords: boolean;
}

export interface TaggedToken {
  word: string;
  tag: string;
}

export interface HmmTransitionFact {
  prevTag: string;
  tag: string;
  count: number;
  prevCount: number;
  probability: number;
  citations: { sentenceNumber: number; occurrences: number }[];
}

export interface HmmEmissionFact {
  tag: string;
  word: string;
  count: number;
  tagCount: number;
  probability: number;
  citations: { sentenceNumber: number; occurrences: number }[];
}

export interface HmmCandidateStepDetail {
  wordIndex: number;
  word: string;
  prevTag: string;
  tag: string;
  isEndStep: boolean;
  transNum: number;
  transDen: number;
  transProb: number;
  emitNum: number;
  emitDen: number;
  emitProb: number;
  stepProb: number;
  cumulativeProb: number;
  isZero: boolean;
}

export interface HmmCandidateEvaluation {
  id: string;
  label: string;
  tags: string[];
  steps: ExecutionStep<HmmCandidateStepDetail>[];
  jointProbability: number;
  log10Probability: number | null;
  hasZero: boolean;
  formulaLatex: string;
  substitutionLatex: string;
  lengthMismatchError: string | null;
}

export interface HmmBigramResult {
  input: HmmBigramInput;
  parsedCorpus: TaggedToken[][];
  queryWords: string[];
  tags: string[];
  words: string[];
  tagCounts: Record<string, number>;
  transitionMatrix: {
    rows: string[];
    cols: string[];
    counts: Record<string, Record<string, number>>;
    probabilities: Record<string, Record<string, number>>;
    rowTotals: Record<string, number>;
  };
  emissionMatrix: {
    rows: string[];
    cols: string[];
    counts: Record<string, Record<string, number>>;
    probabilities: Record<string, Record<string, number>>;
    rowTotals: Record<string, number>;
  };
  candidates: HmmCandidateEvaluation[];
  winnerCandidateId: string | null;
  viterbiBest: {
    tags: string[];
    probability: number;
  } | null;
  neededTransitions: HmmTransitionFact[];
  neededEmissions: HmmEmissionFact[];
  validationError: string | null;
  essay: {
    plainTextEssay: string;
    roadmap: { step: number; title: string; detail: string }[];
    pitfalls: string[];
  };
}

const SEP = '\u0001';

function parseTaggedCorpus(raw: string, lowercaseWords: boolean): TaggedToken[][] {
  const sentences: TaggedToken[][] = [];
  for (const rawLine of raw.split(/\r?\n/)) {
    // Strip optional numbered prefix like "1. " and explicit <s>, </s>
    const cleaned = rawLine
      .replace(/^\s*\d+\.\s*/, '')
      .replace(/<\/?s>/gi, ' ')
      .trim();
    if (!cleaned) continue;

    const tokens: TaggedToken[] = [];
    for (const part of cleaned.split(/\s+/)) {
      const slashIdx = part.lastIndexOf('/');
      if (slashIdx <= 0 || slashIdx === part.length - 1) continue;
      const rawWord = part.slice(0, slashIdx).trim();
      const tag = part.slice(slashIdx + 1).trim();
      if (!rawWord || !tag) continue;
      tokens.push({
        word: lowercaseWords ? rawWord.toLowerCase() : rawWord,
        tag,
      });
    }
    if (tokens.length > 0) {
      sentences.push(tokens);
    }
  }
  return sentences;
}

function parseQueryWords(sentence: string, lowercaseWords: boolean): string[] {
  const cleaned = sentence
    .replace(/<\/?s>/gi, ' ')
    .replace(/[^\p{L}\p{N}\s'’_-]+/gu, ' ')
    .trim();
  if (!cleaned) return [];
  return cleaned
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => (lowercaseWords ? w.toLowerCase() : w));
}

function parseCandidateLines(candidatesText: string): string[][] {
  return candidatesText
    .split(/\r?\n/)
    .map((line) =>
      line
        .replace(/^T\d+\s*[:=]\s*/i, '')
        .replace(/[(),]/g, ' ')
        .trim()
        .split(/\s+/)
        .filter(Boolean)
    )
    .filter((tags) => tags.length > 0);
}

function sortTags(tags: string[]): string[] {
  return [...tags].sort((a, b) => {
    if (a === START_TOKEN) return -1;
    if (b === START_TOKEN) return 1;
    if (a === END_TOKEN) return 1;
    if (b === END_TOKEN) return -1;
    return a.localeCompare(b, 'vi');
  });
}

function formatProbLatex(val: number, precision = 5): string {
  if (val === 0) return '0';
  if (val === 1) return '1';
  if (val < 0.0001) {
    const [m, exp] = val.toExponential(3).split('e');
    return `${m} \\times 10^{${Number(exp)}}`;
  }
  return val.toFixed(precision).replace(/\.?0+$/, '');
}

/**
 * Pure TypeScript Bigram HMM POS Tagging Engine (Slide Bài 4 & Đề kiểm tra POS-02).
 */
export function runHmmBigram(input: HmmBigramInput): HmmBigramResult {
  const parsedCorpus = parseTaggedCorpus(input.taggedCorpusText, input.lowercaseWords);
  const queryWords = parseQueryWords(input.querySentence, input.lowercaseWords);
  const rawCandidateTags = parseCandidateLines(input.candidatesText);

  const tagSet = new Set<string>();
  const wordSet = new Set<string>();
  const tagCountsMap = new Map<string, number>();
  const transCountsMap = new Map<string, number>();
  const transRowTotalsMap = new Map<string, number>();
  const emitCountsMap = new Map<string, number>();

  // Track per-sentence citations for transitions & emissions
  const transCitationsMap = new Map<string, Map<number, number>>();
  const emitCitationsMap = new Map<string, Map<number, number>>();

  const bumpCitation = (
    store: Map<string, Map<number, number>>,
    key: string,
    sentNum: number
  ) => {
    let inner = store.get(key);
    if (!inner) {
      inner = new Map<number, number>();
      store.set(key, inner);
    }
    inner.set(sentNum, (inner.get(sentNum) ?? 0) + 1);
  };

  for (let sIdx = 0; sIdx < parsedCorpus.length; sIdx++) {
    const sent = parsedCorpus[sIdx];
    const sentNum = sIdx + 1;
    const tagSeq = [START_TOKEN, ...sent.map((t) => t.tag), END_TOKEN];

    for (let i = 1; i < tagSeq.length; i++) {
      const prev = tagSeq[i - 1];
      const curr = tagSeq[i];
      const tKey = `${prev}${SEP}${curr}`;
      transCountsMap.set(tKey, (transCountsMap.get(tKey) ?? 0) + 1);
      transRowTotalsMap.set(prev, (transRowTotalsMap.get(prev) ?? 0) + 1);
      bumpCitation(transCitationsMap, tKey, sentNum);
    }

    for (const tok of sent) {
      tagSet.add(tok.tag);
      wordSet.add(tok.word);
      tagCountsMap.set(tok.tag, (tagCountsMap.get(tok.tag) ?? 0) + 1);
      const eKey = `${tok.tag}${SEP}${tok.word}`;
      emitCountsMap.set(eKey, (emitCountsMap.get(eKey) ?? 0) + 1);
      bumpCitation(emitCitationsMap, eKey, sentNum);
    }
  }

  const tags = sortTags(Array.from(tagSet));
  const words = Array.from(wordSet).sort((a, b) => a.localeCompare(b, 'vi'));
  const tagCounts: Record<string, number> = {
    [START_TOKEN]: parsedCorpus.length,
  };
  for (const t of tags) {
    tagCounts[t] = tagCountsMap.get(t) ?? 0;
  }

  // Build Transition Matrix
  const transRows = [START_TOKEN, ...tags];
  const transCols = [...tags, END_TOKEN];
  const transCountsObj: Record<string, Record<string, number>> = {};
  const transProbsObj: Record<string, Record<string, number>> = {};
  const transRowTotalsObj: Record<string, number> = {};

  for (const r of transRows) {
    const total = transRowTotalsMap.get(r) ?? 0;
    transRowTotalsObj[r] = total;
    transCountsObj[r] = {};
    transProbsObj[r] = {};
    for (const c of transCols) {
      const cnt = transCountsMap.get(`${r}${SEP}${c}`) ?? 0;
      transCountsObj[r][c] = cnt;
      transProbsObj[r][c] = total > 0 ? cnt / total : 0;
    }
  }

  // Build Emission Matrix
  const emitCountsObj: Record<string, Record<string, number>> = {};
  const emitProbsObj: Record<string, Record<string, number>> = {};
  const emitRowTotalsObj: Record<string, number> = {};

  for (const t of tags) {
    const total = tagCountsMap.get(t) ?? 0;
    emitRowTotalsObj[t] = total;
    emitCountsObj[t] = {};
    emitProbsObj[t] = {};
    for (const w of words) {
      const cnt = emitCountsMap.get(`${t}${SEP}${w}`) ?? 0;
      emitCountsObj[t][w] = cnt;
      emitProbsObj[t][w] = total > 0 ? cnt / total : 0;
    }
  }

  let validationError: string | null = null;
  if (parsedCorpus.length === 0) {
    validationError =
      'Tập ngữ liệu gán nhãn đang trống hoặc sai định dạng. Hãy nhập dạng từ/NHÃN (ví dụ: Lan/Np cân/V đường/N).';
  } else if (queryWords.length === 0) {
    validationError = 'Câu kiểm tra đang trống. Hãy nhập câu cần gán nhãn từ loại.';
  }

  // Run Viterbi Bigram HMM to find global optimum across known tags
  let viterbiBest: { tags: string[]; probability: number } | null = null;
  if (!validationError && tags.length > 0) {
    const m = queryWords.length;
    const dp: Record<string, number>[] = Array.from({ length: m }, () => ({}));
    const back: Record<string, string>[] = Array.from({ length: m }, () => ({}));

    for (const t of tags) {
      const pTrans = transProbsObj[START_TOKEN]?.[t] ?? 0;
      const pEmit = emitProbsObj[t]?.[queryWords[0]] ?? 0;
      dp[0][t] = pTrans * pEmit;
      back[0][t] = START_TOKEN;
    }

    for (let i = 1; i < m; i++) {
      for (const currTag of tags) {
        const pEmit = emitProbsObj[currTag]?.[queryWords[i]] ?? 0;
        let bestScore = -1;
        let bestPrev = tags[0];
        for (const prevTag of tags) {
          const pTrans = transProbsObj[prevTag]?.[currTag] ?? 0;
          const score = dp[i - 1][prevTag] * pTrans * pEmit;
          if (score > bestScore) {
            bestScore = score;
            bestPrev = prevTag;
          }
        }
        dp[i][currTag] = Math.max(0, bestScore);
        back[i][currTag] = bestPrev;
      }
    }

    let bestFinalScore = -1;
    let bestLastTag = tags[0];
    for (const t of tags) {
      const endMul = input.includeEndTransition ? (transProbsObj[t]?.[END_TOKEN] ?? 0) : 1;
      const score = dp[m - 1][t] * endMul;
      if (score > bestFinalScore) {
        bestFinalScore = score;
        bestLastTag = t;
      }
    }

    const bestSeq = new Array<string>(m);
    let curr = bestLastTag;
    for (let i = m - 1; i >= 0; i--) {
      bestSeq[i] = curr;
      curr = back[i][curr];
    }

    viterbiBest = {
      tags: bestSeq,
      probability: Math.max(0, bestFinalScore),
    };
  }

  // If user didn't provide candidate sequences, fall back to Viterbi best so simulation still runs cleanly
  const candidateTagLists =
    rawCandidateTags.length > 0
      ? rawCandidateTags
      : viterbiBest
        ? [viterbiBest.tags]
        : [];

  const neededTransMap = new Map<string, HmmTransitionFact>();
  const neededEmitMap = new Map<string, HmmEmissionFact>();

  const registerTransition = (prevTag: string, tag: string) => {
    const key = `${prevTag}${SEP}${tag}`;
    if (neededTransMap.has(key)) return;
    const count = transCountsMap.get(key) ?? 0;
    const prevCount = transRowTotalsMap.get(prevTag) ?? 0;
    const citeMap = transCitationsMap.get(key);
    const citations = citeMap
      ? Array.from(citeMap.entries())
          .map(([sentenceNumber, occurrences]) => ({ sentenceNumber, occurrences }))
          .sort((a, b) => a.sentenceNumber - b.sentenceNumber)
      : [];
    neededTransMap.set(key, {
      prevTag,
      tag,
      count,
      prevCount,
      probability: prevCount > 0 ? count / prevCount : 0,
      citations,
    });
  };

  const registerEmission = (tag: string, word: string) => {
    const key = `${tag}${SEP}${word}`;
    if (neededEmitMap.has(key)) return;
    const count = emitCountsMap.get(key) ?? 0;
    const tagCount = tagCountsMap.get(tag) ?? 0;
    const citeMap = emitCitationsMap.get(key);
    const citations = citeMap
      ? Array.from(citeMap.entries())
          .map(([sentenceNumber, occurrences]) => ({ sentenceNumber, occurrences }))
          .sort((a, b) => a.sentenceNumber - b.sentenceNumber)
      : [];
    neededEmitMap.set(key, {
      tag,
      word,
      count,
      tagCount,
      probability: tagCount > 0 ? count / tagCount : 0,
      citations,
    });
  };

  // Evaluate each candidate sequence
  const candidates: HmmCandidateEvaluation[] = [];

  if (!validationError) {
    candidateTagLists.forEach((candTags, idx) => {
      const id = `T${idx + 1}`;
      const label = `${id} = (${candTags.join(', ')})`;

      if (candTags.length !== queryWords.length) {
        candidates.push({
          id,
          label,
          tags: candTags,
          steps: [],
          jointProbability: 0,
          log10Probability: null,
          hasZero: true,
          formulaLatex: '',
          substitutionLatex: '',
          lengthMismatchError: `Phương án ${id} có ${candTags.length} nhãn nhưng câu kiểm tra có ${queryWords.length} từ.`,
        });
        return;
      }

      const steps: ExecutionStep<HmmCandidateStepDetail>[] = [];
      let cumulative = 1;
      let hasZero = false;
      const factorLatexTerms: string[] = [];
      const subLatexTerms: string[] = [];

      for (let i = 0; i < queryWords.length; i++) {
        const word = queryWords[i];
        const prevTag = i === 0 ? START_TOKEN : candTags[i - 1];
        const tag = candTags[i];

        registerTransition(prevTag, tag);
        registerEmission(tag, word);

        const transNum = transCountsMap.get(`${prevTag}${SEP}${tag}`) ?? 0;
        const transDen = transRowTotalsMap.get(prevTag) ?? 0;
        const transProb = transDen > 0 ? transNum / transDen : 0;

        const emitNum = emitCountsMap.get(`${tag}${SEP}${word}`) ?? 0;
        const emitDen = tagCountsMap.get(tag) ?? 0;
        const emitProb = emitDen > 0 ? emitNum / emitDen : 0;

        const stepProb = transProb * emitProb;
        cumulative *= stepProb;
        const isZero = stepProb === 0;
        if (isZero) hasZero = true;

        const prevTex = escapeLatexToken(prevTag);
        const tagTex = escapeLatexToken(tag);
        const wordTex = escapeLatexToken(word);

        factorLatexTerms.push(`P(${tagTex} \\mid ${prevTex}) \\cdot P(${wordTex} \\mid ${tagTex})`);
        subLatexTerms.push(`\\frac{${transNum}}{${transDen}} \\cdot \\frac{${emitNum}}{${emitDen}}`);

        steps.push({
          index: i,
          title: `Từ ${i + 1}: "${word}" → ${tag}`,
          formulaLatex: `P(${tagTex} \\mid ${prevTex}) \\cdot P(${wordTex} \\mid ${tagTex}) = \\frac{${transNum}}{${transDen}} \\times \\frac{${emitNum}}{${emitDen}} = ${formatProbLatex(stepProb)}`,
          explanation: isZero
            ? `Tại từ "${word}" (nhãn ${tag}), ${transNum === 0 ? `không có chuyển tiếp (${prevTag} → ${tag})` : ''}${transNum === 0 && emitNum === 0 ? ' và ' : ''}${emitNum === 0 ? `không có phát xạ (${word}/${tag})` : ''} trong tập ngữ liệu nên xác suất bước bằng 0.`
            : `Xác suất chuyển tiếp P(${tag} | ${prevTag}) = ${transNum}/${transDen} nhân với xác suất phát xạ P(${word} | ${tag}) = ${emitNum}/${emitDen}.`,
          status: isZero ? 'zero' : 'normal',
          detail: {
            wordIndex: i,
            word,
            prevTag,
            tag,
            isEndStep: false,
            transNum,
            transDen,
            transProb,
            emitNum,
            emitDen,
            emitProb,
            stepProb,
            cumulativeProb: cumulative,
            isZero,
          },
        });
      }

      if (input.includeEndTransition) {
        const lastTag = candTags[candTags.length - 1];
        registerTransition(lastTag, END_TOKEN);

        const transNum = transCountsMap.get(`${lastTag}${SEP}${END_TOKEN}`) ?? 0;
        const transDen = transRowTotalsMap.get(lastTag) ?? 0;
        const transProb = transDen > 0 ? transNum / transDen : 0;
        cumulative *= transProb;
        const isZero = transProb === 0;
        if (isZero) hasZero = true;

        const lastTex = escapeLatexToken(lastTag);
        const endTex = escapeLatexToken(END_TOKEN);
        factorLatexTerms.push(`P(${endTex} \\mid ${lastTex})`);
        subLatexTerms.push(`\\frac{${transNum}}{${transDen}}`);

        steps.push({
          index: steps.length,
          title: `Kết thúc câu: ${lastTag} → </s>`,
          formulaLatex: `P(${endTex} \\mid ${lastTex}) = \\frac{${transNum}}{${transDen}} = ${formatProbLatex(transProb)}`,
          explanation: `Xác suất kết thúc câu sau nhãn cuối ${lastTag} là ${transNum}/${transDen}.`,
          status: isZero ? 'zero' : 'normal',
          detail: {
            wordIndex: queryWords.length,
            word: END_TOKEN,
            prevTag: lastTag,
            tag: END_TOKEN,
            isEndStep: true,
            transNum,
            transDen,
            transProb,
            emitNum: 1,
            emitDen: 1,
            emitProb: 1,
            stepProb: transProb,
            cumulativeProb: cumulative,
            isZero,
          },
        });
      }

      candidates.push({
        id,
        label,
        tags: candTags,
        steps,
        jointProbability: cumulative,
        log10Probability: cumulative > 0 ? Math.log10(cumulative) : null,
        hasZero,
        formulaLatex: `P(${id}, W) = ${factorLatexTerms.join(' \\times ')}`,
        substitutionLatex: `P(${id}, W) = ${subLatexTerms.join(' \\times ')} = ${formatProbLatex(cumulative, 6)}`,
        lengthMismatchError: null,
      });
    });
  }

  // Determine winning candidate
  const validCandidates = candidates.filter((c) => !c.lengthMismatchError);
  let winnerCandidateId: string | null = null;
  if (validCandidates.length > 0) {
    const sorted = [...validCandidates].sort((a, b) => b.jointProbability - a.jointProbability);
    if (sorted[0].jointProbability > 0) {
      winnerCandidateId = sorted[0].id;
    }
  }

  const neededTransitions = Array.from(neededTransMap.values());
  const neededEmissions = Array.from(neededEmitMap.values());

  const winner = candidates.find((c) => c.id === winnerCandidateId) ?? null;

  const plainLines = [
    'BÀI TRÌNH BÀY TỰ LUẬN — GÁN NHÃN TỪ LOẠI MÔ HÌNH BIGRAM HMM',
    '',
    '1. Tính các xác suất Chuyển tiếp P(t_i | t_{i-1}) và Xác suất Phát xạ P(w_i | t_i):',
    '   a) Xác suất chuyển tiếp:',
    ...neededTransitions.map(
      (f) =>
        `      - P(${f.tag} | ${f.prevTag}) = C(${f.prevTag}, ${f.tag}) / C(${f.prevTag}) = ${f.count}/${f.prevCount} = ${formatProbability(f.probability)}`
    ),
    '   b) Xác suất phát xạ (tiền nghiệm):',
    ...neededEmissions.map(
      (f) =>
        `      - P(${f.word} | ${f.tag}) = C(${f.word}, ${f.tag}) / C(${f.tag}) = ${f.count}/${f.tagCount} = ${formatProbability(f.probability)}`
    ),
    '',
    `2. Áp dụng công thức Bigram HMM cho câu W = "${queryWords.join(' ')}":`,
    '   P(T, W) = Π P(t_i | t_{i-1}) × P(w_i | t_i)',
    ...validCandidates.map(
      (c) =>
        `   - Phương án ${c.label}: P(${c.id}, W) = ${formatProbability(c.jointProbability, 6)}`
    ),
    '',
    '3. So sánh và kết luận:',
    winner
      ? `   Vì phương án ${winner.label} đạt xác suất đồng thời lớn nhất P(${winner.id}, W) = ${formatProbability(winner.jointProbability, 6)}, nên chuỗi nhãn tối ưu cho câu "${queryWords.join(' ')}" là: ${queryWords.map((w, i) => `${w}/${winner.tags[i]}`).join(' ')}.`
      : '   Tất cả phương án đều có xác suất bằng 0 trong mô hình MLE (cần mở rộng ngữ liệu hoặc áp dụng làm mịn).',
  ];

  return {
    input,
    parsedCorpus,
    queryWords,
    tags,
    words,
    tagCounts,
    transitionMatrix: {
      rows: transRows,
      cols: transCols,
      counts: transCountsObj,
      probabilities: transProbsObj,
      rowTotals: transRowTotalsObj,
    },
    emissionMatrix: {
      rows: tags,
      cols: words,
      counts: emitCountsObj,
      probabilities: emitProbsObj,
      rowTotals: emitRowTotalsObj,
    },
    candidates,
    winnerCandidateId,
    viterbiBest,
    neededTransitions,
    neededEmissions,
    validationError,
    essay: {
      plainTextEssay: plainLines.join('\n'),
      roadmap: [
        {
          step: 1,
          title: 'Đếm tần suất nhãn C(t) từ tập ngữ liệu',
          detail:
            'Đếm số câu (chính là C(<s>)) và tổng số lần xuất hiện của từng thẻ từ loại Np, V, N, Adj... trong toàn bộ ngữ liệu huấn luyện.',
        },
        {
          step: 2,
          title: 'Tính xác suất Chuyển tiếp & Phát xạ cần dùng',
          detail:
            'Chỉ cần tính các P(t_i | t_{i-1}) = C(t_{i-1}, t_i)/C(t_{i-1}) và P(w_i | t_i) = C(w_i, t_i)/C(t_i) xuất hiện trong các phương án đề bài yêu cầu.',
        },
        {
          step: 3,
          title: 'Nhân chuỗi P(T, W) cho từng phương án',
          detail:
            'Với mỗi phương án T_k, nhân lần lượt cặp [P(t_i | t_{i-1}) × P(w_i | t_i)] từ đầu câu đến cuối câu.',
        },
        {
          step: 4,
          title: 'So sánh & Kết luận nhãn tối ưu',
          detail:
            'Chọn phương án có giá trị P(T_k, W) lớn nhất theo tiêu chuẩn argmax để kết luận nhãn từ loại cho từ nhập nhằng.',
        },
      ],
      pitfalls: [
        'Nhầm P(w_i | t_i) thành P(t_i | w_i): luôn nhớ trong HMM, mẫu số của xác suất phát xạ là tổng số lần xuất hiện của NHÃN C(t_i), không phải số lần xuất hiện của từ!',
        'Quên tính xác suất chuyển tiếp khởi đầu P(t_1 | <s>) ở đầu câu (chia cho tổng số câu huấn luyện).',
        'Khi gặp 1 nhân tử bằng 0 (ví dụ P(N | Np) = 0), vẫn nên trình bày rõ từng xác suất để giám khảo thấy bạn đã kiểm tra đầy đủ trước khi kết luận P(T_k, W) = 0.',
      ],
    },
  };
}
