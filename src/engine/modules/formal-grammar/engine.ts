import type { ExecutionStep } from '../../core/types';

export type FormalGrammarMode = 'analyze' | 'build';

export interface FormalGrammarInput {
  mode: FormalGrammarMode;
  rulesText: string;
  startSymbol: string;
  targetString: string;
  /** Used in 'build' mode to verify user's grammar against a target language */
  buildChallengeId: string;
}

export interface GrammarRule {
  id: number;
  lhs: string;
  rhs: string; // '^' denotes epsilon
  isEpsilon: boolean;
  display: string;
}

export type ChomskyGroup = 0 | 1 | 2 | 3;

export interface ChomskyClassification {
  group: ChomskyGroup;
  label: string;
  shortLabel: string;
  reasons: string[];
}

export interface DerivationStepDetail {
  stepNumber: number;
  currentString: string;
  appliedRule: GrammarRule | null;
  position: number;
  isStart: boolean;
  isFinal: boolean;
}

export interface GeneratedSample {
  word: string;
  derivation: DerivationStepDetail[];
}

export interface LanguageInference {
  formulaLatex: string;
  formulaPlain: string;
  nonTerminalBreakdowns: { symbol: string; meaningLatex: string; explanation: string }[];
  isExactClosedForm: boolean;
}

export interface ChallengeCheckItem {
  word: string;
  expectedInLanguage: boolean;
  actualInGrammar: boolean;
  passed: boolean;
  reason: string;
  derivation: DerivationStepDetail[] | null;
}

export interface FormalGrammarResult {
  input: FormalGrammarInput;
  startSymbol: string;
  terminals: string[];
  nonTerminals: string[];
  rules: GrammarRule[];
  chomsky: ChomskyClassification;
  inferredLanguage: LanguageInference;
  generatedSamples: GeneratedSample[];
  targetDerivation: {
    found: boolean;
    steps: ExecutionStep<DerivationStepDetail>[];
    chainText: string;
  };
  challengeVerification: {
    challengeTitle: string;
    targetLanguageLatex: string;
    totalCount: number;
    passedCount: number;
    allPassed: boolean;
    items: ChallengeCheckItem[];
  } | null;
  validationError: string | null;
  essay: {
    cleanHtmlSections: {
      tupleLatex: string;
      chomskyText: string;
      languageLatex: string;
      generalDerivationText: string;
      sampleDerivationText: string;
    };
    plainTextEssay: string;
    roadmap: { step: number; title: string; detail: string }[];
    pitfalls: string[];
  };
}

export interface BuildLanguageChallenge {
  id: string;
  title: string;
  sourceNote: string;
  alphabet: string[];
  targetLanguageLatex: string;
  description: string;
  referenceRulesText: string;
  referenceNonTerminals: string[];
  generalDerivationLatex: string;
  generalDerivationText: string;
  positiveTests: string[];
  negativeTests: string[];
  thinkingSteps: string[];
}

