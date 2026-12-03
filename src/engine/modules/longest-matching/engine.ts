import type { ExecutionStep } from '../../core/types';

export type ScanDirection = 'ltr' | 'rtl';

export interface LongestMatchingInput {
  sentence: string;
  dictionaryText: string;
  direction: ScanDirection;
  lowercase: boolean;
}

/**
 * Uses half-open boundary indexing [s, e) with 0 <= s < e <= n
 * matching the standard exam trace format (0 w0 1 w1 ... n).
 */
export interface CandidateTrial {
  s: number;
  e: number;
  wordRangeLabel: string; // e.g. "w0..w6" or "w0"
  phrase: string;
  found: boolean;
  isFallback: boolean;
  wordsSnapshot: string[];
}

export interface LongestMatchingStepDetail {
  /** Boundary start index s (0..n-1) */
  s: number;
  /** Boundary end index e (1..n), half-open [s, e) */
  e: number;
  /** Inclusive syllable indices for visual strip highlighting */
  startSyllableIdx: number;
  endSyllableIdx: number;
  matchedPhrase: string;
  underscoredWord: string;
  bracketWord: string;
  syllableCount: number;
  inDictionary: boolean;
  trials: CandidateTrial[];
  wordsSoFar: string[];
  transitionNote: string;
  isFinalStep: boolean;
}

export interface WordGraphEdge {
  from: number; // v_from (0..n-1)
  to: number;   // v_to (1..n)
  label: string;
  span: number; // to - from
  inDictionary: boolean;
  onLmPath: boolean;
}

export interface SegmentationPath {
  index: number;
  vertices: number[]; // e.g. [0, 3, 5, 7]
  words: string[];    // e.g. ['sinh viên học', 'xử lý', 'dữ liệu']
  vertexChainText: string;
  bracketText: string;
  wordCount: number;
  isLmPath: boolean;
  isShortestPath: boolean;
}

export interface LongestMatchingResult {
  input: LongestMatchingInput;
  syllables: string[];
  dictionaryEntries: string[];
  steps: ExecutionStep<LongestMatchingStepDetail>[];
  segmentedWords: string[];
  bracketSentence: string;
  underscoredSentence: string;
  totalTrials: number;
  matchedFromDictCount: number;
  fallbackSingleCount: number;
  graph: {
    vertexCount: number; // n + 1 (v0 .. vn)
    edges: WordGraphEdge[];
    edgesSetLatex: string;
    edgesSetPlain: string;
    lmVertices: number[];
    totalPathCount: number;
    enumeratedPaths: SegmentationPath[];
    pathsTruncated: boolean;
    minWordCount: number;
  };
  validationError: string | null;
  essay: {
    plainTextEssay: string;
    roadmap: { step: number; title: string; detail: string }[];
    pitfalls: string[];
  };
}

