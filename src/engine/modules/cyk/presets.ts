import type { PresetDefinition } from '../../core/types';
import type { CykInput } from './engine';

export const CYK_PRESETS: readonly PresetDefinition<CykInput>[] = [
  {
    id: 'cyk-she-eats-fish',
    label: 'Ví dụ Slide: She eats a fish with a fork',
    sourceNote: 'Slide Bài 5 • Trang 44–72',
    description:
      'Ví dụ kinh điển 7 từ trong Slide Bài 5 với bảng CYK tam giác trên (0..6 × 1..7) và mũi tên truy vết từng bước.',
    input: {
      grammarText: [
        'S -> NP VP',
        'VP -> VP PP | V NP | eats',
        'PP -> P NP',
        'NP -> DT N | she',
        'V -> eats',
        'P -> with',
        'N -> fish | fork',
        'DT -> a',
      ].join('\n'),
      sentence: 'She eats a fish with a fork',
      startSymbol: 'S',
      caseSensitiveTerminals: false,
    },
  },
  {
    id: 'cyk-aaabbb',
    label: 'Ví dụ 1a: aaabbb (Hợp lệ)',
    sourceNote: 'Slide Bài 5 • Trang 33–40',
    description:
      'Ví dụ kinh điển trong Slide Bài 5: kiểm tra văn phạm sinh ngôn ngữ a^n b^n trên chuỗi "aaabbb" → S ∈ T[1, 6].',
    input: {
      grammarText: [
        'S -> A B | X B',
        'T -> A B | X B',
        'X -> A T',
        'A -> a',
        'B -> b',
      ].join('\n'),
      sentence: 'aaabbb',
      startSymbol: 'S',
      caseSensitiveTerminals: true,
    },
  },
  {
    id: 'cyk-aaabb',
    label: 'Ví dụ 1b: aaabb (Không hợp lệ)',
    sourceNote: 'Slide Bài 5 • Trang 26–32',
    description:
      'Cùng văn phạm nhưng thử với "aaabb": ô đỉnh T[1, 5] = {X} không chứa S → kết luận G không sinh ra được "aaabb".',
    input: {
      grammarText: [
        'S -> A B | X B',
        'T -> A B | X B',
        'X -> A T',
        'A -> a',
        'B -> b',
      ].join('\n'),
      sentence: 'aaabb',
      startSymbol: 'S',
      caseSensitiveTerminals: true,
    },
  },
  {
    id: 'cyk-bo-vang',
    label: 'Ví dụ 2: Bò vàng gặm cỏ non',
    sourceNote: 'Slide Bài 5 • Trang 7 & 74',
    description:
      'Phân tích cú pháp câu tiếng Việt bằng văn phạm CNF và tự động dựng cây cú pháp (NP, VP, DT, TT, DgT).',
    input: {
      grammarText: [
        'S -> NP VP',
        'NP -> DT TT',
        'VP -> DgT NP',
        'DT -> Bò | cỏ',
        'TT -> vàng | non',
        'DgT -> gặm',
      ].join('\n'),
      sentence: 'Bò vàng gặm cỏ non',
      startSymbol: 'S',
      caseSensitiveTerminals: false,
    },
  },
] as const;