export const BUILD_CHALLENGES: readonly BuildLanguageChallenge[] = [
  {
    id: 'an-bn-cm',
    title: 'L = { aⁿ bⁿ cᵐ | n, m ≥ 1 }',
    sourceNote: 'Đề thi Câu 1b',
    alphabet: ['a', 'b', 'c'],
    targetLanguageLatex: 'L = \\{ a^n b^n c^m \\mid n, m \\ge 1 \\}',
    description:
      'Xây dựng văn phạm phi ngữ cảnh G = <Σ, Δ, I, R> sinh ra ngôn ngữ có số lượng chữ a bằng số lượng chữ b (n ≥ 1), theo sau bởi ít nhất 1 chữ c (m ≥ 1).',
    referenceRulesText: ['I -> A C', 'A -> a A b | a b', 'C -> c C | c'].join('\n'),
    referenceNonTerminals: ['I', 'A', 'C'],
    generalDerivationLatex:
      'D = \\{ I,\\; AC,\\; aAbC,\\; \\dots,\\; a^{n-1}Ab^{n-1}C,\\; a^nb^nC,\\; a^nb^ncC,\\; \\dots,\\; a^nb^nc^{m-1}C,\\; a^nb^nc^m \\}',
    generalDerivationText:
      'D = { I, AC, aAbC, ..., a^(n-1)Ab^(n-1)C, a^n b^n C, a^n b^n cC, ..., a^n b^n c^m }',
    positiveTests: ['abc', 'abcc', 'aabbcc', 'aaabbbc', 'aabbccc'],
    negativeTests: ['c', 'ac', 'bc', 'aabcc', 'abbcc', 'cba', 'ab'],
    thinkingSteps: [
      'Nhận xét cấu trúc xâu: w = (aⁿ bⁿ) · (cᵐ) gồm 2 khối độc lập nhau.',
      'Khối đầu A sinh {aⁿ bⁿ | n ≥ 1} bằng cặp luật đối xứng: A → aAb | ab.',
      'Khối sau C sinh {cᵐ | m ≥ 1} bằng cặp luật tuyến tính: C → cC | c.',
      'Ký hiệu khởi đầu I ghép 2 khối lại: I → AC.',
    ],
  },
  {
    id: 'an-bn-am',
    title: 'L = { aⁿ bⁿ aᵐ | n, m ≥ 1 }',
    sourceNote: 'Slide Ngôn ngữ hình thức • Trang 38',
    alphabet: ['a', 'b'],
    targetLanguageLatex: 'L = \\{ a^n b^n a^m \\mid n, m \\ge 1 \\}',
    description:
      'Ngôn ngữ gồm phần đầu aⁿ bⁿ (số lượng a bằng b, n ≥ 1) nối tiếp với phần đuôi aᵐ (m ≥ 1).',
    referenceRulesText: ['I -> I a | A a', 'A -> a A b | a b'].join('\n'),
    referenceNonTerminals: ['I', 'A'],
    generalDerivationLatex:
      'D = \\{ I,\\; Ia,\\; Ia^2,\\; \\dots,\\; Ia^{m-1},\\; Aa^m,\\; aAba^m,\\; \\dots,\\; a^nb^na^m \\}',
    generalDerivationText: 'D = { I, Ia, Ia^2, ..., Ia^(m-1), Aa^m, aAba^m, ..., a^n b^n a^m }',
    positiveTests: ['aba', 'abaa', 'aabba', 'aabbaa', 'aaabbbba'.replace('bbba', 'bbba')],
    negativeTests: ['ab', 'aa', 'aabb', 'baba', 'abb'],
    thinkingSteps: [
      'Tách xâu thành 2 phần: (aⁿ bⁿ) và (aᵐ).',
      'Khối A sinh {aⁿ bⁿ | n ≥ 1}: A → aAb | ab.',
      'Ký hiệu khởi đầu I sinh phần đuôi aᵐ rồi chuyển sang A: I → Ia | Aa (hoặc I → AC với C → c/a tương tự).',
    ],
  },
  {
    id: 'an-bm',
    title: 'L = { aⁿ bᵐ | n, m ≥ 1 }',
    sourceNote: 'Slide Ngôn ngữ hình thức • Trang 36',
    alphabet: ['a', 'b'],
    targetLanguageLatex: 'L = \\{ a^n b^m \\mid n, m \\ge 1 \\}',
    description:
      'Ngôn ngữ chính quy gồm n chữ a đứng trước m chữ b (n, m ≥ 1).',
    referenceRulesText: ['I -> a I | a B', 'B -> b B | b'].join('\n'),
    referenceNonTerminals: ['I', 'B'],
    generalDerivationLatex:
      'D = \\{ I,\\; aI,\\; a^2I,\\; \\dots,\\; a^{n-1}I,\\; a^nB,\\; a^nbB,\\; \\dots,\\; a^nb^{m-1}B,\\; a^nb^m \\}',
    generalDerivationText: 'D = { I, aI, ..., a^(n-1)I, a^n B, a^n b B, ..., a^n b^m }',
    positiveTests: ['ab', 'aab', 'abb', 'aaabbb', 'aabbbb'],
    negativeTests: ['a', 'b', 'ba', 'aba', 'bab'],
    thinkingSteps: [
      'Xâu bắt đầu bằng ít nhất 1 chữ a: dùng I → aI | aB.',
      'Sau khi sinh đủ n chữ a thì chuyển sang B để sinh ít nhất 1 chữ b: B → bB | b.',
      'Đây là văn phạm chính quy (Nhóm 3) vì mọi luật đều có dạng A → xB hoặc A → x.',
    ],
  },
  {
    id: 'omega-mirror',
    title: 'L = { ω ω̂ | ω ∈ {a, b}⁺ } (Ảnh gương)',
    sourceNote: 'Slide Ngôn ngữ hình thức • Trang 40',
    alphabet: ['a', 'b'],
    targetLanguageLatex: 'L = \\{ \\omega\\hat{\\omega} \\mid \\omega \\in \\{a, b\\}^+ \\}',
    description:
      'Ngôn ngữ các xâu đối xứng có độ dài chẵn (gồm xâu ω khác rỗng nối với ảnh gương ω̂ của nó).',
    referenceRulesText: ['I -> a I a | b I b | a a | b b'].join('\n'),
    referenceNonTerminals: ['I'],
    generalDerivationLatex: 'D = \\{ I,\\; aIa,\\; abIba,\\; \\dots,\\; \\omega\\hat{\\omega} \\}',
    generalDerivationText: 'D = { I, aIa, abIba, ..., ωω̂ }',
    positiveTests: ['aa', 'bb', 'abba', 'baab', 'aabbaa'],
    negativeTests: ['a', 'b', 'ab', 'aba', 'abcba'],
    thinkingSteps: [
      'Mỗi lần thêm ký tự ở đầu xâu phải thêm đúng ký tự đó ở cuối xâu: I → aIa | bIb.',
      'Điều kiện dừng để ω khác rỗng (|ω| ≥ 1): I → aa | bb.',
    ],
  },
];

// Fix minor typo in positiveTests for an-bn-am
(BUILD_CHALLENGES[1].positiveTests as string[])[4] = 'aaabbbba'.replace('bbba', 'bba');

function isEpsilonToken(rhs: string): boolean {
  const t = rhs.trim();
  return t === '^' || t === 'ε' || t.toLowerCase() === 'eps' || t.toLowerCase() === 'epsilon';
}

