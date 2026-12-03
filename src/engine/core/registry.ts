import type { AlgorithmModuleMeta, ModuleId } from './types';

export const ALGORITHM_MODULES: readonly AlgorithmModuleMeta[] = [
  {
    id: 'ngram',
    phase: 1,
    code: 'PHASE 01 • BÀI 2',
    chapter: 'Bài 2: Mô hình ngôn ngữ',
    name: 'Mô hình ngôn ngữ N-gram',
    shortName: 'Unigram / Bigram / Trigram',
    subtitle: 'Tính xác suất câu theo ước lượng hợp lý cực đại (MLE)',
    description:
      'Xây dựng bảng tần suất, ma trận xác suất và mô phỏng từng bước tính P(W) cho mô hình Unigram, Bigram và Trigram.',
    icon: 'functions',
    status: 'active',
    theme: {
      label: 'Navy & Gold',
      primary: '#0D1B4E',
      accent: '#FDB712',
      canvas: '#F4EDE0',
    },
  },
  {
    id: 'longest-matching',
    phase: 2,
    code: 'PHASE 02 • BÀI 3',
    chapter: 'Bài 3: Tách từ',
    name: 'Tách từ Longest Matching',
    shortName: 'Longest Matching',
    subtitle: 'So khớp từ dài nhất dựa trên từ điển',
    description:
      'Mô phỏng thuật toán tham lam quét chuỗi âm tiết, đối chiếu từ điển để xác định ranh giới từ tiếng Việt.',
    icon: 'content_cut',
    status: 'active',
    theme: {
      label: 'Forest & Chartreuse',
      primary: '#123D2B',
      accent: '#C7E835',
      canvas: '#EAF0E6',
    },
  },
  {
    id: 'hmm-bigram',
    phase: 3,
    code: 'PHASE 03 • BÀI 4',
    chapter: 'Bài 4: Gán nhãn từ loại',
    name: 'Gán nhãn từ loại HMM Bigram',
    shortName: 'HMM Bigram',
    subtitle: 'Mô hình Markov ẩn cho bài toán POS Tagging',
    description:
      'Tính xác suất chuyển tiếp P(ti | ti-1), xác suất phát xạ P(wi | ti) và so sánh các phương án gán nhãn P(T, W).',
    icon: 'label',
    status: 'active',
    theme: {
      label: 'Burgundy & Apricot',
      primary: '#5E1426',
      accent: '#FFAD42',
      canvas: '#F4EAE7',
    },
  },
  {
    id: 'cyk',
    phase: 4,
    code: 'PHASE 04 • BÀI 5',
    chapter: 'Bài 5: Phân tích cú pháp',
    name: 'Phân tích cú pháp CYK',
    shortName: 'Thuật toán CYK',
    subtitle: 'Quy hoạch động Bottom-Up với văn phạm dạng chuẩn Chomsky',
    description:
      'Xây dựng bảng tam giác T[i, j] từng bước theo độ dài chuỗi con và dựng cây cú pháp khi câu hợp lệ.',
    icon: 'account_tree',
    status: 'active',
    theme: {
      label: 'Teal & Terracotta',
      primary: '#0D3B4C',
      accent: '#F4A261',
      canvas: '#E8F0F2',
    },
  },
  {
    id: 'formal-grammar',
    phase: 5,
    code: 'PHASE 05 • NGÔN NGỮ HÌNH THỨC',
    chapter: 'Nền tảng: Văn phạm & Chomsky',
    name: 'Văn phạm & Ngôn ngữ hình thức',
    shortName: 'Văn phạm L(G) & Chomsky',
    subtitle: 'Tìm ngôn ngữ sinh L(G), dẫn xuất D và xây dựng văn phạm CFG',
    description:
      'Phân tích văn phạm G = <Σ, Δ, I, R>, phân loại Chomsky (0–3), tìm L(G), mô phỏng dẫn xuất từng bước và luyện tập xây dựng văn phạm từ L.',
    icon: 'schema',
    status: 'active',
    theme: {
      label: 'Espresso & Ochre',
      primary: '#3B2314',
      accent: '#E09F3E',
      canvas: '#F5EFEA',
    },
  },
] as const;

export function getModuleMeta(id: ModuleId): AlgorithmModuleMeta {
  const found = ALGORITHM_MODULES.find((m) => m.id === id);
  if (!found) {
    throw new Error(`Unknown algorithm module: ${id}`);
  }
  return found;
}
