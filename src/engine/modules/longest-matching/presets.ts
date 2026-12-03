import type { PresetDefinition } from '../../core/types';
import type { LongestMatchingInput } from './engine';

export const LONGEST_MATCHING_PRESETS: readonly PresetDefinition<LongestMatchingInput>[] = [
  {
    id: 'de-2-sinh-vien-hoc',
    label: 'Đề 2: sinh viên học xử lý dữ liệu',
    sourceNote: 'Mẫu bài làm chuẩn (3 ảnh)',
    description:
      'Đề thi mẫu chuẩn 7 âm tiết (mốc 0..7): bảng vết 3 bước Longest Matching → [sinh viên học], [xử lý], [dữ liệu], đồ thị 11 cạnh E và 12 đường đi v0 → v7.',
    input: {
      sentence: 'sinh viên học xử lý dữ liệu',
      dictionaryText: [
        'sinh viên học',
        'sinh viên',
        'xử lý',
        'dữ liệu',
        'sinh',
        'viên',
        'học',
        'xử',
        'lý',
        'dữ',
        'liệu',
      ].join('\n'),
      direction: 'ltr',
      lowercase: true,
    },
  },
  {
    id: 'thoi-khoa-bieu',
    label: 'Thời khóa biểu đang được cập nhật',
    sourceNote: 'Slide Bài 3 • Trang 13',
    description:
      'Ví dụ Slide Bài 3 có từ ghép 3 âm tiết ("thời khóa biểu") và từ ghép 2 âm tiết ("cập nhật").',
    input: {
      sentence: 'Thời khóa biểu đang được cập nhật',
      dictionaryText: [
        'thời khóa biểu',
        'thời khóa',
        'khóa biểu',
        'cập nhật',
        'đang',
        'được',
        'thời',
        'khóa',
        'biểu',
        'cập',
        'nhật',
      ].join('\n'),
      direction: 'ltr',
      lowercase: true,
    },
  },
  {
    id: 'hoc-sinh-hoc',
    label: 'Học sinh học sinh học (Nhập nhằng)',
    sourceNote: 'Slide Bài 3 • Trang 13',
    description:
      'Minh họa nhập nhằng chồng lấn giữa chiều Trái → Phải và Phải → Trái kèm đầy đủ đồ thị cạnh & tất cả đường đi v0 → v5.',
    input: {
      sentence: 'Học sinh học sinh học',
      dictionaryText: ['học sinh', 'sinh học', 'học', 'sinh'].join('\n'),
      direction: 'ltr',
      lowercase: true,
    },
  },
] as const;