function parseGrammarRules(rulesText: string): {
  rules: GrammarRule[];
  nonTerminals: string[];
  terminals: string[];
  error: string | null;
} {
  const rules: GrammarRule[] = [];
  const nonTerminalSet = new Set<string>();
  const terminalSet = new Set<string>();

  // Support both newline-separated and comma/semicolon-separated rules (like exam papers!)
  const normalizedLines = rulesText
    .replace(/[;]/g, '\n')
    .split(/\r?\n/)
    .flatMap((line) => {
      const trimmed = line.trim();
      if (!trimmed) return [];
      // Split by comma only if each piece contains an arrow -> or →
      if (trimmed.includes(',') && trimmed.split(',').every((p) => /->|→/.test(p))) {
        return trimmed.split(',').map((p) => p.trim());
      }
      return [trimmed];
    });

  let nextId = 1;
  for (let i = 0; i < normalizedLines.length; i++) {
    const line = normalizedLines[i].trim();
    if (!line || line.startsWith('#') || line.startsWith('//')) continue;

    const parts = line.split(/->|→/);
    if (parts.length !== 2) {
      return {
        rules: [],
        nonTerminals: [],
        terminals: [],
        error: `Quy tắc "${line}" không đúng cú pháp. Hãy dùng dạng "I -> aI | aB".`,
      };
    }

    const lhs = parts[0].replace(/\s+/g, '');
    if (!lhs) {
      return {
        rules: [],
        nonTerminals: [],
        terminals: [],
        error: `Vế trái của quy tắc "${line}" đang bị trống.`,
      };
    }

    for (const ch of lhs) {
      if (/[A-Z]/.test(ch)) nonTerminalSet.add(ch);
    }

    const alts = parts[1]
      .split('|')
      .map((a) => a.replace(/\s+/g, ''))
      .filter(Boolean);

    if (alts.length === 0) {
      return {
        rules: [],
        nonTerminals: [],
        terminals: [],
        error: `Vế phải của quy tắc "${line}" đang bị trống.`,
      };
    }

    for (const alt of alts) {
      const eps = isEpsilonToken(alt);
      const cleanRhs = eps ? '^' : alt;
      if (!eps) {
        for (const ch of cleanRhs) {
          if (/[A-Z]/.test(ch)) {
            nonTerminalSet.add(ch);
          } else {
            terminalSet.add(ch);
          }
        }
      }
      rules.push({
        id: nextId++,
        lhs,
        rhs: cleanRhs,
        isEpsilon: eps,
        display: `${lhs} → ${cleanRhs}`,
      });
    }
  }

  return {
    rules,
    nonTerminals: Array.from(nonTerminalSet),
    terminals: Array.from(terminalSet).sort((a, b) => a.localeCompare(b)),
    error: null,
  };
}

function classifyChomsky(
  rules: GrammarRule[],
  nonTerminals: string[],
  terminals: string[]
): ChomskyClassification {
  const ntSet = new Set(nonTerminals);
  const tSet = new Set(terminals);

  if (rules.length === 0) {
    return {
      group: 2,
      label: 'Chưa xác định',
      shortLabel: '—',
      reasons: ['Chưa có quy tắc nào.'],
    };
  }

  const allSingleNtLhs = rules.every((r) => r.lhs.length === 1 && ntSet.has(r.lhs));

  // Check Type 3 (Regular Grammar): A -> aB | a  OR  A -> Ba | a (no epsilon except S -> ^)
  const isRightLinear = rules.every((r) => {
    if (r.lhs.length !== 1 || !ntSet.has(r.lhs)) return false;
    if (r.isEpsilon) return false;
    if (r.rhs.length === 1) return tSet.has(r.rhs);
    if (r.rhs.length === 2) return tSet.has(r.rhs[0]) && ntSet.has(r.rhs[1]);
    return false;
  });

  const isLeftLinear = rules.every((r) => {
    if (r.lhs.length !== 1 || !ntSet.has(r.lhs)) return false;
    if (r.isEpsilon) return false;
    if (r.rhs.length === 1) return tSet.has(r.rhs);
    if (r.rhs.length === 2) return ntSet.has(r.rhs[0]) && tSet.has(r.rhs[1]);
    return false;
  });

  if (isRightLinear || isLeftLinear) {
    return {
      group: 3,
      label: 'Nhóm 3 — Văn phạm chính quy (VPCQ)',
      shortLabel: 'Nhóm 3 (Chính quy)',
      reasons: [
        `Mọi quy tắc đều có vế trái là 1 ký hiệu chưa kết thúc thuộc Δ và vế phải có dạng ${
          isRightLinear ? 'aB hoặc a (tuyến tính phải)' : 'Ba hoặc a (tuyến tính trái)'
        }.`,
      ],
    };
  }

  if (allSingleNtLhs) {
    const longLinearRules = rules.filter((r) => !r.isEpsilon && r.rhs.length > 2);
    const reasons = [
      'Mọi quy tắc r ∈ R đều có dạng A → θ với A ∈ Δ (vế trái chỉ gồm đúng 1 ký hiệu chưa kết thúc) và θ ∈ (Σ ∪ Δ)*.',
    ];
    if (longLinearRules.length > 0) {
      reasons.push(
        `Không phải văn phạm chính quy chuẩn (Nhóm 3) vì có quy tắc vế phải dài hơn 2 ký tự như: ${longLinearRules
          .slice(0, 3)
          .map((r) => r.display)
          .join(', ')}.`
      );
    } else if (rules.some((r) => r.isEpsilon)) {
      reasons.push('Có chứa quy tắc sinh xâu rỗng (^).');
    }
    return {
      group: 2,
      label: 'Nhóm 2 — Văn phạm phi ngữ cảnh (VPPNC / CFG)',
      shortLabel: 'Nhóm 2 (Phi ngữ cảnh)',
      reasons,
    };
  }

  const allNonContracting = rules.every((r) => !r.isEpsilon && r.lhs.length <= r.rhs.length);
  if (allNonContracting) {
    return {
      group: 1,
      label: 'Nhóm 1 — Văn phạm cảm ngữ cảnh (VPCNC)',
      shortLabel: 'Nhóm 1 (Cảm ngữ cảnh)',
      reasons: ['Có quy tắc vế trái dài hơn 1 ký tự và mọi quy tắc đều thỏa |α| ≤ |β|.'],
    };
  }

  return {
    group: 0,
    label: 'Nhóm 0 — Văn phạm ngữ cấu (VPNC)',
    shortLabel: 'Nhóm 0 (Ngữ cấu)',
    reasons: ['Có quy tắc dạng α → β tự do với |α| > |β| hoặc sinh rỗng.'],
  };
}

