import { escapeLatexToken } from '../../core/tokenizer';
import type { ExecutionStep } from '../../core/types';

export interface CykInput {
  grammarText: string;
  sentence: string;
  startSymbol: string;
  caseSensitiveTerminals: boolean;
}

export interface CykBinaryRule {
  lhs: string;
  rhs: [string, string];
}

export interface CykLexicalRule {
  lhs: string;
  terminal: string;
}

export interface CykSplitAttempt {
  k: number;
  leftRange: [number, number];
  rightRange: [number, number];
  leftSymbols: string[];
  rightSymbols: string[];
  matchedRules: CykBinaryRule[];
}

export interface CykBackpointer {
  symbol: string;
  kind: 'lexical' | 'binary';
  terminal?: string;
  splitK?: number;
  leftSymbol?: string;
  rightSymbol?: string;
}

export interface CykCellData {
  i: number; // 1-indexed start
  j: number; // 1-indexed end
  length: number;
  symbols: string[];
  backpointers: CykBackpointer[];
}

export interface CykStepDetail {
  i: number;
  j: number;
  length: number;
  substring: string;
  symbols: string[];
  lexicalMatches: CykLexicalRule[];
  splits: CykSplitAttempt[];
}

export interface ParseTreeNode {
  label: string;
  isTerminal: boolean;
  children: ParseTreeNode[];
}

export interface CykResult {
  input: CykInput;
  startSymbol: string;
  tokens: string[];
  displayTokens: string[];
  binaryRules: CykBinaryRule[];
  lexicalRules: CykLexicalRule[];
  nonTerminals: string[];
  terminals: string[];
  /** Indexed by [i][j] (1-indexed, 1..n) */
  table: Record<string, CykCellData>;
  steps: ExecutionStep<CykStepDetail>[];
  accepted: boolean;
  topCellSymbols: string[];
  parseTree: ParseTreeNode | null;
  validationError: string | null;
  essay: {
    plainTextEssay: string;
    roadmap: { step: number; title: string; detail: string }[];
    pitfalls: string[];
  };
}

export function cellKey(i: number, j: number): string {
  return `${i},${j}`;
}

