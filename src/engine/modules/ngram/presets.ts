import type { PresetDefinition } from '../../core/types';
import type { NgramInput } from './engine';

export const NGRAM_PRESETS: readonly PresetDefinition<NgramInput>[] = [
  {
    id: 'sam-slide',
    label: 'Ví dụ 1: I am Sam',
    sourceNote: 'Slide Bài 2 • Trang 7',
    description:
      'Ngữ liệu kinh điển trong slide Bài 2 để kiểm chứng xác suất Bigram MLE: P(I|<s>) = 2/3, P(am|I) = 2/3, P(</s>|Sam) = 1/2.',
    input: {
      corpusText: ['I am Sam', 'Sam I am', 'I do not like green eggs and ham'].join('\n'),
      querySentence: 'I am Sam',
      n: 2,
      lowercase: false,
      stripPunctuation: true,
      addBoundaryTokens: true,
    },
  },
  {
    id: 'vietnamese-weather',
    label: 'Ví dụ Tiếng Việt',
    sourceNote: 'Slide Bài 2 • Trang 2',
    description:
      'So sánh câu đúng ngữ pháp tiếng Việt ("hôm nay trời đẹp") và câu đảo thứ tự từ ("trời đẹp nay hôm").',
    input: {
      corpusText: [
        'hôm nay trời đẹp',
        'hôm nay trời rất đẹp',
        'ngày mai trời đẹp',
        'hôm nay tôi đi học',
        'hôm nay trời đẹp quá',
      ].join('\n'),
      querySentence: 'hôm nay trời đẹp',
      n: 2,
      lowercase: true,
      stripPunctuation: true,
      addBoundaryTokens: true,
    },
  },
  {
    id: 'trigram-restaurant',
    label: 'Ví dụ Trigram: Đặt món',
    sourceNote: 'Mở rộng từ Slide Bài 2 • Trang 8',
    description:
      'Ngữ liệu có lặp ngữ cảnh 2 từ giúp quan sát trực quan cách mô hình Trigram tính P(wi | wi-2, wi-1).',
    input: {
      corpusText: [
        'I want to eat Chinese food',
        'I want to eat Vietnamese food',
        'I want to eat English food',
        'I want to eat food',
        'you want to eat Chinese food',
      ].join('\n'),
      querySentence: 'I want to eat Chinese food',
      n: 3,
      lowercase: false,
      stripPunctuation: true,
      addBoundaryTokens: true,
    },
  },
] as const;