/**
 * Generates shortest terminal strings in L(G) using BFS over sentential forms.
 */
function generateLanguageSamples(
  rules: GrammarRule[],
  startSymbol: string,
  nonTerminals: string[],
  maxSamples = 8
): GeneratedSample[] {
  const ntSet = new Set(nonTerminals);
  const samples: GeneratedSample[] = [];
  const seenWords = new Set<string>();
  const visitedForms = new Set<string>([startSymbol]);

  interface QueueNode {
    form: string;
    trace: DerivationStepDetail[];
  }

  const queue: QueueNode[] = [
    {
      form: startSymbol,
      trace: [
        {
          stepNumber: 0,
          currentString: startSymbol,
          appliedRule: null,
          position: 0,
          isStart: true,
          isFinal: false,
        },
      ],
    },
  ];

  const hasNonTerminal = (s: string) => Array.from(s).some((ch) => ntSet.has(ch));

  let iterations = 0;
  const MAX_ITER = 3500;

  while (queue.length > 0 && samples.length < maxSamples && iterations < MAX_ITER) {
    iterations += 1;
    const node = queue.shift()!;

    // Leftmost non-terminal expansion for CFG (or first matching rule for general grammar)
    let expandPos = -1;
    for (let i = 0; i < node.form.length; i++) {
      if (ntSet.has(node.form[i])) {
        expandPos = i;
        break;
      }
    }

    if (expandPos === -1) {
      const finalWord = node.form === '' ? '^' : node.form;
      if (!seenWords.has(finalWord)) {
        seenWords.add(finalWord);
        const traceCopy = node.trace.map((st, idx) => ({
          ...st,
          isFinal: idx === node.trace.length - 1,
        }));
        samples.push({ word: finalWord, derivation: traceCopy });
      }
      continue;
    }

    for (const rule of rules) {
      let matchIdx = -1;
      if (rule.lhs.length === 1 && node.form[expandPos] === rule.lhs) {
        matchIdx = expandPos;
      } else if (rule.lhs.length > 1) {
        matchIdx = node.form.indexOf(rule.lhs);
      }
      if (matchIdx === -1) continue;

      const replacement = rule.isEpsilon ? '' : rule.rhs;
      const nextForm =
        node.form.slice(0, matchIdx) + replacement + node.form.slice(matchIdx + rule.lhs.length);

      if (nextForm.length > 22) continue;
      if (visitedForms.has(nextForm)) continue;
      visitedForms.add(nextForm);

      const nextTrace: DerivationStepDetail[] = [
        ...node.trace,
        {
          stepNumber: node.trace.length,
          currentString: nextForm === '' ? '^' : nextForm,
          appliedRule: rule,
          position: matchIdx,
          isStart: false,
          isFinal: !hasNonTerminal(nextForm),
        },
      ];

      queue.push({ form: nextForm, trace: nextTrace });
    }
  }

  return samples;
}

/**
 * Finds an exact leftmost derivation I ╞* targetWord via BFS if reachable.
 */
function findDerivationForString(
  rules: GrammarRule[],
  startSymbol: string,
  nonTerminals: string[],
  targetWord: string
): DerivationStepDetail[] | null {
  const cleanTarget = isEpsilonToken(targetWord) ? '' : targetWord.replace(/\s+/g, '');
  const ntSet = new Set(nonTerminals);

  const visited = new Set<string>([startSymbol]);
  const queue: { form: string; trace: DerivationStepDetail[] }[] = [
    {
      form: startSymbol,
      trace: [
        {
          stepNumber: 0,
          currentString: startSymbol,
          appliedRule: null,
          position: 0,
          isStart: true,
          isFinal: false,
        },
      ],
    },
  ];

  // Min terminal length heuristic to prune dead branches
  const maxLen = Math.max(cleanTarget.length + 6, 12);
  let iter = 0;

  while (queue.length > 0 && iter < 4500) {
    iter += 1;
    const node = queue.shift()!;

    if (node.form === cleanTarget) {
      return node.trace.map((st, idx) => ({
        ...st,
        isFinal: idx === node.trace.length - 1,
      }));
    }

    let expandPos = -1;
    for (let i = 0; i < node.form.length; i++) {
      if (ntSet.has(node.form[i])) {
        expandPos = i;
        break;
      }
    }
    if (expandPos === -1) continue;

    for (const rule of rules) {
      let matchIdx = -1;
      if (rule.lhs.length === 1 && node.form[expandPos] === rule.lhs) {
        matchIdx = expandPos;
      } else if (rule.lhs.length > 1) {
        matchIdx = node.form.indexOf(rule.lhs);
      }
      if (matchIdx === -1) continue;

      const replacement = rule.isEpsilon ? '' : rule.rhs;
      const nextForm =
        node.form.slice(0, matchIdx) + replacement + node.form.slice(matchIdx + rule.lhs.length);

      if (nextForm.length > maxLen) continue;
      if (visited.has(nextForm)) continue;
      visited.add(nextForm);

      queue.push({
        form: nextForm,
        trace: [
          ...node.trace,
          {
            stepNumber: node.trace.length,
            currentString: nextForm === '' ? '^' : nextForm,
            appliedRule: rule,
            position: matchIdx,
            isStart: false,
            isFinal: nextForm === cleanTarget,
          },
        ],
      });
    }
  }

  return null;
}