function parseGrammar(
  grammarText: string,
  caseSensitiveTerminals: boolean
): {
  binaryRules: CykBinaryRule[];
  lexicalRules: CykLexicalRule[];
  nonTerminals: string[];
  terminals: string[];
  firstLhs: string | null;
  error: string | null;
} {
  const binaryRules: CykBinaryRule[] = [];
  const lexicalRules: CykLexicalRule[] = [];
  const nonTerminalSet = new Set<string>();
  const terminalSet = new Set<string>();
  const rawProductions: { lhs: string; rhsParts: string[]; lineNo: number }[] = [];
  let firstLhs: string | null = null;

  const lines = grammarText.split(/\r?\n/);

  for (let idx = 0; idx < lines.length; idx++) {
    const line = lines[idx].trim();
    if (!line || line.startsWith('#') || line.startsWith('//')) continue;

    const arrowMatch = line.split(/->|→/);
    if (arrowMatch.length !== 2) {
      return {
        binaryRules: [],
        lexicalRules: [],
        nonTerminals: [],
        terminals: [],
        firstLhs: null,
        error: `Dòng ${idx + 1} ("${line}") không đúng cú pháp luật sinh. Hãy dùng dạng "A -> B C" hoặc "A -> a".`,
      };
    }

    const lhs = arrowMatch[0].trim();
    if (!lhs || /\s/.test(lhs)) {
      return {
        binaryRules: [],
        lexicalRules: [],
        nonTerminals: [],
        terminals: [],
        firstLhs: null,
        error: `Dòng ${idx + 1}: Vế trái "${lhs}" phải là đúng 1 ký hiệu chưa kết thúc.`,
      };
    }

    if (!firstLhs) firstLhs = lhs;
    nonTerminalSet.add(lhs);

    const alternatives = arrowMatch[1]
      .split('|')
      .map((alt) => alt.trim())
      .filter(Boolean);

    if (alternatives.length === 0) {
      return {
        binaryRules: [],
        lexicalRules: [],
        nonTerminals: [],
        terminals: [],
        firstLhs: null,
        error: `Dòng ${idx + 1}: Vế phải của luật "${lhs}" đang trống.`,
      };
    }

    for (const alt of alternatives) {
      // Ignore epsilon in CNF table (CYK evaluates non-empty strings)
      if (alt === 'ε' || alt.toLowerCase() === 'eps' || alt.toLowerCase() === 'epsilon') {
        continue;
      }

      // Support compact uppercase pairs like "AB" or "XB" (as written in Slide Bài 5)
      let parts = alt.split(/\s+/).filter(Boolean);
      if (parts.length === 1 && /^[A-Z]{2}$/.test(parts[0])) {
        parts = [parts[0][0], parts[0][1]];
      }

      if (parts.length > 2) {
        return {
          binaryRules: [],
          lexicalRules: [],
          nonTerminals: [],
          terminals: [],
          firstLhs: null,
          error: `Dòng ${idx + 1}: Luật "${lhs} -> ${alt}" có ${parts.length} ký hiệu ở vế phải — chưa ở dạng chuẩn Chomsky (CNF chỉ cho phép "A -> B C" hoặc "A -> a").`,
        };
      }

      rawProductions.push({ lhs, rhsParts: parts, lineNo: idx + 1 });
    }
  }

  for (const prod of rawProductions) {
    if (prod.rhsParts.length === 2) {
      binaryRules.push({ lhs: prod.lhs, rhs: [prod.rhsParts[0], prod.rhsParts[1]] });
    } else if (prod.rhsParts.length === 1) {
      const sym = prod.rhsParts[0];
      if (nonTerminalSet.has(sym)) {
        return {
          binaryRules: [],
          lexicalRules: [],
          nonTerminals: [],
          terminals: [],
          firstLhs: null,
          error: `Dòng ${prod.lineNo}: Luật đơn vị "${prod.lhs} -> ${sym}" (giữa 2 ký hiệu chưa kết thúc) chưa đúng dạng chuẩn Chomsky (CNF).`,
        };
      }
      const normTerm = caseSensitiveTerminals ? sym : sym.toLowerCase();
      lexicalRules.push({ lhs: prod.lhs, terminal: normTerm });
      terminalSet.add(normTerm);
    }
  }

  return {
    binaryRules,
    lexicalRules,
    nonTerminals: Array.from(nonTerminalSet),
    terminals: Array.from(terminalSet),
    firstLhs,
    error: null,
  };
}

function tokenizeCykSentence(
  sentence: string,
  terminals: string[],
  caseSensitiveTerminals: boolean
): { tokens: string[]; displayTokens: string[] } {
  const trimmed = sentence.trim();
  if (!trimmed) return { tokens: [], displayTokens: [] };

  let displayTokens: string[];
  if (/\s/.test(trimmed)) {
    displayTokens = trimmed.split(/\s+/).filter(Boolean);
  } else {
    // If no spaces and all terminals are single characters (like "a", "b" in "aaabbb"), split per character
    const allSingleChar = terminals.length > 0 && terminals.every((t) => t.length === 1);
    displayTokens = allSingleChar && trimmed.length > 1 ? Array.from(trimmed) : [trimmed];
  }

  const tokens = caseSensitiveTerminals
    ? [...displayTokens]
    : displayTokens.map((t) => t.toLowerCase());

  return { tokens, displayTokens };
}

function buildParseTree(
  table: Record<string, CykCellData>,
  tokens: string[],
  i: number,
  j: number,
  symbol: string,
  depth = 0
): ParseTreeNode {
  if (depth > 40) {
    return { label: symbol, isTerminal: false, children: [] };
  }

  const cell = table[cellKey(i, j)];
  const bp = cell?.backpointers.find((b) => b.symbol === symbol);

  if (!bp) {
    return { label: symbol, isTerminal: false, children: [] };
  }

  if (bp.kind === 'lexical') {
    return {
      label: symbol,
      isTerminal: false,
      children: [{ label: tokens[i - 1], isTerminal: true, children: [] }],
    };
  }

  const k = bp.splitK ?? i;
  const leftChild = buildParseTree(table, tokens, i, k, bp.leftSymbol ?? '', depth + 1);
  const rightChild = buildParseTree(table, tokens, k + 1, j, bp.rightSymbol ?? '', depth + 1);

  return {
    label: symbol,
    isTerminal: false,
    children: [leftChild, rightChild],
  };
}

