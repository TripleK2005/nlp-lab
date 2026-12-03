import type { PresetDefinition } from '../../core/types';
import type { FormalGrammarInput } from './engine';

export interface FormalGrammarPreset extends PresetDefinition<FormalGrammarInput> {
  problemStatement: string;
  givenSummary: string;
  askSummary: string;
  visualPipeline: {
    badge: string;
    ruleSnippet: string;
    meaning: string;
  }[];
}

export const FORMAL_GRAMMAR_PRESETS: readonly FormalGrammarPreset[] = [
  {
    id: 'exam-cau-1a',
    label: 'Đề thi Câu 1a: Tìm L(G) từ tập quy tắc R',
    sourceNote: 'Đề thi Câu 1a (4,0đ)',
    description:
      'Cho I → aI | aB, B → bB | bbD, D → cD | ccc. Tìm ngôn ngữ sinh L(G) và phân loại văn phạm.',
    problemStatement:
      'Cho văn phạm phi ngữ cảnh G = <Σ, Δ, I, R> với I là ký hiệu khởi đầu và tập các quy tắc R = { I → aI, I → aB, B → bB, B → bbD, D → cD, D → ccc }. Tìm ngôn ngữ sinh của G.',
    givenSummary: 'Tập 6 quy tắc biến đổi R với ký hiệu xuất phát I.',
    askSummary: 'Tìm tập hợp tất cả các xâu chữ thường L(G) có thể sinh ra từ I.',
    visualPipeline: [
      {
        badge: 'Chặng 1 (Ký hiệu I)',
        ruleSnippet: 'I → aI | aB',
        meaning: 'Lặp sinh thêm "a" bao nhiêu lần cũng được, rồi bắt buộc đổi sang B bằng "aB" ⇒ sinh aⁿ (n ≥ 1).',
      },
      {
        badge: 'Chặng 2 (Ký hiệu B)',
        ruleSnippet: 'B → bB | bbD',
        meaning: 'Lặp sinh thêm "b", rồi bắt buộc đổi sang D bằng "bbD" (ít nhất 2 chữ b) ⇒ sinh bᵐ (m ≥ 2).',
      },
      {
        badge: 'Chặng 3 (Ký hiệu D)',
        ruleSnippet: 'D → cD | ccc',
        meaning: 'Lặp sinh thêm "c", rồi dừng bằng "ccc" (ít nhất 3 chữ c) ⇒ sinh cᵏ (k ≥ 3).',
      },
    ],
    input: {
      mode: 'analyze',
      rulesText: ['I -> aI | aB', 'B -> bB | bbD', 'D -> cD | ccc'].join('\n'),
      startSymbol: 'I',
      targetString: 'aabbbcccc',
      buildChallengeId: 'an-bn-cm',
    },
  },
  {
    id: 'exam-cau-1b',
    label: 'Đề thi Câu 1b: Xây dựng G cho {aⁿ bⁿ cᵐ}',
    sourceNote: 'Đề thi Câu 1b (4,0đ)',
    description:
      'Cho ngôn ngữ L = {aⁿ bⁿ cᵐ | n, m ≥ 1} trên Σ = {a, b, c}. Xây dựng văn phạm G sao cho L(G) = L.',
    problemStatement:
      'Cho ngôn ngữ L = { aⁿ bⁿ cᵐ | n, m ≥ 1 } trên bảng chữ cái Σ = { a, b, c }. Xây dựng văn phạm phi ngữ cảnh G = <Σ, Δ, I, R> sao cho L(G) = L.',
    givenSummary: 'Mẫu ngôn ngữ L = {aⁿ bⁿ cᵐ | n, m ≥ 1} (số chữ a bằng số chữ b, sau đó là chữ c).',
    askSummary: 'Tự thiết kế tập ký hiệu phụ Δ và tập quy tắc R để sinh ra đúng L (không thiếu, không thừa).',
    visualPipeline: [
      {
        badge: 'Bước 1: Chia đôi xâu',
        ruleSnippet: 'I → A C',
        meaning: 'Xâu aⁿbⁿcᵐ gồm 2 khối độc lập: khối đầu A lo phần (aⁿbⁿ), khối sau C lo phần (cᵐ).',
      },
      {
        badge: 'Bước 2: Luật cho khối A',
        ruleSnippet: 'A → aAb | ab',
        meaning: 'Mỗi lần thêm 1 chữ a bên trái thì thêm ngay 1 chữ b bên phải để số lượng luôn bằng nhau (n ≥ 1).',
      },
      {
        badge: 'Bước 3: Luật cho khối C',
        ruleSnippet: 'C → cC | c',
        meaning: 'Sinh ít nhất 1 chữ c liên tiếp ở cuối xâu (m ≥ 1).',
      },
    ],
    input: {
      mode: 'build',
      rulesText: ['I -> A C', 'A -> a A b | a b', 'C -> c C | c'].join('\n'),
      startSymbol: 'I',
      targetString: 'aabbcc',
      buildChallengeId: 'an-bn-cm',
    },
  },
  {
    id: 'slide-an-bn',
    label: 'Slide Ví dụ 5: L(G) = {aⁿ bⁿ | n ≥ 1}',
    sourceNote: 'Slide Ngôn ngữ hình thức • Trang 24 & 37',
    description:
      'Văn phạm phi ngữ cảnh cơ bản nhất: I → aIb | ab sinh các xâu ab, aabb, aaabbb...',
    problemStatement:
      'Cho văn phạm G = <Σ, Δ, I, R> với Σ = { a, b }, Δ = { I }, R = { I → aIb, I → ab }. Tìm ngôn ngữ sinh L(G) và viết dẫn xuất đầy đủ cho xâu aaabbb.',
    givenSummary: 'Văn phạm chỉ có 1 ký hiệu trung gian I với 2 quy tắc I → aIb và I → ab.',
    askSummary: 'Xác định ngôn ngữ L(G) và viết chuỗi biến đổi D từ I ra xâu đích.',
    visualPipeline: [
      {
        badge: 'Luật lặp (đệ quy)',
        ruleSnippet: 'I → aIb',
        meaning: 'Bọc thêm 1 chữ a ở đầu và 1 chữ b ở cuối, giữ nguyên I ở giữa để tiếp tục mở rộng.',
      },
      {
        badge: 'Luật dừng (thoát)',
        ruleSnippet: 'I → ab',
        meaning: 'Thay I cuối cùng bằng "ab" để không còn chữ hoa nào nữa ⇒ tổng cộng n chữ a và n chữ b (n ≥ 1).',
      },
    ],
    input: {
      mode: 'analyze',
      rulesText: ['I -> aIb | ab'].join('\n'),
      startSymbol: 'I',
      targetString: 'aaabbb',
      buildChallengeId: 'an-bn-cm',
    },
  },
  {
    id: 'slide-mirror',
    label: 'Slide Ví dụ 8: Ảnh gương {ω ω̂ | ω ∈ {a,b}⁺}',
    sourceNote: 'Slide Ngôn ngữ hình thức • Trang 40',
    description:
      'Văn phạm sinh xâu đối xứng chẵn (I → aIa | bIb | aa | bb) như aa, bb, abba, baab.',
    problemStatement:
      'Cho văn phạm G = <Σ, Δ, I, R> với Σ = { a, b }, Δ = { I }, R = { I → aIa, I → bIb, I → aa, I → bb }. Tìm ngôn ngữ L(G) và minh họa dẫn xuất của xâu abba.',
    givenSummary: '2 luật bọc đối xứng hai đầu (aIa, bIb) và 2 luật dừng (aa, bb).',
    askSummary: 'Chứng minh G sinh ra tập xâu đối xứng chẵn {ω ω̂} và dẫn xuất xâu abba.',
    visualPipeline: [
      {
        badge: 'Luật bọc đối xứng',
        ruleSnippet: 'I → aIa | bIb',
        meaning: 'Đặt cùng một ký tự (a hoặc b) vào hai đầu đối xứng nhau.',
      },
      {
        badge: 'Luật dừng tâm đối xứng',
        ruleSnippet: 'I → aa | bb',
        meaning: 'Chốt cặp ký tự giống nhau ở chính giữa để kết thúc xâu với độ dài chẵn ≥ 2.',
      },
    ],
    input: {
      mode: 'analyze',
      rulesText: ['I -> aIa | bIb | aa | bb'].join('\n'),
      startSymbol: 'I',
      targetString: 'abba',
      buildChallengeId: 'omega-mirror',
    },
  },
] as const;