/**
 * Infers human-readable closed-form L(G) for common exam & slide CFG patterns:
 * - Linear chains: X -> uX | vY (like Câu 1a: I -> aI | aB, B -> bB | bbD, D -> cD | ccc)
 * - Symmetric nesting: A -> aAb | ab
 * - Palindromes: I -> aIa | bIb | aa | bb (or ^)
 * - Concatenation: I -> AB where A, B are solved independently
 */
function inferClosedFormLanguage(
  rules: GrammarRule[],
  startSymbol: string,
  nonTerminals: string[],
  samples: GeneratedSample[]
): LanguageInference {
  const ntSet = new Set(nonTerminals);
  const breakdowns: { symbol: string; meaningLatex: string; explanation: string }[] = [];

  interface SolvedNt {
    blocks: { char: string; minExp: number; varName?: string; linkedVar?: string }[];
    formulaLatex: string;
    formulaPlain: string;
    explanation: string;
  }

  const solved = new Map<string, SolvedNt>();
  const varPool = ['n', 'm', 'k', 'p', 'q'];
  let varCursor = 0;

  const nextVar = () => varPool[varCursor++] ?? `k_{${varCursor}}`;

  const rulesByLhs = new Map<string, GrammarRule[]>();
  for (const r of rules) {
    const list = rulesByLhs.get(r.lhs) ?? [];
    list.push(r);
    rulesByLhs.set(r.lhs, list);
  }

  // Topological iterative solver (up to nonTerminals.length passes)
  for (let pass = 0; pass < nonTerminals.length + 1; pass++) {
    let progress = false;

    for (const nt of nonTerminals) {
      if (solved.has(nt)) continue;
      const ntRules = rulesByLhs.get(nt) ?? [];
      if (ntRules.length === 0) continue;

      // Pattern 1: Self-loop + Exit:  X -> c^r X  and  X -> c^s [Y]
      if (ntRules.length === 2) {
        const selfRule = ntRules.find((r) => r.rhs.endsWith(nt) && r.rhs.length > 1);
        const exitRule = ntRules.find((r) => r !== selfRule);

        if (selfRule && exitRule) {
          const loopPrefix = selfRule.rhs.slice(0, selfRule.rhs.length - 1);
          const loopChar = loopPrefix[0];
          const isUniformLoop = Array.from(loopPrefix).every((c) => c === loopChar && !ntSet.has(c));

          const lastChar = exitRule.rhs[exitRule.rhs.length - 1];
          const hasNextNt = ntSet.has(lastChar) && lastChar !== nt;
          const exitPrefix = hasNextNt ? exitRule.rhs.slice(0, -1) : exitRule.rhs;
          const isUniformExit =
            !exitRule.isEpsilon &&
            Array.from(exitPrefix).every((c) => c === loopChar && !ntSet.has(c));

          if (isUniformLoop && isUniformExit && (!hasNextNt || solved.has(lastChar))) {
            const minExp = exitPrefix.length;
            const stepSize = loopPrefix.length;
            const v = nextVar();
            const nextSolved = hasNextNt ? solved.get(lastChar)! : null;

            const currentTermLatex = `${loopChar}^{${v}}`;
            const currentTermPlain = `${loopChar}^${v}`;

            const condPart =
              stepSize === 1
                ? `${v} \\ge ${minExp}`
                : `${v} = ${minExp} + ${stepSize}t,\\; t \\ge 0`;

            const combinedLatex = nextSolved
              ? `${currentTermLatex} ${nextSolved.blocks.map((b) => `${b.char}^{${b.varName}}`).join(' ')}`
              : currentTermLatex;

            const nextBlocks = nextSolved
              ? [{ char: loopChar, minExp, varName: v }, ...nextSolved.blocks]
              : [{ char: loopChar, minExp, varName: v }];

            const allCondsLatex = nextBlocks
              .map((b) => `${b.varName} \\ge ${b.minExp}`)
              .join(',\\; ');

            const explanation = nextSolved
              ? `Từ quy tắc ${nt} → ${selfRule.rhs} và ${nt} → ${exitRule.rhs}, ký hiệu ${nt} sinh ra ít nhất ${minExp} chữ "${loopChar}" rồi chuyển sang ${lastChar}.`
              : `Từ quy tắc ${nt} → ${selfRule.rhs} và ${nt} → ${exitRule.rhs}, ký hiệu ${nt} sinh ra ${loopChar}^${v} với ${v} ≥ ${minExp}.`;

            solved.set(nt, {
              blocks: nextBlocks,
              formulaLatex: `L(${nt}) = \\{ ${combinedLatex} \\mid ${stepSize === 1 ? allCondsLatex : condPart} \\}`,
              formulaPlain: `L(${nt}) = { ${currentTermPlain}${nextSolved ? '...' : ''} | ${v} >= ${minExp} }`,
              explanation,
            });
            progress = true;
            continue;
          }
        }

        // Pattern 2: Balanced a^n b^n:  X -> a X b | a b  (or ^)
        const wrapRule = ntRules.find(
          (r) =>
            r.rhs.length === 3 &&
            r.rhs[1] === nt &&
            !ntSet.has(r.rhs[0]) &&
            !ntSet.has(r.rhs[2])
        );
        const baseRule = ntRules.find((r) => r !== wrapRule);
        if (wrapRule && baseRule) {
          const c1 = wrapRule.rhs[0];
          const c2 = wrapRule.rhs[2];
          if (baseRule.rhs === `${c1}${c2}` || baseRule.isEpsilon) {
            const minExp = baseRule.isEpsilon ? 0 : 1;
            const v = nextVar();
            solved.set(nt, {
              blocks: [
                { char: c1, minExp, varName: v },
                { char: c2, minExp, varName: v },
              ],
              formulaLatex: `L(${nt}) = \\{ ${c1}^{${v}} ${c2}^{${v}} \\mid ${v} \\ge ${minExp} \\}`,
              formulaPlain: `L(${nt}) = { ${c1}^${v} ${c2}^${v} | ${v} >= ${minExp} }`,
              explanation: `Cặp quy tắc ${nt} → ${wrapRule.rhs} | ${baseRule.rhs} sinh ra số chữ "${c1}" bằng đúng số chữ "${c2}" (${v} ≥ ${minExp}).`,
            });
            progress = true;
            continue;
          }
        }
      }

      // Pattern 3: Concatenation of already-solved non-terminals: I -> A B
      if (ntRules.length === 1 && ntRules[0].rhs.length === 2) {
        const [b1, b2] = [ntRules[0].rhs[0], ntRules[0].rhs[1]];
        if (solved.has(b1) && solved.has(b2) && b1 !== nt && b2 !== nt) {
          const s1 = solved.get(b1)!;
          const s2 = solved.get(b2)!;
          const allBlocks = [...s1.blocks, ...s2.blocks];
          const bodyLatex = allBlocks.map((b) => `${b.char}^{${b.varName}}`).join(' ');
          const uniqueConds = new Map<string, number>();
          for (const b of allBlocks) {
            if (b.varName) uniqueConds.set(b.varName, b.minExp);
          }
          const condLatex = Array.from(uniqueConds.entries())
            .map(([vn, me]) => `${vn} \\ge ${me}`)
            .join(',\\; ');

          solved.set(nt, {
            blocks: allBlocks,
            formulaLatex: `L(${nt}) = \\{ ${bodyLatex} \\mid ${condLatex} \\}`,
            formulaPlain: `L(${nt}) = { ${allBlocks.map((b) => `${b.char}^${b.varName}`).join('')} }`,
            explanation: `Quy tắc ${nt} → ${b1}${b2} ghép ngôn ngữ của ${b1} nối tiếp với ngôn ngữ của ${b2}.`,
          });
          progress = true;
        }
      }
    }

    if (!progress) break;
  }

  for (const nt of nonTerminals) {
    const s = solved.get(nt);
    if (s) {
      breakdowns.push({
        symbol: nt,
        meaningLatex: s.formulaLatex,
        explanation: s.explanation,
      });
    }
  }

  const rootSolved = solved.get(startSymbol);
  if (rootSolved) {
    // Normalize exponent variable names left-to-right (n, m, k, p, q) for clean textbook presentation
    const canonicalVars = ['n', 'm', 'k', 'p', 'q'];
    const varMap = new Map<string, string>();
    let cIdx = 0;
    const normalizedBlocks = rootSolved.blocks.map((b) => {
      if (!b.varName) return b;
      let mapped = varMap.get(b.varName);
      if (!mapped) {
        mapped = canonicalVars[cIdx++] ?? b.varName;
        varMap.set(b.varName, mapped);
      }
      return { ...b, varName: mapped };
    });

    const bodyLatex = normalizedBlocks.map((b) => `${b.char}^{${b.varName}}`).join(' ');
    const uniqueConds = new Map<string, number>();
    for (const b of normalizedBlocks) {
      if (b.varName) uniqueConds.set(b.varName, b.minExp);
    }
    const condLatex = Array.from(uniqueConds.entries())
      .map(([vn, me]) => `${vn} \\ge ${me}`)
      .join(',\\; ');

    const bodyPlain = normalizedBlocks.map((b) => `${b.char}^${b.varName}`).join('');
    const condPlain = Array.from(uniqueConds.entries())
      .map(([vn, me]) => `${vn} >= ${me}`)
      .join(', ');

    return {
      formulaLatex: `L(G) = \\{ ${bodyLatex} \\mid ${condLatex} \\}`,
      formulaPlain: `L(G) = { ${bodyPlain} | ${condPlain} }`,
      nonTerminalBreakdowns: breakdowns,
      isExactClosedForm: true,
    };
  }

  // Fallback for general/symmetric/complex CFGs: list shortest generated words
  const sampleText = samples.slice(0, 6).map((s) => s.word).join(',\\; ');
  return {
    formulaLatex:
      samples.length > 0
        ? `L(G) = \\{ ${sampleText},\\; \\dots \\}`
        : 'L(G) = \\emptyset',
    formulaPlain:
      samples.length > 0
        ? `L(G) = { ${samples.slice(0, 6).map((s) => s.word).join(', ')}, ... }`
        : 'L(G) = ∅',
    nonTerminalBreakdowns: breakdowns,
    isExactClosedForm: false,
  };
}

