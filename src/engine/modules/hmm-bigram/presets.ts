import type { PresetDefinition } from '../../core/types';
import type { HmmBigramInput } from './engine';

export const HMM_BIGRAM_PRESETS: readonly PresetDefinition<HmmBigramInput>[] = [
  {
    id: 'pos-02-exam',
    label: 'Đề kiểm tra POS-02: Lan cân đường',
    sourceNote: 'Đề ôn thi POS-02',
    description:
      'Đề thi chuẩn của môn học: khử nhập nhằng từ "cân" giữa Động từ (V) và Danh từ (N) bằng cách so sánh T1 = (Np, V, N) và T2 = (Np, N, N).',
    input: {
      taggedCorpusText: [
        '<s> Lan/Np cân/V đường/N </s>',
        '<s> Con/N đường/N rộng/Adj </s>',
        '<s> Lan/Np đong/V gạo/N </s>',
        '<s> Mẹ/N mua/V đường/N </s>',
        '<s> Lan/Np cân/V thịt/N </s>',
      ].join('\n'),
      querySentence: 'Lan cân đường',
      candidatesText: ['Np V N', 'Np N N'].join('\n'),
      includeEndTransition: true,
      lowercaseWords: false,
    },
  },
  {
    id: 'race-slide-4',
    label: 'Ví dụ Slide Bài 4: to race',
    sourceNote: 'Slide Bài 4 • Trang 16–19',
    description:
      'Minh họa nhập nhằng từ "race" (VB hay NN) khi đứng sau "to/TO" trong ngữ liệu tiếng Anh ngắn.',
    input: {
      taggedCorpusText: [
        '<s> Secretariat/NNP is/VBZ expected/VBN to/TO race/VB tomorrow/NN </s>',
        '<s> People/NNS continue/VBP to/TO walk/VB tomorrow/NN </s>',
        '<s> People/NNS love/VBP the/DT race/NN </s>',
        '<s> Secretariat/NNP wants/VBZ to/TO win/VB the/DT race/NN </s>',
      ].join('\n'),
      querySentence: 'Secretariat wants to race tomorrow',
      candidatesText: ['NNP VBZ TO VB NN', 'NNP VBZ TO NN NN'].join('\n'),
      includeEndTransition: false,
      lowercaseWords: false,
    },
  },
] as const;