function normalizeText(text: string, lowercase: boolean): string {
  const cleaned = text
    .replace(/[^\p{L}\p{N}\s_-]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return lowercase ? cleaned.toLowerCase() : cleaned;
}

export function parseSyllables(sentence: string, lowercase: boolean): string[] {
  const norm = normalizeText(sentence.replace(/_/g, ' '), lowercase);
  if (!norm) return [];
  return norm.split(' ').filter(Boolean);
}

export function parseDictionary(dictionaryText: string, lowercase: boolean): string[] {
  const rawEntries = dictionaryText.split(/[\r\n,;]+/);
  const unique = new Set<string>();

  for (const raw of rawEntries) {
    const norm = normalizeText(raw.replace(/_/g, ' '), lowercase);
    if (norm) {
      unique.add(norm);
    }
  }

  return Array.from(unique).sort(
    (a, b) => b.split(' ').length - a.split(' ').length || a.localeCompare(b, 'vi')
  );
}

function formatRange(s: number, e: number): string {
  const lastIdx = e - 1;
  return s === lastIdx ? `w${s}` : `w${s}..w${lastIdx}`;
}

function buildWordGraphAndPaths(
  syllables: string[],
  dictSet: Set<string>,
  lmVertices: number[]
) {
  const n = syllables.length;
  const vertexCount = n + 1;
  const edges: WordGraphEdge[] = [];

  // Mark edges belonging to the Longest Matching path
  const lmEdgeKeys = new Set<string>();
  for (let i = 0; i < lmVertices.length - 1; i++) {
    lmEdgeKeys.add(`${lmVertices[i]}-${lmVertices[i + 1]}`);
  }

  for (let i = 0; i < n; i++) {
    // Always ensure single-syllable edge (v_i, v_{i+1}) exists so the graph is connected
    for (let j = i + 1; j <= n; j++) {
      const phrase = syllables.slice(i, j).join(' ');
      const inDict = dictSet.has(phrase);
      if (inDict || j === i + 1) {
        edges.push({
          from: i,
          to: j,
          label: phrase,
          span: j - i,
          inDictionary: inDict,
          onLmPath: lmEdgeKeys.has(`${i}-${j}`),
        });
      }
    }
  }

  // Adjacency list sorted by `to` ascending (matches notebook listing order)
  const adj: WordGraphEdge[][] = Array.from({ length: vertexCount }, () => []);
  for (const edge of edges) {
    adj[edge.from].push(edge);
  }
  for (const list of adj) {
    list.sort((a, b) => a.to - b.to);
  }

  // Exact total path count via DP (safe even for long sentences)
  const pathCountDp = new Array<number>(vertexCount).fill(0);
  const minWordsDp = new Array<number>(vertexCount).fill(Infinity);
  pathCountDp[n] = 1;
  minWordsDp[n] = 0;

  for (let u = n - 1; u >= 0; u--) {
    for (const edge of adj[u]) {
      pathCountDp[u] += pathCountDp[edge.to];
      if (minWordsDp[edge.to] + 1 < minWordsDp[u]) {
        minWordsDp[u] = minWordsDp[edge.to] + 1;
      }
    }
  }

  const totalPathCount = pathCountDp[0];
  const minWordCount = Number.isFinite(minWordsDp[0]) ? minWordsDp[0] : n;

  // Enumerate up to MAX_PATHS paths from v0 to vn via DFS
  const MAX_PATHS = 60;
  const enumeratedPaths: SegmentationPath[] = [];
  const lmPathKey = lmVertices.join(',');

  function dfs(u: number, verts: number[], words: string[]) {
    if (enumeratedPaths.length >= MAX_PATHS) return;
    if (u === n) {
      const verticesCopy = [...verts];
      const wordsCopy = [...words];
      enumeratedPaths.push({
        index: enumeratedPaths.length + 1,
        vertices: verticesCopy,
        words: wordsCopy,
        vertexChainText: verticesCopy.map((v) => `v${v}`).join(' → '),
        bracketText: wordsCopy.map((w) => `[${w}]`).join(', '),
        wordCount: wordsCopy.length,
        isLmPath: verticesCopy.join(',') === lmPathKey,
        isShortestPath: wordsCopy.length === minWordCount,
      });
      return;
    }

    for (const edge of adj[u]) {
      verts.push(edge.to);
      words.push(edge.label);
      dfs(edge.to, verts, words);
      words.pop();
      verts.pop();
    }
  }

  if (n > 0) {
    dfs(0, [0], []);
  }

  const edgesSetPlain = `E = { ${edges.map((e) => `(v${e.from}, v${e.to})`).join(', ')} }`;
  const edgesSetLatex = `E = \\{\\, ${edges.map((e) => `(v_{${e.from}}, v_{${e.to}})`).join(',\\; ')} \\,\\}`;

  return {
    vertexCount,
    edges,
    edgesSetLatex,
    edgesSetPlain,
    lmVertices,
    totalPathCount,
    enumeratedPaths,
    pathsTruncated: totalPathCount > MAX_PATHS,
    minWordCount,
  };
}

/**
 * Pure TypeScript Longest Matching + Word Graph (V, E) + All-Paths Enumerator
 * standardized to the course exam format (half-open boundaries 0..n).
 */
export function runLongestMatching(input: LongestMatchingInput): LongestMatchingResult {
  const syllables = parseSyllables(input.sentence, input.lowercase);
  const dictionaryEntries = parseDictionary(input.dictionaryText, input.lowercase);
  const dictSet = new Set(dictionaryEntries);

  let validationError: string | null = null;
  if (syllables.length === 0) {
    validationError = 'Câu đầu vào đang trống. Hãy nhập một câu tiếng Việt để tiến hành tách từ.';
  } else if (dictionaryEntries.length === 0) {
    validationError = 'Từ điển đang trống. Hãy nhập ít nhất một mục từ vào từ điển.';
  }

  const steps: ExecutionStep<LongestMatchingStepDetail>[] = [];
  const collectedPhrases: string[] = [];
  const lmVertices: number[] = [];
  let totalTrials = 0;
  let matchedFromDictCount = 0;
  let fallbackSingleCount = 0;

  if (!validationError) {
    const n = syllables.length;

    if (input.direction === 'ltr') {
      lmVertices.push(0);
      let s = 0;

      while (s < n) {
        const trials: CandidateTrial[] = [];
        let matchedE = s + 1;
        let foundInDict = false;

        for (let e = n; e > s; e--) {
          const phrase = syllables.slice(s, e).join(' ');
          const inDict = dictSet.has(phrase);
          totalTrials += 1;

          if (inDict) {
            const nextWords = [...collectedPhrases, phrase];
            trials.push({
              s,
              e,
              wordRangeLabel: formatRange(s, e),
              phrase,
              found: true,
              isFallback: false,
              wordsSnapshot: nextWords,
            });
            matchedE = e;
            foundInDict = true;
            break;
          }

          if (e === s + 1) {
            const nextWords = [...collectedPhrases, phrase];
            trials.push({
              s,
              e,
              wordRangeLabel: formatRange(s, e),
              phrase,
              found: false,
              isFallback: true,
              wordsSnapshot: nextWords,
            });
            matchedE = s + 1;
            foundInDict = false;
          } else {
            trials.push({
              s,
              e,
              wordRangeLabel: formatRange(s, e),
              phrase,
              found: false,
              isFallback: false,
              wordsSnapshot: [...collectedPhrases],
            });
          }
        }

        const matchedSlice = syllables.slice(s, matchedE);
        const matchedPhrase = matchedSlice.join(' ');
        const underscoredWord = matchedSlice.join('_');
        const bracketWord = `[${matchedPhrase}]`;

        if (foundInDict) matchedFromDictCount += 1;
        else fallbackSingleCount += 1;

        collectedPhrases.push(matchedPhrase);
        lmVertices.push(matchedE);

        const isFinalStep = matchedE >= n;
        const transitionNote = isFinalStep
          ? `s = e = ${matchedE}; e = ${matchedE} = n (${n}) → Dừng.`
          : `s = e = ${matchedE}; e = ${matchedE} < n (${n}) → e = ${n}.`;

        const stepIdx = steps.length;
        steps.push({
          index: stepIdx,
          title: `Bước ${stepIdx + 1}: [${s}..${matchedE}] → "${matchedPhrase}"`,
          formulaLatex: `s = ${s},\\; e = ${matchedE} \\implies \\text{words} \\leftarrow \\text{words} + [\\text{'${matchedPhrase}'}]`,
          explanation: foundInDict
            ? `Từ mốc s = ${s}, giảm e từ ${n} xuống ${matchedE} gặp chuỗi "${matchedPhrase}" (${formatRange(s, matchedE)}) có trong từ điển. ${transitionNote}`
            : `Từ mốc s = ${s}, giảm đến e = ${matchedE} chỉ còn 1 âm tiết "${matchedPhrase}" không có trong từ điển nên giữ làm từ đơn. ${transitionNote}`,
          status: foundInDict ? 'normal' : 'warning',
          detail: {
            s,
            e: matchedE,
            startSyllableIdx: s,
            endSyllableIdx: matchedE - 1,
            matchedPhrase,
            underscoredWord,
            bracketWord,
            syllableCount: matchedSlice.length,
            inDictionary: foundInDict,
            trials,
            wordsSoFar: [...collectedPhrases],
            transitionNote,
            isFinalStep,
          },
        });

        s = matchedE;
      }
    } else {
      // Right-to-Left (RTL) using half-open boundaries [s, e)
      const rtlVerticesReversed: number[] = [n];
      const rtlPhrases: string[] = [];
      let e = n;

      while (e > 0) {
        const trials: CandidateTrial[] = [];
        let matchedS = e - 1;
        let foundInDict = false;

        for (let s = 0; s < e; s++) {
          const phrase = syllables.slice(s, e).join(' ');
          const inDict = dictSet.has(phrase);
          totalTrials += 1;

          if (inDict) {
            const nextWords = [phrase, ...rtlPhrases];
            trials.push({
              s,
              e,
              wordRangeLabel: formatRange(s, e),
              phrase,
              found: true,
              isFallback: false,
              wordsSnapshot: nextWords,
            });
            matchedS = s;
            foundInDict = true;
            break;
          }

          if (s === e - 1) {
            const nextWords = [phrase, ...rtlPhrases];
            trials.push({
              s,
              e,
              wordRangeLabel: formatRange(s, e),
              phrase,
              found: false,
              isFallback: true,
              wordsSnapshot: nextWords,
            });
            matchedS = e - 1;
            foundInDict = false;
          } else {
            trials.push({
              s,
              e,
              wordRangeLabel: formatRange(s, e),
              phrase,
              found: false,
              isFallback: false,
              wordsSnapshot: [...rtlPhrases],
            });
          }
        }

        const matchedSlice = syllables.slice(matchedS, e);
        const matchedPhrase = matchedSlice.join(' ');
        const underscoredWord = matchedSlice.join('_');
        const bracketWord = `[${matchedPhrase}]`;

        if (foundInDict) matchedFromDictCount += 1;
        else fallbackSingleCount += 1;

        rtlPhrases.unshift(matchedPhrase);
        rtlVerticesReversed.push(matchedS);

        const isFinalStep = matchedS <= 0;
        const transitionNote = isFinalStep
          ? `e = s = 0 → Dừng.`
          : `e = s = ${matchedS}; e = ${matchedS} > 0 → s = 0.`;

        const stepIdx = steps.length;
        steps.push({
          index: stepIdx,
          title: `Bước ${stepIdx + 1}: [${matchedS}..${e}] → "${matchedPhrase}"`,
          formulaLatex: `s = ${matchedS},\\; e = ${e} \\implies \\text{words} \\leftarrow [\\text{'${matchedPhrase}'}] + \\text{words}`,
          explanation: foundInDict
            ? `Quét ngược kết thúc tại mốc e = ${e}, tăng s từ 0 lên ${matchedS} gặp "${matchedPhrase}" (${formatRange(matchedS, e)}) có trong từ điển. ${transitionNote}`
            : `Quét ngược tại mốc e = ${e} không gặp cụm đa âm tiết trong từ điển nên giữ âm tiết đơn "${matchedPhrase}". ${transitionNote}`,
          status: foundInDict ? 'normal' : 'warning',
          detail: {
            s: matchedS,
            e,
            startSyllableIdx: matchedS,
            endSyllableIdx: e - 1,
            matchedPhrase,
            underscoredWord,
            bracketWord,
            syllableCount: matchedSlice.length,
            inDictionary: foundInDict,
            trials,
            wordsSoFar: [...rtlPhrases],
            transitionNote,
            isFinalStep,
          },
        });

        e = matchedS;
      }

      collectedPhrases.push(...rtlPhrases);
      lmVertices.push(...rtlVerticesReversed.reverse());
    }
  }

  const graph = buildWordGraphAndPaths(syllables, dictSet, lmVertices);
  const segmentedWords = collectedPhrases.map((p) => p.replace(/\s+/g, '_'));
  const bracketSentence = collectedPhrases.map((p) => `[${p}]`).join(', ');
  const underscoredSentence = segmentedWords.join(' ');

  const boundaryRibbon = syllables
    .map((syl, idx) => `${idx} ${syl} (w${idx})`)
    .join(' ')
    .concat(syllables.length > 0 ? ` ${syllables.length}` : '');

  const vertexRibbon = syllables
    .map((syl, idx) => `v${idx} ${syl}`)
    .join(' ')
    .concat(syllables.length > 0 ? ` v${syllables.length}` : '');

  const plainLines: string[] = [
    'BÀI TRÌNH BÀY TỰ LUẬN — TÁCH TỪ LONGEST MATCHING & ĐỒ THỊ TÁCH TỪ',
    '',
    'PHẦN I. THUẬT TOÁN LONGEST MATCHING (BẢNG VẾT s, e)',
    `Chuỗi đánh mốc ranh giới (n = ${syllables.length}):`,
    `   ${boundaryRibbon}`,
    '',
    'Bảng vết thuật toán (Bước | s | e | Chuỗi con s..e đang xét | Có trong Dict? | TT ds words):',
  ];

  for (const st of steps) {
    const d = st.detail;
    plainLines.push(`   Bước ${st.index + 1}:`);
    for (const tr of d.trials) {
      const statusStr = tr.found ? 'Có' : tr.isFallback ? 'Không (Lấy đơn)' : 'Không';
      const wordsStr = `[${tr.wordsSnapshot.map((w) => `'${w}'`).join(', ')}]`;
      const rangeDisplay = tr.found || tr.isFallback ? `'${tr.phrase}'` : `${tr.wordRangeLabel} ("${tr.phrase}")`;
      plainLines.push(
        `      s=${tr.s}, e=${tr.e} | ${rangeDisplay} | ${statusStr} | ${wordsStr}`
      );
    }
    plainLines.push(`      ⇒ ${d.transitionNote}`);
  }

  plainLines.push(
    '',
    'Chuỗi sau khi tách (Longest Matching):',
    `   → ${bracketSentence}`,
    '',
    'PHẦN II. XÂY DỰNG ĐỒ THỊ TÁCH TỪ G = (V, E) VÀ CÁC ĐƯỜNG ĐI',
    `1) Đánh đỉnh ranh giới: ${vertexRibbon}`,
    `   ${graph.edgesSetPlain}`,
    `2) Đồ thị có hướng gồm ${graph.vertexCount} đỉnh (v0..v${syllables.length}) và ${graph.edges.length} cạnh có hướng.`,
    `3) Liệt kê các đường đi từ v0 → v${syllables.length} (tổng ${graph.totalPathCount} cách tách):`,
    ...graph.enumeratedPaths.map(
      (p) => `   +) ${p.vertexChainText}\n      ${p.bracketText}${p.isLmPath ? '  [Kết quả Longest Matching]' : ''}`
    )
  );

  return {
    input,
    syllables,
    dictionaryEntries,
    steps,
    segmentedWords,
    bracketSentence,
    underscoredSentence,
    totalTrials,
    matchedFromDictCount,
    fallbackSingleCount,
    graph,
    validationError,
    essay: {
      plainTextEssay: plainLines.join('\n'),
      roadmap: [
        {
          step: 1,
          title: 'Đánh mốc ranh giới 0 .. n và ký hiệu w0 .. w(n-1)',
          detail:
            'Viết các mốc số 0, 1, 2, ..., n xen kẽ vào giữa các âm tiết (giống lát cắt [s:e]). Ví dụ câu 7 âm tiết có các mốc từ 0 đến 7 và các âm tiết w0 đến w6.',
        },
        {
          step: 2,
          title: 'Lập bảng vết 6 cột (Bước | s | e | Chuỗi con | Có trong Dict? | words)',
          detail:
            'Khởi tạo s = 0, e = n. Nếu chuỗi w_s..w_{e-1} chưa có trong từ điển thì giảm e đi 1 và giữ nguyên danh sách words; khi có trong từ điển thì nạp vào words.',
        },
        {
          step: 3,
          title: 'Ghi rõ điều kiện chuyển bước & điều kiện dừng',
          detail:
            'Sau mỗi lần khớp từ, ghi rõ dòng: "s = e = ... ; e < n → e = n". Khi đạt e = n thì kết luận "→ Dừng" và viết kết quả dạng [từ 1], [từ 2], ...',
        },
        {
          step: 4,
          title: 'Dựng tập cạnh E, vẽ đồ thị G = (V, E) & liệt kê đường đi v0 → vn',
          detail:
            'Gắn các đỉnh v0..vn vào đúng vị trí mốc 0..n, nối cạnh (vi, vj) cho mọi từ hợp lệ trong từ điển, sau đó duyệt tất cả đường đi từ v0 đến vn để tìm mọi phương án tách từ.',
        },
      ],
      pitfalls: [
        'Nhầm giữa chỉ số nửa mở [s, e) và chỉ số đóng: theo chuẩn form bài thi, với câu n âm tiết phải khởi tạo e = n (không phải n - 1), chuỗi xét ở (s, e) là w_s..w_{e-1}, và khi chuyển bước đặt s = e (không phải e + 1)!',
        'Quên ghi dòng cập nhật "s = e = ... ; e < n → e = n" giữa các bước hoặc quên ghi điều kiện dừng "e = n → Dừng" ở cuối bảng.',
        'Khi liệt kê tất cả đường đi từ v0 → vn (Câu 2.3), dễ bỏ sót tổ hợp: mẹo kiểm tra nhanh là nhân số cách đi của từng đoạn độc lập (ví dụ 3 × 2 × 2 = 12 đường đi cho câu "sinh viên học xử lý dữ liệu").',
      ],
    },
  };
}