/**
 * Pure TypeScript Formal Grammar Analyzer & Builder Verifier (Slide Ngôn ngữ hình thức).
 */
export function runFormalGrammar(input: FormalGrammarInput): FormalGrammarResult {
  const parsed = parseGrammarRules(input.rulesText);
  const startSymbol = input.startSymbol.trim() || parsed.nonTerminals[0] || 'I';

  let validationError = parsed.error;
  if (!validationError && parsed.rules.length === 0) {
    validationError = 'Tập quy tắc R đang trống. Hãy nhập ít nhất một quy tắc sinh.';
  } else if (!validationError && !parsed.nonTerminals.includes(startSymbol)) {
    validationError = `Ký hiệu khởi đầu "${startSymbol}" chưa xuất hiện trong tập quy tắc R.`;
  }

  const chomsky = classifyChomsky(parsed.rules, parsed.nonTerminals, parsed.terminals);
  const generatedSamples = validationError
    ? []
    : generateLanguageSamples(parsed.rules, startSymbol, parsed.nonTerminals, 8);

  const inferredLanguage = validationError
    ? {
        formulaLatex: '',
        formulaPlain: '',
        nonTerminalBreakdowns: [],
        isExactClosedForm: false,
      }
    : inferClosedFormLanguage(parsed.rules, startSymbol, parsed.nonTerminals, generatedSamples);

  const targetWord =
    input.targetString.trim() || generatedSamples[0]?.word || '';

  const foundTrace =
    !validationError && targetWord
      ? findDerivationForString(parsed.rules, startSymbol, parsed.nonTerminals, targetWord)
      : null;

  const derivationSteps: ExecutionStep<DerivationStepDetail>[] = (foundTrace ?? []).map((d) => ({
    index: d.stepNumber,
    title: d.isStart
      ? `Khởi đầu từ ${startSymbol}`
      : `Bước ${d.stepNumber}: Áp dụng ${d.appliedRule?.display ?? ''}`,
    formulaLatex: d.isStart
      ? `\\omega_0 = ${d.currentString}`
      : `\\omega_{${d.stepNumber - 1}} \\underset{${d.appliedRule?.lhs} \\to ${d.appliedRule?.rhs}}{\\models} ${d.currentString}`,
    explanation: d.isStart
      ? `Bắt đầu dẫn xuất từ ký hiệu khởi đầu ${startSymbol}.`
      : `Thay thế "${d.appliedRule?.lhs}" bằng "${d.appliedRule?.rhs}" để thu được xâu trung gian ${d.currentString}.`,
    status: d.isFinal ? 'highlight' : 'normal',
    detail: d,
  }));

  const chainText =
    foundTrace && foundTrace.length > 0
      ? `D = { ${foundTrace.map((d) => d.currentString).join(', ')} }`
      : '';

  // Challenge verification (for Mode B: Building grammar from language L)
  let challengeVerification: FormalGrammarResult['challengeVerification'] = null;
  if (input.mode === 'build') {
    const ch = BUILD_CHALLENGES.find((c) => c.id === input.buildChallengeId) ?? BUILD_CHALLENGES[0];
    const items: ChallengeCheckItem[] = [];

    if (!validationError) {
      for (const pos of ch.positiveTests) {
        const trace = findDerivationForString(parsed.rules, startSymbol, parsed.nonTerminals, pos);
        const ok = trace !== null;
        items.push({
          word: pos,
          expectedInLanguage: true,
          actualInGrammar: ok,
          passed: ok,
          reason: ok ? 'Sinh được hợp lệ' : 'Chưa sinh được xâu này (thiếu luật)',
          derivation: trace,
        });
      }

      for (const neg of ch.negativeTests) {
        const trace = findDerivationForString(parsed.rules, startSymbol, parsed.nonTerminals, neg);
        const ok = trace === null;
        items.push({
          word: neg,
          expectedInLanguage: false,
          actualInGrammar: !ok,
          passed: ok,
          reason: ok ? 'Từ chối đúng (∉ L)' : 'Sinh nhầm xâu ngoài ngôn ngữ L!',
          derivation: trace,
        });
      }
    }

    const passedCount = items.filter((i) => i.passed).length;
    challengeVerification = {
      challengeTitle: ch.title,
      targetLanguageLatex: ch.targetLanguageLatex,
      totalCount: items.length,
      passedCount,
      allPassed: items.length > 0 && passedCount === items.length,
      items,
    };
  }

  // Build Essay Writeup (matching Câu 1a & 1b exam format!)
  const sigmaText = `Σ = { ${parsed.terminals.join(', ')} }`;
  const deltaText = `Δ = { ${parsed.nonTerminals.join(', ')} }`;
  const rulesInline = `R = { ${parsed.rules.map((r) => r.display).join(', ')} }`;
  const tupleLatex = `G = \\langle \\Sigma, \\Delta, ${startSymbol}, R \\rangle`;

  const ch =
    input.mode === 'build'
      ? BUILD_CHALLENGES.find((c) => c.id === input.buildChallengeId) ?? BUILD_CHALLENGES[0]
      : null;

  const generalDerivationText =
    input.mode === 'build' && ch
      ? ch.generalDerivationText
      : chainText || 'D = { I, ... }';

  const plainLines =
    input.mode === 'analyze'
      ? [
          'BÀI TRÌNH BÀY TỰ LUẬN — PHÂN TÍCH VĂN PHẠM & TÌM NGÔN NGỮ SINH L(G)',
          '',
          '1. Xác định bộ 4 thành phần của văn phạm G = <Σ, Δ, I, R>:',
          `   - Bảng chữ cái kết thúc: ${sigmaText}`,
          `   - Tập ký hiệu chưa kết thúc: ${deltaText}, ký hiệu khởi đầu: ${startSymbol}`,
          `   - Tập quy tắc sinh: ${rulesInline}`,
          `   - Phân loại Chomsky: ${chomsky.label}`,
          '',
          '2. Phân tích quá trình sinh và tìm ngôn ngữ L(G):',
          ...inferredLanguage.nonTerminalBreakdowns.map(
            (b) => `   - Ký hiệu ${b.symbol}: ${b.explanation}`
          ),
          `   ⇒ Ngôn ngữ sinh bởi G là: ${inferredLanguage.formulaPlain}`,
          '',
          '3. Minh họa dẫn xuất đầy đủ:',
          ...(chainText ? [`   Với xâu ω = "${targetWord}", ta có: ${chainText}`] : []),
        ]
      : [
          `BÀI TRÌNH BÀY TỰ LUẬN — XÂY DỰNG VĂN PHẠM CHO ${ch?.title ?? 'NGÔN NGỮ L'}`,
          '',
          '1. Khai báo văn phạm phi ngữ cảnh G = <Σ, Δ, I, R>:',
          `   - Σ = { ${(ch?.alphabet ?? parsed.terminals).join(', ')} }`,
          `   - ${deltaText}, với ${startSymbol} ∈ Δ là ký hiệu khởi đầu`,
          `   - ${rulesInline}`,
          '',
          '2. Giải thích và kiểm chứng bằng dẫn xuất đầy đủ:',
          ...(ch?.thinkingSteps.map((s) => `   - ${s}`) ?? []),
          `   - Dẫn xuất tổng quát: ${generalDerivationText}`,
        ];

  return {
    input,
    startSymbol,
    terminals: parsed.terminals,
    nonTerminals: parsed.nonTerminals,
    rules: parsed.rules,
    chomsky,
    inferredLanguage,
    generatedSamples,
    targetDerivation: {
      found: foundTrace !== null,
      steps: derivationSteps,
      chainText,
    },
    challengeVerification,
    validationError,
    essay: {
      cleanHtmlSections: {
        tupleLatex,
        chomskyText: chomsky.label,
        languageLatex: inferredLanguage.formulaLatex,
        generalDerivationText,
        sampleDerivationText: chainText,
      },
      plainTextEssay: plainLines.join('\n'),
      roadmap:
        input.mode === 'analyze'
          ? [
              {
                step: 1,
                title: 'Liệt kê rõ bộ 4 <Σ, Δ, I, R> & phân loại Chomsky',
                detail:
                  'Tách chữ thường (Σ) và chữ hoa (Δ). Kiểm tra dạng vế trái/vế phải để kết luận Nhóm 3 (Chính quy) hay Nhóm 2 (Phi ngữ cảnh).',
              },
              {
                step: 2,
                title: 'Truy ngược từ ký hiệu cuối (nhánh không đệ quy)',
                detail:
                  'Ví dụ D → cD | ccc sinh c^k (k ≥ 3); tiếp tục thế lên B → bB | bbD sinh b^m c^k (m ≥ 2); rồi thế lên I.',
              },
              {
                step: 3,
                title: 'Chốt chính xác cận dưới của các số mũ',
                detail:
                  'Đếm kỹ số chữ cái tối thiểu ở luật dừng (ví dụ D → ccc ⇒ k ≥ 3, B → bbD ⇒ m ≥ 2, I → aB ⇒ n ≥ 1).',
              },
              {
                step: 4,
                title: 'Viết kèm 1 dẫn xuất minh họa D = {I, ..., ω}',
                detail:
                  'Trình bày một dẫn xuất đầy đủ cho xâu ngắn nhất (hoặc xâu tổng quát) để chứng minh chặt chẽ với giám khảo.',
              },
            ]
          : [
              {
                step: 1,
                title: 'Phân rã ngôn ngữ L thành các khối độc lập / đối xứng',
                detail:
                  'Khối độc lập (như c^m) dùng đệ quy tuyến tính C → cC | c; khối bằng số lượng (như a^n b^n) dùng đệ quy lồng A → aAb | ab.',
              },
              {
                step: 2,
                title: 'Ghép các khối từ ký hiệu khởi đầu I',
                detail:
                  'Nếu 2 khối đứng cạnh nhau, chỉ cần thêm luật I → A C (hoặc I → Ia | Aa).',
              },
              {
                step: 3,
                title: 'Kiểm tra xâu biên nhỏ nhất (n = 1, m = 1)',
                detail:
                  'Thay giá trị nhỏ nhất vào văn phạm xem có sinh đúng xâu biên (ví dụ abc) và KHÔNG sinh nhầm xâu thiếu ký tự (ví dụ ac, ab) hay không.',
              },
              {
                step: 4,
                title: 'Trình bày đủ 4 thành phần G = <Σ, Δ, I, R> + dẫn xuất tổng quát',
                detail:
                  'Luôn viết rõ Σ, Δ, I, R và dãy dẫn xuất D = {I, ..., a^n b^n c^m} để đạt tối đa điểm bài thi.',
              },
            ],
      pitfalls: [
        'Sai cận số mũ khi tìm L(G): ví dụ B → bbD tạo tối thiểu 2 chữ b (m ≥ 2) chứ không phải m ≥ 1; D → ccc tạo tối thiểu 3 chữ c (k ≥ 3).',
        'Nhầm văn phạm Nhóm 2 thành Nhóm 3: quy tắc dạng B → bbD hoặc D → ccc có vế phải 3 ký tự nên là Văn phạm phi ngữ cảnh (Nhóm 2), không phải chính quy chuẩn (Nhóm 3).',
        'Khi xây dựng văn phạm cho L = {aⁿ bⁿ cᵐ | n, m ≥ 1}, dùng luật A → ^ hoặc C → ^ sẽ sinh thừa xâu khi n = 0 hoặc m = 0 — phải dùng A → ab và C → c.',
      ],
    },
  };
}