/**
 * Pure TypeScript CYK Bottom-Up Dynamic Programming Parser (Slide Bài 5, trang 23-42 & 74).
 */
export function runCykParser(input: CykInput): CykResult {
  const parsed = parseGrammar(input.grammarText, input.caseSensitiveTerminals);
  const startSymbol = input.startSymbol.trim() || parsed.firstLhs || 'S';

  let validationError = parsed.error;
  const tokenized = validationError
    ? { tokens: [], displayTokens: [] }
    : tokenizeCykSentence(input.sentence, parsed.terminals, input.caseSensitiveTerminals);
  const tokens = tokenized.tokens;
  const displayTokens = tokenized.displayTokens;

  if (!validationError && parsed.binaryRules.length === 0 && parsed.lexicalRules.length === 0) {
    validationError = 'Văn phạm đang trống. Hãy nhập ít nhất một luật sinh dạng chuẩn Chomsky.';
  } else if (!validationError && tokens.length === 0) {
    validationError = 'Câu/chuỗi đầu vào đang trống. Hãy nhập chuỗi cần phân tích cú pháp.';
  } else if (!validationError && tokens.length > 14) {
    validationError =
      'Để bảng tam giác CYK dễ quan sát và trực quan, hãy nhập câu có tối đa 14 từ/ký hiệu.';
  }

  const table: Record<string, CykCellData> = {};
  const steps: ExecutionStep<CykStepDetail>[] = [];

  if (!validationError) {
    const n = tokens.length;

    // Length 1 (diagonal / base row)
    for (let i = 1; i <= n; i++) {
      const tok = tokens[i - 1];
      const matches = parsed.lexicalRules.filter((r) => r.terminal === tok);
      const symbolSet = new Set<string>();
      const backpointers: CykBackpointer[] = [];

      for (const m of matches) {
        if (!symbolSet.has(m.lhs)) {
          symbolSet.add(m.lhs);
          backpointers.push({
            symbol: m.lhs,
            kind: 'lexical',
            terminal: tok,
          });
        }
      }

      const symbols = Array.from(symbolSet);
      table[cellKey(i, i)] = { i, j: i, length: 1, symbols, backpointers };

      const setTex =
        symbols.length > 0 ? `\\{${symbols.map(escapeLatexToken).join(',\\; ')}\\}` : '\\emptyset';

      steps.push({
        index: steps.length,
        title: `Độ dài 1 — Ô T[${i}, ${i}] ("${tok}")`,
        formulaLatex: `T[${i},${i}] = \\{A \\mid A \\to ${escapeLatexToken(tok)}\\} = ${setTex}`,
        explanation:
          symbols.length > 0
            ? `Từ thứ ${i} là "${tok}", khớp với các luật ${matches.map((m) => `${m.lhs} → ${m.terminal}`).join(', ')}. Điền ${setTex.includes('emptyset') ? '∅' : `{${symbols.join(', ')}}`} vào T[${i}, ${i}].`
            : `Không có luật từ vựng nào sinh ra "${tok}", nên T[${i}, ${i}] = ∅.`,
        status: symbols.length > 0 ? 'normal' : 'zero',
        detail: {
          i,
          j: i,
          length: 1,
          substring: tok,
          symbols,
          lexicalMatches: matches,
          splits: [],
        },
      });
    }

    // Lengths 2 .. n
    for (let length = 2; length <= n; length++) {
      for (let i = 1; i <= n - length + 1; i++) {
        const j = i + length - 1;
        const symbolSet = new Set<string>();
        const backpointers: CykBackpointer[] = [];
        const splits: CykSplitAttempt[] = [];

        for (let k = i; k < j; k++) {
          const leftCell = table[cellKey(i, k)];
          const rightCell = table[cellKey(k + 1, j)];
          const leftSymbols = leftCell?.symbols ?? [];
          const rightSymbols = rightCell?.symbols ?? [];
          const matchedRules: CykBinaryRule[] = [];

          for (const rule of parsed.binaryRules) {
            const [b, c] = rule.rhs;
            if (leftSymbols.includes(b) && rightSymbols.includes(c)) {
              matchedRules.push(rule);
              if (!symbolSet.has(rule.lhs)) {
                symbolSet.add(rule.lhs);
                backpointers.push({
                  symbol: rule.lhs,
                  kind: 'binary',
                  splitK: k,
                  leftSymbol: b,
                  rightSymbol: c,
                });
              }
            }
          }

          splits.push({
            k,
            leftRange: [i, k],
            rightRange: [k + 1, j],
            leftSymbols,
            rightSymbols,
            matchedRules,
          });
        }

        const symbols = Array.from(symbolSet);
        table[cellKey(i, j)] = { i, j, length, symbols, backpointers };

        const substring = tokens.slice(i - 1, j).join(tokens.every((t) => t.length === 1) ? '' : ' ');
        const setTex =
          symbols.length > 0 ? `\\{${symbols.map(escapeLatexToken).join(',\\; ')}\\}` : '\\emptyset';

        const matchedDescriptions = splits
          .filter((sp) => sp.matchedRules.length > 0)
          .map(
            (sp) =>
              `k=${sp.k} (T[${i},${sp.k}]×T[${sp.k + 1},${j}]): ${sp.matchedRules.map((r) => `${r.lhs}→${r.rhs[0]} ${r.rhs[1]}`).join(', ')}`
          );

        steps.push({
          index: steps.length,
          title: `Độ dài ${length} — Ô T[${i}, ${j}]`,
          formulaLatex: `\\small T[${i},${j}] = \\bigcup_{k=${i}}^{${j - 1}} \\{A \\mid A \\to BC,\\; B \\in T[${i},k],\\; C \\in T[k+1,${j}]\\} = ${setTex}`,
          explanation:
            symbols.length > 0
              ? `Xét chuỗi con "${substring}" (từ ${i} đến ${j}): tìm thấy luật khớp tại ${matchedDescriptions.join('; ')}. Suy ra T[${i}, ${j}] = {${symbols.join(', ')}}.`
              : `Xét chuỗi con "${substring}" qua tất cả ${j - i} điểm cắt k ∈ [${i}..${j - 1}], không có cặp nào khớp vế phải của luật nhị phân nên T[${i}, ${j}] = ∅.`,
          status:
            length === n
              ? symbols.includes(startSymbol)
                ? 'highlight'
                : 'zero'
              : symbols.length > 0
                ? 'normal'
                : 'warning',
          detail: {
            i,
            j,
            length,
            substring,
            symbols,
            lexicalMatches: [],
            splits,
          },
        });
      }
    }
  }

  const n = tokens.length;
  const topCellSymbols = n > 0 ? (table[cellKey(1, n)]?.symbols ?? []) : [];
  const accepted = !validationError && topCellSymbols.includes(startSymbol);
  const parseTree = accepted ? buildParseTree(table, displayTokens, 1, n, startSymbol) : null;

  // Build plain-text exam writeup including Upper-Triangular Matrix (0..n-1 x 1..n)
  const lengthGroups = new Map<number, ExecutionStep<CykStepDetail>[]>();
  for (const st of steps) {
    const list = lengthGroups.get(st.detail.length) ?? [];
    list.push(st);
    lengthGroups.set(st.detail.length, list);
  }

  const plainLines: string[] = [
    'BÀI TRÌNH BÀY TỰ LUẬN — PHÂN TÍCH CÚ PHÁP THUẬT TOÁN CYK',
    '',
    '1. Chuỗi đầu vào và văn phạm dạng chuẩn Chomsky (CNF):',
    `   - Chuỗi w gồm n = ${n} ký hiệu: ${displayTokens.map((t, idx) => `w_${idx + 1} = "${t}"`).join(', ')}`,
    `   - Ký hiệu bắt đầu: ${startSymbol}`,
    '',
    `2. Bảng CYK tam giác trên (hàng i = 0..${Math.max(0, n - 1)}, cột j = 1..${n}):`,
  ];

  if (n > 0) {
    plainLines.push(`   | i\\j | ${displayTokens.map((t, idx) => `${idx + 1} (${t})`).join(' | ')} |`);
    for (let row = 0; row < n; row++) {
      const cells = Array.from({ length: n }, (_, cIdx) => {
        const col = cIdx + 1;
        if (col <= row) return ' ';
        const syms = table[cellKey(row + 1, col)]?.symbols ?? [];
        return syms.length > 0 ? syms.join(',') : '-';
      });
      plainLines.push(`   |  ${row}  | ${cells.join(' | ')} |`);
    }
  }

  plainLines.push('', '3. Chi tiết các ô theo từng độ dài chuỗi con:');

  for (let len = 1; len <= n; len++) {
    const group = lengthGroups.get(len) ?? [];
    plainLines.push(`   • Chuỗi con độ dài l = ${len}:`);
    for (const st of group) {
      const d = st.detail;
      const setStr = d.symbols.length > 0 ? `{${d.symbols.join(', ')}}` : '∅';
      plainLines.push(`     - Ô (${d.i - 1}, ${d.j}) / T[${d.i}, ${d.j}] ("${d.substring}") = ${setStr}`);
    }
  }

  plainLines.push(
    '',
    '4. Kiểm tra ô góc trên phải (0, n) / T[1, n] và kết luận:',
    `   - Ô (0, ${n}) = T[1, ${n}] = ${topCellSymbols.length > 0 ? `{${topCellSymbols.join(', ')}}` : '∅'}.`,
    accepted
      ? `   - Vì ký hiệu bắt đầu ${startSymbol} ∈ T[1, ${n}], nên văn phạm G CÓ THỂ sinh ra chuỗi đầu vào (câu hợp lệ).`
      : `   - Vì ký hiệu bắt đầu ${startSymbol} ∉ T[1, ${n}], nên văn phạm G KHÔNG THỂ sinh ra chuỗi đầu vào (câu không hợp lệ).`
  );

  return {
    input,
    startSymbol,
    tokens,
    displayTokens,
    binaryRules: parsed.binaryRules,
    lexicalRules: parsed.lexicalRules,
    nonTerminals: parsed.nonTerminals,
    terminals: parsed.terminals,
    table,
    steps,
    accepted,
    topCellSymbols,
    parseTree,
    validationError,
    essay: {
      plainTextEssay: plainLines.join('\n'),
      roadmap: [
        {
          step: 1,
          title: 'Kiểm tra dạng chuẩn Chomsky (CNF)',
          detail:
            'Đảm bảo mọi luật sinh chỉ có 2 dạng A → B C hoặc A → a, và đánh số các từ đầu vào từ 1 đến n.',
        },
        {
          step: 2,
          title: 'Điền hàng đáy (độ dài l = 1)',
          detail:
            'Với mỗi từ w_i (i = 1..n), điền tất cả ký hiệu chưa kết thúc A có luật A → w_i vào ô T[i, i].',
        },
        {
          step: 3,
          title: 'Quy hoạch động cho độ dài l = 2 .. n',
          detail:
            'Với mỗi ô T[i, j], thử mọi điểm cắt k từ i đến j-1, lấy tích Descartes T[i, k] × T[k+1, j] và đối chiếu vế phải luật A → B C.',
        },
        {
          step: 4,
          title: 'Kiểm tra ô đỉnh T[1, n] & kết luận',
          detail: `Nếu ký hiệu bắt đầu ${startSymbol} nằm trong T[1, n] thì câu thuộc ngôn ngữ L(G) và có thể truy vết ngược để vẽ cây cú pháp; ngược lại thì từ chối.`,
        },
      ],
      pitfalls: [
        'Quên kiểm tra đủ tất cả (j - i) điểm cắt k cho ô T[i, j] (chỉ kiểm tra 1 điểm cắt nên bỏ sót nhãn hợp lệ).',
        'Nhầm thứ tự hai ô con khi ghép: luôn phải lấy B ∈ T[i, k] (bên trái) ghép với C ∈ T[k+1, j] (bên phải), không đảo thành C B vì luật A → B C có thứ tự!',
        'Thấy ô đỉnh T[1, n] khác rỗng (ví dụ {X} trong câu "aaabb") rồi vội kết luận câu đúng — bắt buộc phải kiểm tra đúng ký hiệu bắt đầu S ∈ T[1, n].',
      ],
    },
  };
}
