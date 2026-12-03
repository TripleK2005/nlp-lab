import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { EssayTabsShell } from '../../components/shared/EssayTabsShell';
import { FormulaBlock } from '../../components/shared/FormulaBlock';
import { Icon } from '../../components/shared/Icon';
import { StepPlayer } from '../../components/shared/StepPlayer';
import {
  BUILD_CHALLENGES,
  runFormalGrammar,
} from '../../engine/modules/formal-grammar/engine';
import type {
  ChomskyGroup,
  FormalGrammarInput,
  FormalGrammarMode,
} from '../../engine/modules/formal-grammar/engine';
import { FORMAL_GRAMMAR_PRESETS } from '../../engine/modules/formal-grammar/presets';

type KnowledgeTab = 'symbols' | 'patterns' | 'chomsky';

const GOLDEN_PATTERNS = [
  {
    code: 'MẪU 01',
    title: 'Lặp một chữ cái tối thiểu k lần',
    rules: 'D → cD | ccc',
    languageLatex: '\\{ c^k \\mid k \\ge 3 \\}',
    howToRead:
      'Luật "D → cD" cho phép thêm bao nhiêu chữ c cũng được; luật dừng "D → ccc" ép cuối cùng phải có tối thiểu 3 chữ c.',
  },
  {
    code: 'MẪU 02',
    title: 'Nối tiếp nhiều chặng (tuyến tính)',
    rules: 'I → aI | aB ;  B → bB | bb',
    languageLatex: '\\{ a^n b^m \\mid n \\ge 1,\\; m \\ge 2 \\}',
    howToRead:
      'Xong chặng chữ "a" (ít nhất 1 chữ) thì chuyển qua ký hiệu B để sinh tiếp chặng chữ "b" (ít nhất 2 chữ).',
  },
  {
    code: 'MẪU 03',
    title: 'Hai chữ cái có số lượng bằng nhau',
    rules: 'A → aAb | ab',
    languageLatex: '\\{ a^n b^n \\mid n \\ge 1 \\}',
    howToRead:
      'Mỗi lần gọi lại A, ta bọc đồng thời 1 chữ "a" ở trái và 1 chữ "b" ở phải nên số lượng a và b luôn khớp nhau 1–1.',
  },
  {
    code: 'MẪU 04',
    title: 'Ghép 2 khối độc lập cạnh nhau',
    rules: 'I → A C  (A lo aⁿbⁿ, C lo cᵐ)',
    languageLatex: '\\{ a^n b^n c^m \\mid n, m \\ge 1 \\}',
    howToRead:
      'Khi đề yêu cầu nhiều phần độc lập (aⁿbⁿ không liên quan tới số mũ m của cᵐ), tách thành 2 biến A, C riêng rồi nối bằng I → AC.',
  },
] as const;

const CHOMSKY_ROWS: {
  group: ChomskyGroup;
  name: string;
  ruleForm: string;
  easyCheck: string;
  example: string;
}[] = [
  {
    group: 3,
    name: 'Nhóm 3 — Chính quy (VPCQ)',
    ruleForm: 'A → aB | a  (hoặc A → Ba | a)',
    easyCheck: 'Vế trái 1 chữ HOA; vế phải tối đa 1 chữ thường + 1 chữ HOA.',
    example: 'I → aI | aB, B → bB | b',
  },
  {
    group: 2,
    name: 'Nhóm 2 — Phi ngữ cảnh (VPPNC)',
    ruleForm: 'A → θ  (A ∈ Δ, θ bất kỳ)',
    easyCheck: 'Vế trái luôn CHỈ CÓ ĐÚNG 1 chữ HOA; vế phải viết gì cũng được (dài ≥ 3 hoặc đối xứng aAb).',
    example: 'I → aIb | ab ;  B → bbD',
  },
  {
    group: 1,
    name: 'Nhóm 1 — Cảm ngữ cảnh (VPCNC)',
    ruleForm: 'α → β  với |α| ≤ |β|',
    easyCheck: 'Vế trái có thể gồm nhiều ký tự (như Ab → bA), nhưng độ dài vế phải không ngắn hơn vế trái.',
    example: 'Ab → bA, Ac → Bbc',
  },
  {
    group: 0,
    name: 'Nhóm 0 — Ngữ cấu (VPNC)',
    ruleForm: 'α → β  (tự do, α khác rỗng)',
    easyCheck: 'Tổng quát nhất: vế trái nhiều ký tự và có thể rút ngắn độ dài ở vế phải.',
    example: 'aBb → c',
  },
];

export function FormalGrammarPage() {
  const [input, setInput] = useState<FormalGrammarInput>(FORMAL_GRAMMAR_PRESETS[0].input);
  const [activePresetId, setActivePresetId] = useState<string | null>(
    FORMAL_GRAMMAR_PRESETS[0].id
  );
  const [knowledgeTab, setKnowledgeTab] = useState<KnowledgeTab>('symbols');
  const [currentStep, setCurrentStep] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [allExpanded, setAllExpanded] = useState(false);
  const accordionRef = useRef<HTMLDivElement>(null);
  const kBaseId = useId();

  const result = useMemo(() => runFormalGrammar(input), [input]);

  const activePreset = useMemo(
    () => FORMAL_GRAMMAR_PRESETS.find((p) => p.id === activePresetId) ?? null,
    [activePresetId]
  );

  useEffect(() => {
    setCurrentStep(0);
    setIsPlaying(false);
  }, [
    input.mode,
    input.rulesText,
    input.startSymbol,
    input.targetString,
    input.buildChallengeId,
  ]);

  useEffect(() => {
    if (!isPlaying || result.targetDerivation.steps.length === 0) return;
    const timer = window.setInterval(() => {
      setCurrentStep((prev) => {
        if (prev >= result.targetDerivation.steps.length - 1) {
          setIsPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 950);
    return () => window.clearInterval(timer);
  }, [isPlaying, result.targetDerivation.steps.length]);

  const syncExpandState = useCallback(() => {
    const container = accordionRef.current;
    if (!container) return;
    const items = Array.from(container.querySelectorAll<HTMLDetailsElement>(':scope > details'));
    setAllExpanded(items.length > 0 && items.every((d) => d.open));
  }, []);

  useEffect(() => {
    const frame = window.requestAnimationFrame(syncExpandState);
    return () => window.cancelAnimationFrame(frame);
  }, [result, syncExpandState]);

  const handleToggleAll = () => {
    const container = accordionRef.current;
    if (!container) return;
    const items = Array.from(container.querySelectorAll<HTMLDetailsElement>(':scope > details'));
    const next = !allExpanded;
    items.forEach((d) => {
      d.open = next;
    });
    setAllExpanded(next);
  };

  const handleSelectPreset = (id: string) => {
    const found = FORMAL_GRAMMAR_PRESETS.find((p) => p.id === id);
    if (!found) return;
    setActivePresetId(found.id);
    setInput({ ...found.input });
  };

  const updateInput = <K extends keyof FormalGrammarInput>(
    key: K,
    value: FormalGrammarInput[K]
  ) => {
    setActivePresetId(null);
    setInput((prev) => ({ ...prev, [key]: value }));
  };

  const handleSelectChallenge = (challengeId: string) => {
    const ch = BUILD_CHALLENGES.find((c) => c.id === challengeId);
    if (!ch) return;
    setActivePresetId(null);
    setInput((prev) => ({
      ...prev,
      mode: 'build',
      buildChallengeId: ch.id,
      rulesText: ch.referenceRulesText,
      startSymbol: 'I',
      targetString: ch.positiveTests[1] ?? ch.positiveTests[0] ?? '',
    }));
  };

  const handleStartSimulation = () => {
    setCurrentStep(0);
    if (result.targetDerivation.steps.length > 1) {
      setIsPlaying(true);
    }
    document.getElementById('fg-trace')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const activeChallenge =
    BUILD_CHALLENGES.find((c) => c.id === input.buildChallengeId) ?? BUILD_CHALLENGES[0];

  const steps = result.targetDerivation.steps;
  const safeIdx = steps.length > 0 ? Math.min(currentStep, steps.length - 1) : 0;
  const activeStep = steps[safeIdx] ?? null;

  // Dynamic symbol decoder linked live to the current grammar so symbols feel concrete!
  const symbolCards = useMemo(
    () => [
      {
        symbol: 'G',
        name: 'Văn phạm (Grammar)',
        plainMeaning:
          'Tên gọi chung của cả "cỗ máy sinh chuỗi", luôn được đóng gói đủ 4 thành phần G = <Σ, Δ, I, R>.',
        liveValue: `G = <Σ, Δ, ${result.startSymbol}, R>`,
      },
      {
        symbol: 'Σ',
        name: 'Bảng chữ cái kết thúc (Sigma)',
        plainMeaning:
          'Các chữ cái THẬT (chữ thường) xuất hiện trong xâu kết quả cuối cùng — không thể thay thế tiếp được nữa.',
        liveValue:
          result.terminals.length > 0 ? `Σ = { ${result.terminals.join(', ')} }` : 'Σ = ∅',
      },
      {
        symbol: 'Δ',
        name: 'Tập ký hiệu chưa kết thúc (Delta)',
        plainMeaning:
          'Các biến trung gian (chữ HOA) đóng vai trò "chỗ giữ chỗ" cần tiếp tục thay thế theo luật cho đến khi biến mất hết.',
        liveValue:
          result.nonTerminals.length > 0 ? `Δ = { ${result.nonTerminals.join(', ')} }` : 'Δ = ∅',
      },
      {
        symbol: 'I',
        name: 'Ký hiệu khởi đầu (Initial / Start)',
        plainMeaning:
          'Điểm xuất phát bắt buộc của mọi quá trình sinh chuỗi (nằm trong Δ). Đề bài thường đặt là I hoặc S.',
        liveValue: `Bắt đầu từ: ${result.startSymbol} ∈ Δ`,
      },
      {
        symbol: 'R',
        name: 'Tập quy tắc sinh (Rules)',
        plainMeaning:
          'Danh sách các phép thay thế "vế trái → vế phải" cho phép bạn đổi biến tạm thành chữ thật hoặc biến tạm khác.',
        liveValue: `Gồm ${result.rules.length} luật: ${result.rules
          .slice(0, 3)
          .map((r) => r.display)
          .join(', ')}${result.rules.length > 3 ? ', ...' : ''}`,
      },
      {
        symbol: 'D',
        name: 'Dẫn xuất (Derivation)',
        plainMeaning:
          'Lịch sử ghi lại từng bước biến đổi từ I cho tới khi chỉ còn toàn chữ thường (dùng dấu ╞ nghĩa là "suy ra trực tiếp").',
        liveValue: result.targetDerivation.chainText || 'D = { I, ω₁, ..., ωₖ }',
      },
      {
        symbol: 'L(G)',
        name: 'Ngôn ngữ sinh bởi G',
        plainMeaning:
          'Tập hợp TẤT CẢ các xâu chữ thường (∈ Σ*) có thể tạo ra từ I bằng cách áp dụng các quy tắc trong R.',
        liveValue: result.inferredLanguage.formulaPlain || 'L(G) = { ω ∈ Σ* | I ╞* ω }',
      },
      {
        symbol: '^ (ε)',
        name: 'Xâu rỗng (Empty string)',
        plainMeaning:
          'Xâu có độ dài bằng 0 (không chứa ký tự nào). Trong slide môn học thường ký hiệu là dấu ^ thay vì ε.',
        liveValue: 'Độ dài |^| = 0 (xóa biến tạm)',
      },
    ],
    [result]
  );

  // Build dynamic problem statement & visual pipeline even if user edits custom rules
  const currentProblemStatement = useMemo(() => {
    if (activePreset) return activePreset.problemStatement;
    if (input.mode === 'build') {
      return `Cho ngôn ngữ ${activeChallenge.title} trên bảng chữ cái Σ = { ${activeChallenge.alphabet.join(', ')} }. Hãy xây dựng văn phạm phi ngữ cảnh G = <Σ, Δ, I, R> sao cho L(G) = L.`;
    }
    return `Cho văn phạm G = <Σ, Δ, ${result.startSymbol}, R> với tập quy tắc R = { ${result.rules
      .map((r) => r.display)
      .join(', ')} }. Hãy phân loại văn phạm và tìm ngôn ngữ sinh L(G).`;
  }, [activePreset, input.mode, activeChallenge, result.startSymbol, result.rules]);

  const currentPipeline = useMemo(() => {
    if (activePreset) return activePreset.visualPipeline;
    if (input.mode === 'build') {
      return activeChallenge.thinkingSteps.map((step, i) => ({
        badge: `Bước ${i + 1}`,
        ruleSnippet: i === activeChallenge.thinkingSteps.length - 1 ? 'Kiểm chứng' : 'Tách khối',
        meaning: step,
      }));
    }
    if (result.inferredLanguage.nonTerminalBreakdowns.length > 0) {
      return result.inferredLanguage.nonTerminalBreakdowns.map((b, i) => ({
        badge: `Phân tích ${i + 1} (${b.symbol})`,
        ruleSnippet: b.symbol,
        meaning: b.explanation,
      }));
    }
    return [];
  }, [activePreset, input.mode, activeChallenge, result.inferredLanguage.nonTerminalBreakdowns]);

  return (
    <div className="space-y-6">
      {/* Asymmetric 7/5 Hero */}
      <section className="nb-card-strong p-5 sm:p-7">
        <div className="mb-4 flex items-center justify-between gap-2 flex-wrap">
          <span className="nb-tape font-stamp text-[11px] font-bold uppercase tracking-wider px-3 py-1 rounded text-[var(--navy)] inline-block">
            PHASE 05 • NGÔN NGỮ HÌNH THỨC &amp; VĂN PHẠM
          </span>
          <span className="font-stamp text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
            Hiểu ký hiệu G, Σ, Δ, I, R, D • Làm trọn vẹn Câu 1a &amp; 1b
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 space-y-4">
            <h1 className="text-[28px] sm:text-[34px] font-black leading-[1.12] tracking-[-0.02em] text-[var(--navy)]">
              Văn phạm &amp; Ngôn ngữ hình thức dễ hiểu từ gốc
            </h1>
            <p className="text-sm sm:text-base leading-relaxed max-w-[62ch] text-[var(--text-muted)]">
              Đừng để các ký hiệu Hy Lạp như <strong>Σ, Δ, I, R, D</strong> làm rối: phần này giải
              mã ý nghĩa từng ký hiệu gắn trực tiếp với đề bài thật, vẽ sơ đồ cách làm từng chặng và
              cho chạy thử từng bước sinh xâu.
            </p>
            <div className="pt-1 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleStartSimulation}
                disabled={Boolean(result.validationError) || !result.targetDerivation.found}
                className="nb-btn nb-btn-primary w-full sm:w-auto"
              >
                <Icon name="play_circle" size={20} />
                <span>Chạy dẫn xuất D từng bước</span>
              </button>
              <a
                href="#fg-knowledge"
                className="inline-flex items-center gap-1.5 text-sm font-bold text-[var(--navy)] underline underline-offset-4 hover:opacity-80 px-1 py-2"
              >
                <Icon name="menu_book" size={18} />
                <span>Xem bảng giải mã ký hiệu</span>
              </a>
              {!result.validationError && (
                <a
                  href="#essay-solution"
                  className="inline-flex items-center gap-1.5 text-sm font-bold text-[var(--navy)] underline underline-offset-4 hover:opacity-80 px-1 py-2"
                >
                  <Icon name="article" size={18} />
                  <span>Bài giải tự luận</span>
                </a>
              )}
            </div>
          </div>

          <div className="lg:col-span-5 grid grid-cols-2 gap-3">
            <div className="p-4 rounded-xl border-2 bg-[var(--surface)] border-[var(--ink)]">
              <div className="font-stamp text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                Phân loại Chomsky
              </div>
              <div className="font-stamp text-xl sm:text-2xl font-black text-[var(--navy)] mt-1">
                {result.validationError ? '—' : result.chomsky.shortLabel}
              </div>
            </div>

            <div className="p-4 rounded-xl border-2 bg-[var(--surface)] border-[var(--ink)]">
              <div className="font-stamp text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                Quy tắc |R| / Biến |Δ|
              </div>
              <div className="font-stamp text-2xl sm:text-3xl font-black tabular-nums text-[var(--navy)] mt-1">
                {result.rules.length}
                <span className="text-base font-bold text-[var(--text-quiet)]">
                  {' '}
                  / {result.nonTerminals.length}
                </span>
              </div>
            </div>

            <div
              className="col-span-2 p-4 rounded-xl border-2"
              style={{
                backgroundColor: 'var(--navy)',
                borderColor: 'var(--deep-navy)',
                boxShadow: '3px 3px 0 var(--accent)',
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-stamp text-[11px] font-bold uppercase tracking-wider text-[var(--accent)]">
                  {input.mode === 'analyze'
                    ? result.inferredLanguage.isExactClosedForm
                      ? 'Kết quả ngôn ngữ sinh L(G)'
                      : 'Các xâu ngắn nhất sinh bởi G'
                    : `Kiểm thử xây dựng G cho ${activeChallenge.title}`}
                </span>
                {input.mode === 'build' && result.challengeVerification && (
                  <span
                    className="font-stamp text-[10px] font-bold uppercase px-2 py-0.5 rounded"
                    style={{
                      backgroundColor: result.challengeVerification.allPassed
                        ? 'var(--success)'
                        : 'var(--danger)',
                      color: '#FFFFFF',
                    }}
                  >
                    {result.challengeVerification.passedCount}/
                    {result.challengeVerification.totalCount} ĐẠT
                  </span>
                )}
              </div>

              <div className="text-white mt-1.5 overflow-x-auto">
                {result.validationError ? (
                  <span className="font-stamp text-base font-bold">Kiểm tra lại quy tắc R</span>
                ) : (
                  <FormulaBlock
                    latex={`\\small ${
                      input.mode === 'analyze'
                        ? result.inferredLanguage.formulaLatex
                        : activeChallenge.targetLanguageLatex
                    }`}
                  />
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          SECTION 1: TỔNG HỢP KIẾN THỨC CẦN NẮM BẮT (Giải mã ký hiệu + 4 mẫu + Chomsky)
         ===================================================================== */}
      <section
        id="fg-knowledge"
        className="nb-card p-5 sm:p-6 space-y-5"
        aria-labelledby="fg-knowledge-h"
      >
        <div className="space-y-4">
          <div className="space-y-1">
            <span
              className="font-stamp text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 rounded border inline-block"
              style={{
                backgroundColor: 'var(--accent)',
                color: 'var(--navy)',
                borderColor: 'var(--ink)',
              }}
            >
              TỔNG HỢP KIẾN THỨC NỀN CẦN NẮM BẮT
            </span>
            <h2 id="fg-knowledge-h" className="text-xl font-extrabold text-[var(--navy)]">
              Giải mã ký hiệu G, Σ, Δ, I, R, D &amp; Mẹo làm bài thi
            </h2>
            <p className="text-sm text-[var(--text-muted)] max-w-[68ch]">
              Hãy hình dung văn phạm <strong>G</strong> như một <strong>cỗ máy ghép chữ</strong>:
              xuất phát từ nút bấm <strong>I</strong>, dùng luật <strong>R</strong> để đổi các{' '}
              <strong>chữ HOA tạm thời (Δ)</strong> thành <strong>chữ thường thật (Σ)</strong>.
              Lịch sử các bước đổi gọi là <strong>dẫn xuất D</strong>, còn tập tất cả xâu thu được
              gọi là <strong>ngôn ngữ L(G)</strong>.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Các mục kiến thức nền Ngôn ngữ hình thức"
            className="nb-tablist pb-1"
          >
            {(
              [
                { id: 'symbols', icon: 'dictionary', label: '1. Giải mã ký hiệu (G, Σ, Δ, I, R, D)' },
                { id: 'patterns', icon: 'lightbulb', label: '2. 4 Khuôn mẫu luật đi thi' },
                { id: 'chomsky', icon: 'layers', label: '3. Bảng 4 nhóm Chomsky' },
              ] as { id: KnowledgeTab; icon: string; label: string }[]
            ).map((tab) => {
              const isSelected = knowledgeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  id={`${kBaseId}-${tab.id}`}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setKnowledgeTab(tab.id)}
                  className="nb-tab nb-focus"
                >
                  <Icon
                    name={tab.icon}
                    size={18}
                    className={isSelected ? 'text-[var(--accent)]' : 'text-[var(--navy)]'}
                  />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Knowledge Tab 1: Symbol Decoder linked LIVE to the current grammar */}
        {knowledgeTab === 'symbols' && (
          <div
            role="tabpanel"
            aria-labelledby={`${kBaseId}-symbols`}
            className="grid grid-cols-1 md:grid-cols-2 gap-3"
          >
            {symbolCards.map((item) => (
              <div
                key={item.symbol}
                className="p-4 rounded-xl border-2 bg-[var(--surface)] border-[var(--ink)] flex items-start gap-3.5"
                style={{ boxShadow: 'var(--shadow-sm)' }}
              >
                <span
                  className="font-stamp text-lg font-black min-w-[46px] h-11 px-2 rounded-lg border-2 flex items-center justify-center shrink-0"
                  style={{
                    backgroundColor: 'var(--navy)',
                    color: 'var(--accent)',
                    borderColor: 'var(--deep-navy)',
                  }}
                >
                  {item.symbol}
                </span>
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="text-sm font-extrabold text-[var(--navy)]">{item.name}</div>
                  <p className="text-xs text-[var(--text)] leading-relaxed">{item.plainMeaning}</p>
                  <div className="p-2 rounded-lg border bg-[var(--shell)] border-[var(--border-subtle)] font-stamp text-xs font-bold text-[var(--navy)] break-words">
                    Trong bài này: {item.liveValue}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Knowledge Tab 2: 4 Golden Exam Patterns */}
        {knowledgeTab === 'patterns' && (
          <div
            role="tabpanel"
            aria-labelledby={`${kBaseId}-patterns`}
            className="grid grid-cols-1 md:grid-cols-2 gap-3.5"
          >
            {GOLDEN_PATTERNS.map((pat) => (
              <div
                key={pat.code}
                className="p-4 rounded-xl border-2 bg-[var(--surface)] border-[var(--ink)] space-y-2.5"
                style={{ boxShadow: 'var(--shadow-sm)' }}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-stamp text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-[var(--accent)] text-[var(--navy)] border border-[var(--ink)]">
                    {pat.code}
                  </span>
                  <span className="text-sm font-extrabold text-[var(--navy)]">{pat.title}</span>
                </div>
                <div className="p-3 rounded-lg border bg-[var(--paper)] border-[var(--border-subtle)] space-y-1">
                  <div className="font-stamp text-xs font-bold text-[var(--navy)]">
                    Quy tắc: {pat.rules}
                  </div>
                  <FormulaBlock latex={`\\small \\Longrightarrow\\; L = ${pat.languageLatex}`} />
                </div>
                <p className="text-xs text-[var(--text-muted)] leading-relaxed">{pat.howToRead}</p>
              </div>
            ))}
          </div>
        )}

        {/* Knowledge Tab 3: Chomsky 0-3 Table (auto-highlighting current grammar's group!) */}
        {knowledgeTab === 'chomsky' && (
          <div role="tabpanel" aria-labelledby={`${kBaseId}-chomsky`} className="space-y-3">
            <p className="text-xs font-semibold text-[var(--text-muted)]">
              Quan hệ bao hàm: <strong>Nhóm 3 ⊂ Nhóm 2 ⊂ Nhóm 1 ⊂ Nhóm 0</strong> (Nhóm 3 chặt
              nhất, Nhóm 0 rộng nhất). Khi phân loại, ta luôn chọn nhóm có số <strong>lớn nhất</strong>{' '}
              mà tất cả quy tắc đều thỏa mãn.
            </p>
            <div className="overflow-x-auto rounded-xl border-2 border-[var(--ink)] bg-[var(--surface)]">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className="border-b-2 border-[var(--ink)] bg-[var(--canvas)] font-stamp text-xs uppercase text-[var(--navy)]">
                    <th className="py-3 px-3.5">Nhóm Chomsky</th>
                    <th className="py-3 px-3.5">Dạng quy tắc</th>
                    <th className="py-3 px-3.5">Cách nhận biết nhanh</th>
                    <th className="py-3 px-3.5">Ví dụ</th>
                  </tr>
                </thead>
                <tbody>
                  {CHOMSKY_ROWS.map((row) => {
                    const isCurrent = !result.validationError && result.chomsky.group === row.group;
                    return (
                      <tr
                        key={row.group}
                        className="border-b last:border-b-0 border-[var(--border-subtle)]"
                        style={{
                          backgroundColor: isCurrent ? 'var(--warning-cream)' : 'var(--surface)',
                        }}
                      >
                        <td className="py-3 px-3.5 font-extrabold text-[var(--navy)] whitespace-nowrap">
                          <div className="flex flex-col gap-1">
                            <span>{row.name}</span>
                            {isCurrent && (
                              <span className="font-stamp text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-[var(--navy)] text-[var(--accent)] w-fit">
                                ĐANG KHỚP BÀI NÀY
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-3.5 font-stamp font-bold text-[var(--navy)] whitespace-nowrap">
                          {row.ruleForm}
                        </td>
                        <td className="py-3 px-3.5 text-[var(--text)] leading-relaxed">
                          {row.easyCheck}
                        </td>
                        <td className="py-3 px-3.5 font-stamp text-xs text-[var(--text-muted)] whitespace-nowrap">
                          {row.example}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>

      {/* =====================================================================
          SECTION 2: ĐỀ BÀI HOÀN CHỈNH + SƠ ĐỒ TƯ DUY CÁCH LÀM
         ===================================================================== */}
      <section className="nb-card p-5 sm:p-6 space-y-5" aria-labelledby="fg-problem-h">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <span
              className="font-stamp text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 rounded border inline-block mb-1"
              style={{
                backgroundColor: 'var(--accent)',
                color: 'var(--navy)',
                borderColor: 'var(--ink)',
              }}
            >
              ĐỀ BÀI &amp; HƯỚNG TƯ DUY CÁCH LÀM
            </span>
            <h2 id="fg-problem-h" className="text-xl font-extrabold text-[var(--navy)]">
              Chọn đề mẫu &amp; Quan sát cách giải từng chặng
            </h2>
          </div>

          <div
            className="inline-flex rounded-xl border-2 border-[var(--ink)] overflow-hidden bg-[var(--surface)] self-start md:self-auto"
            role="radiogroup"
            aria-label="Chọn dạng bài văn phạm"
          >
            {(
              [
                { value: 'analyze', label: 'Dạng A: Cho G → Tìm L(G)' },
                { value: 'build', label: 'Dạng B: Cho L → Xây dựng G' },
              ] as { value: FormalGrammarMode; label: string }[]
            ).map((m, idx) => {
              const isSelected = input.mode === m.value;
              return (
                <button
                  key={m.value}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  onClick={() => updateInput('mode', m.value)}
                  className={`min-h-[42px] px-3.5 text-xs sm:text-sm font-extrabold cursor-pointer transition-colors ${
                    idx > 0 ? 'border-l-2 border-[var(--ink)]' : ''
                  }`}
                  style={{
                    backgroundColor: isSelected ? 'var(--navy)' : 'var(--surface)',
                    color: isSelected ? '#FFFFFF' : 'var(--navy)',
                  }}
                >
                  {m.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Presets */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
          {FORMAL_GRAMMAR_PRESETS.map((preset) => {
            const isSelected = activePresetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleSelectPreset(preset.id)}
                className="nb-focus text-left p-3.5 rounded-xl border-2 cursor-pointer transition-all space-y-1.5"
                style={{
                  backgroundColor: isSelected ? 'var(--shell)' : 'var(--surface)',
                  borderColor: isSelected ? 'var(--navy)' : 'var(--ink)',
                  boxShadow: isSelected ? '3px 3px 0 var(--accent)' : 'var(--shadow-sm)',
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-stamp text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded border border-[var(--ink)] bg-[var(--canvas)] text-[var(--navy)]">
                    {preset.sourceNote}
                  </span>
                  {isSelected && <Icon name="check_circle" size={18} className="text-[var(--navy)]" />}
                </div>
                <div className="font-extrabold text-sm text-[var(--navy)]">{preset.label}</div>
                <p className="text-xs text-[var(--text-muted)] leading-snug">{preset.description}</p>
              </button>
            );
          })}
        </div>

        {/* Full Exam Question Card + Given/Ask Breakdown */}
        <div
          className="p-5 rounded-2xl border-2 space-y-4"
          style={{
            backgroundColor: 'var(--surface)',
            borderColor: 'var(--ink)',
            boxShadow: 'var(--shadow-md)',
          }}
        >
          <div className="space-y-1.5">
            <span className="font-stamp text-xs font-bold uppercase tracking-wider px-2.5 py-0.5 rounded bg-[var(--navy)] text-[var(--accent)] inline-block">
              ĐỀ BÀI ĐANG XÉT
            </span>
            <p className="text-sm sm:text-base font-bold text-[var(--navy)] leading-relaxed">
              {currentProblemStatement}
            </p>
          </div>

          {activePreset && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="p-3.5 rounded-xl border bg-[var(--shell)] border-[var(--border-subtle)] space-y-1">
                <div className="font-stamp text-[11px] font-bold uppercase text-[var(--text-muted)]">
                  Đề bài cho gì?
                </div>
                <p className="text-sm font-semibold text-[var(--text)]">{activePreset.givenSummary}</p>
              </div>
              <div className="p-3.5 rounded-xl border bg-[var(--warning-cream)] border-[var(--ink)] space-y-1">
                <div className="font-stamp text-[11px] font-bold uppercase text-[var(--navy)]">
                  Đề bài yêu cầu gì?
                </div>
                <p className="text-sm font-bold text-[var(--navy)]">{activePreset.askSummary}</p>
              </div>
            </div>
          )}

          {/* Visual Thinking Pipeline */}
          {currentPipeline.length > 0 && (
            <div className="space-y-2.5 pt-1">
              <div className="font-stamp text-xs font-bold uppercase tracking-wider text-[var(--navy)] flex items-center gap-1.5">
                <Icon name="psychology" size={18} />
                <span>Cách tư duy nhìn đề là giải được ngay:</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {currentPipeline.map((stage, sIdx) => (
                  <div
                    key={sIdx}
                    className="p-3.5 rounded-xl border-2 bg-[var(--paper)] border-[var(--ink)] space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-stamp text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-[var(--navy)] text-[var(--accent)]">
                        {stage.badge}
                      </span>
                      <span className="font-stamp text-xs font-black text-[var(--navy)]">
                        {stage.ruleSnippet}
                      </span>
                    </div>
                    <p className="text-xs text-[var(--text)] leading-relaxed">{stage.meaning}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Challenge Selector in Build Mode */}
        {input.mode === 'build' && (
          <div className="p-4 rounded-xl border-2 bg-[var(--shell)] border-[var(--ink)] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-stamp text-xs font-bold uppercase tracking-wider text-[var(--navy)]">
                Chọn ngôn ngữ mục tiêu L cần luyện xây dựng văn phạm:
              </span>
              <button
                type="button"
                onClick={() => updateInput('rulesText', activeChallenge.referenceRulesText)}
                className="nb-btn nb-btn-secondary !min-h-[36px] !px-3 !text-xs"
              >
                <Icon name="auto_fix_high" size={16} />
                <span>Điền lại văn phạm mẫu chuẩn</span>
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {BUILD_CHALLENGES.map((ch) => {
                const isActive = ch.id === activeChallenge.id;
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => handleSelectChallenge(ch.id)}
                    className="nb-focus px-3 py-2 rounded-lg border-2 font-stamp text-xs font-bold cursor-pointer transition-all"
                    style={{
                      backgroundColor: isActive ? 'var(--navy)' : 'var(--surface)',
                      color: isActive ? 'var(--accent)' : 'var(--navy)',
                      borderColor: isActive ? 'var(--deep-navy)' : 'var(--border-input)',
                    }}
                  >
                    {ch.title}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Interactive Rules Editor 7/5 Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 space-y-2">
            <label htmlFor="fg-rules" className="block text-sm font-extrabold text-[var(--navy)]">
              Chỉnh sửa tập quy tắc sinh R (chữ HOA = Δ, chữ thường = Σ, ^ = xâu rỗng)
            </label>
            <textarea
              id="fg-rules"
              rows={5}
              value={input.rulesText}
              onChange={(e) => updateInput('rulesText', e.target.value)}
              placeholder={'I -> aI | aB\nB -> bB | bbD\nD -> cD | ccc'}
              className="nb-input font-stamp text-sm resize-y"
            />
            <div className="flex flex-wrap gap-2 pt-1 font-stamp text-xs">
              <span className="px-2.5 py-1 rounded border bg-[var(--shell)] border-[var(--border-input)] text-[var(--navy)] font-bold">
                Σ (chữ thật) = &#123; {result.terminals.join(', ')} &#125;
              </span>
              <span className="px-2.5 py-1 rounded border bg-[var(--shell)] border-[var(--border-input)] text-[var(--navy)] font-bold">
                Δ (biến tạm) = &#123; {result.nonTerminals.join(', ')} &#125;
              </span>
            </div>
          </div>

          <div className="lg:col-span-5 space-y-4">
            <div className="grid grid-cols-3 gap-3">
              <div className="col-span-1 space-y-1.5">
                <label htmlFor="fg-start" className="block text-sm font-extrabold text-[var(--navy)]">
                  Khởi đầu (I)
                </label>
                <input
                  id="fg-start"
                  type="text"
                  value={input.startSymbol}
                  onChange={(e) => updateInput('startSymbol', e.target.value)}
                  className="nb-input font-stamp text-sm font-bold text-center"
                />
              </div>

              <div className="col-span-2 space-y-1.5">
                <label htmlFor="fg-target" className="block text-sm font-extrabold text-[var(--navy)]">
                  Xâu kiểm tra dẫn xuất D
                </label>
                <input
                  id="fg-target"
                  type="text"
                  value={input.targetString}
                  onChange={(e) => updateInput('targetString', e.target.value)}
                  placeholder="Ví dụ: aabbbcccc"
                  className="nb-input font-stamp text-sm font-semibold"
                />
              </div>
            </div>

            {result.generatedSamples.length > 0 && (
              <div className="space-y-1.5">
                <span className="block text-xs font-extrabold text-[var(--text-muted)]">
                  Các xâu ngắn nhất ∈ L(G) (nhấn để xem từng bước sinh xâu):
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {result.generatedSamples.map((s) => {
                    const isPicked = input.targetString.trim() === s.word;
                    return (
                      <button
                        key={s.word}
                        type="button"
                        onClick={() => updateInput('targetString', s.word)}
                        className="nb-focus px-2.5 py-1 rounded-lg border-2 font-stamp text-xs font-bold cursor-pointer transition-all"
                        style={{
                          backgroundColor: isPicked ? 'var(--accent)' : 'var(--surface)',
                          borderColor: isPicked ? 'var(--ink)' : 'var(--border-input)',
                          color: 'var(--navy)',
                        }}
                      >
                        {s.word}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {result.validationError && (
        <div
          role="alert"
          className="p-5 rounded-2xl border-2 flex items-start gap-3 bg-[var(--error-surface)] border-[var(--danger)] text-[var(--danger)]"
        >
          <Icon name="error" size={24} className="shrink-0 mt-0.5" />
          <div>
            <h3 className="font-extrabold text-base">Lỗi cú pháp văn phạm</h3>
            <p className="text-sm font-medium text-[var(--text)]">{result.validationError}</p>
          </div>
        </div>
      )}

      {/* Mode B: Challenge Verification Table */}
      {!result.validationError && input.mode === 'build' && result.challengeVerification && (
        <section className="nb-card p-5 sm:p-6 space-y-4" aria-labelledby="fg-verify-h">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <span
                className="font-stamp text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 rounded border inline-block mb-1"
                style={{
                  backgroundColor: 'var(--accent)',
                  color: 'var(--navy)',
                  borderColor: 'var(--ink)',
                }}
              >
                CHẤM THỬ VĂN PHẠM TỰ VIẾT
              </span>
              <h2 id="fg-verify-h" className="text-xl font-extrabold text-[var(--navy)]">
                Kiểm tra tập quy tắc R của bạn với {result.challengeVerification.challengeTitle}
              </h2>
            </div>

            <span
              className="font-stamp text-xs font-bold px-3 py-1.5 rounded-lg border-2"
              style={{
                backgroundColor: result.challengeVerification.allPassed
                  ? 'var(--success-surface)'
                  : 'var(--error-surface)',
                borderColor: result.challengeVerification.allPassed
                  ? 'var(--success)'
                  : 'var(--danger)',
                color: result.challengeVerification.allPassed ? 'var(--success)' : 'var(--danger)',
              }}
            >
              {result.challengeVerification.allPassed
                ? `CHÍNH XÁC (${result.challengeVerification.passedCount}/${result.challengeVerification.totalCount} ca kiểm thử)`
                : `CHƯA ĐẠT (${result.challengeVerification.passedCount}/${result.challengeVerification.totalCount} ca kiểm thử)`}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {result.challengeVerification.items.map((item) => (
              <div
                key={item.word}
                className="p-3 rounded-xl border-2 space-y-1"
                style={{
                  backgroundColor: item.passed ? 'var(--surface)' : 'var(--error-surface)',
                  borderColor: item.passed ? 'var(--border-input)' : 'var(--danger)',
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-stamp text-sm font-black text-[var(--navy)]">
                    "{item.word}"
                  </span>
                  <span
                    className="font-stamp text-[10px] font-bold uppercase px-1.5 py-0.5 rounded border"
                    style={{
                      backgroundColor: item.passed ? 'var(--success-surface)' : 'var(--danger)',
                      color: item.passed ? 'var(--success)' : '#FFFFFF',
                      borderColor: item.passed ? 'var(--success)' : 'var(--danger)',
                    }}
                  >
                    {item.passed ? 'ĐẠT' : 'SAI'}
                  </span>
                </div>
                <div className="text-xs text-[var(--text-muted)]">
                  Kỳ vọng: <strong>{item.expectedInLanguage ? '∈ L' : '∉ L'}</strong> • {item.reason}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Interactive Step-by-Step Derivation D */}
      {!result.validationError && (
        <section id="fg-trace" className="nb-card p-5 sm:p-6 space-y-6" aria-labelledby="fg-trace-h">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <span
                className="font-stamp text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 rounded border inline-block"
                style={{
                  backgroundColor: 'var(--accent)',
                  color: 'var(--navy)',
                  borderColor: 'var(--ink)',
                }}
              >
                MÔ PHỎNG DẪN XUẤT D TỪNG BƯỚC
              </span>
              <h2 id="fg-trace-h" className="text-xl font-extrabold text-[var(--navy)]">
                Quan sát cách I biến đổi thành "{input.targetString.trim() || result.generatedSamples[0]?.word}"
              </h2>
            </div>

            <span className="font-stamp text-xs font-bold px-3 py-1.5 rounded-lg border-2 bg-[var(--shell)] border-[var(--ink)] text-[var(--navy)]">
              {result.chomsky.label}
            </span>
          </div>

          {!result.targetDerivation.found ? (
            <div
              role="alert"
              className="p-4 rounded-xl border-2 bg-[var(--warning-cream)] border-[var(--ink)] text-sm font-semibold text-[var(--navy)]"
            >
              Không tìm thấy dẫn xuất từ {result.startSymbol} ra xâu "{input.targetString.trim()}"
              (xâu này không thuộc ngôn ngữ sinh bởi G). Hãy bấm vào một trong các xâu ngắn nhất ∈
              L(G) ở trên để xem từng bước sinh xâu!
            </div>
          ) : (
            activeStep && (
              <div className="space-y-4">
                <StepPlayer
                  steps={steps.map((s) => ({
                    index: s.index,
                    label: s.detail.currentString,
                    status: s.status,
                  }))}
                  currentStep={safeIdx}
                  isPlaying={isPlaying}
                  onSelectStep={(idx) => {
                    setIsPlaying(false);
                    setCurrentStep(idx);
                  }}
                  onPrev={() => {
                    setIsPlaying(false);
                    setCurrentStep((p) => Math.max(0, p - 1));
                  }}
                  onNext={() => {
                    setIsPlaying(false);
                    setCurrentStep((p) => Math.min(steps.length - 1, p + 1));
                  }}
                  onTogglePlay={() => {
                    if (safeIdx >= steps.length - 1) {
                      setCurrentStep(0);
                      setIsPlaying(true);
                    } else {
                      setIsPlaying((p) => !p);
                    }
                  }}
                  onReset={() => {
                    setIsPlaying(false);
                    setCurrentStep(0);
                  }}
                />

                {/* Visual Character Ribbon */}
                <div className="p-4 sm:p-5 rounded-xl border-2 bg-[var(--shell)] border-[var(--ink)] space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
                    <span className="font-stamp uppercase tracking-wider text-[var(--text-muted)]">
                      Trạng thái xâu ω{activeStep.index} ở bước {activeStep.index}
                    </span>
                    <div className="flex items-center gap-3">
                      <span className="inline-flex items-center gap-1.5">
                        <span className="w-3.5 h-3.5 rounded border-2 bg-[var(--accent)] border-[var(--ink)] inline-block" />
                        <span className="text-[var(--text-muted)]">Biến tạm ∈ Δ (cần thay tiếp)</span>
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="w-3.5 h-3.5 rounded border-2 bg-[var(--surface)] border-[var(--border-input)] inline-block" />
                        <span className="text-[var(--text-muted)]">Chữ thật ∈ Σ (đã cố định)</span>
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {Array.from(activeStep.detail.currentString).map((ch, idx) => {
                      const isNt = result.nonTerminals.includes(ch);
                      return (
                        <span
                          key={`${ch}-${idx}`}
                          className="font-stamp min-w-[36px] h-10 px-2.5 rounded-lg border-2 inline-flex items-center justify-center text-base font-black"
                          style={{
                            backgroundColor: isNt ? 'var(--accent)' : 'var(--surface)',
                            borderColor: isNt ? 'var(--ink)' : 'var(--border-input)',
                            color: 'var(--navy)',
                            boxShadow: isNt ? '2px 2px 0 var(--deep-navy)' : 'none',
                          }}
                        >
                          {ch}
                        </span>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                  <div className="lg:col-span-7 p-5 rounded-xl border-2 bg-[var(--surface)] border-[var(--ink)] space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-stamp text-xs font-bold uppercase text-[var(--navy)]">
                        {activeStep.title}
                      </span>
                      {activeStep.detail.isFinal && (
                        <span className="font-stamp text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-[var(--success-surface)] text-[var(--success)] border border-[var(--success)]">
                          HẾT CHỮ HOA ⇒ THUỘC L(G)
                        </span>
                      )}
                    </div>
                    <div className="p-3 rounded-lg border bg-[var(--paper)] border-[var(--border-subtle)]">
                      <FormulaBlock latex={activeStep.formulaLatex} />
                    </div>
                    <p className="text-sm text-[var(--text)] leading-relaxed">
                      {activeStep.explanation}
                    </p>
                  </div>

                  <div className="lg:col-span-5 p-5 rounded-xl border-2 bg-[var(--paper)] border-[var(--ink)] space-y-2.5">
                    <span className="font-stamp text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] block">
                      Dãy dẫn xuất đầy đủ D ({steps.length - 1} bước)
                    </span>
                    <div className="p-3 rounded-lg border bg-[var(--surface)] border-[var(--border-subtle)] font-stamp text-xs sm:text-sm font-bold text-[var(--navy)] break-words leading-relaxed">
                      {result.targetDerivation.chainText}
                    </div>
                  </div>
                </div>
              </div>
            )
          )}
        </section>
      )}

      {/* 2-Mode Standardized Essay Solution (Câu 1a & 1b format) */}
      {!result.validationError && (
        <EssayTabsShell
          title={
            input.mode === 'analyze'
              ? 'Bài giải tự luận — Tìm ngôn ngữ sinh L(G) (Chuẩn Câu 1a)'
              : `Bài giải tự luận — Xây dựng văn phạm cho ${activeChallenge.title} (Chuẩn Câu 1b)`
          }
          subtitle="Trình bày đầy đủ bộ 4 <Σ, Δ, I, R>, phân loại Chomsky, suy luận ngôn ngữ L(G) và dãy dẫn xuất D đúng chuẩn giấy thi."
          cleanHeaderTitle={
            input.mode === 'analyze'
              ? 'Bài làm hoàn chỉnh — Tìm ngôn ngữ sinh L(G)'
              : `Bài làm hoàn chỉnh — Xây dựng văn phạm cho ${activeChallenge.title}`
          }
          plainTextToCopy={result.essay.plainTextEssay}
          cleanContent={
            input.mode === 'analyze' ? (
              <>
                <div className="space-y-2">
                  <h4 className="text-base font-extrabold text-[var(--navy)]">
                    1. Xác định các thành phần của văn phạm và phân loại Chomsky
                  </h4>
                  <ul className="p-4 rounded-xl border bg-[var(--paper)] border-[var(--border-subtle)] space-y-1.5 font-stamp text-sm text-[var(--navy)]">
                    <li>
                      • Văn phạm{' '}
                      <FormulaBlock
                        latex={result.essay.cleanHtmlSections.tupleLatex}
                        displayMode={false}
                        className="inline-block align-middle ml-1"
                      />{' '}
                      với:
                    </li>
                    <li>• Σ = &#123; {result.terminals.join(', ')} &#125;</li>
                    <li>
                      • Δ = &#123; {result.nonTerminals.join(', ')} &#125;, ký hiệu khởi đầu{' '}
                      {result.startSymbol} ∈ Δ
                    </li>
                    <li>• R = &#123; {result.rules.map((r) => r.display).join(', ')} &#125;</li>
                    <li className="pt-1 font-sans text-sm font-bold">
                      • Phân loại: {result.chomsky.label}.
                    </li>
                  </ul>
                </div>

                <div className="space-y-2.5">
                  <h4 className="text-base font-extrabold text-[var(--navy)]">
                    2. Phân tích từng ký hiệu &amp; Suy ra ngôn ngữ sinh L(G)
                  </h4>
                  <div className="space-y-2">
                    {result.inferredLanguage.nonTerminalBreakdowns.map((b) => (
                      <div
                        key={b.symbol}
                        className="p-3.5 rounded-xl border bg-[var(--paper)] border-[var(--border-subtle)] space-y-1"
                      >
                        <p className="text-sm font-medium text-[var(--text)]">{b.explanation}</p>
                        <FormulaBlock latex={`\\small ${b.meaningLatex}`} />
                      </div>
                    ))}
                  </div>
                  <div className="p-4 rounded-xl border-2 bg-[var(--shell)] border-[var(--navy)] space-y-1">
                    <div className="font-stamp text-xs font-bold uppercase text-[var(--navy)]">
                      Kết luận ngôn ngữ sinh bởi G:
                    </div>
                    <FormulaBlock latex={result.essay.cleanHtmlSections.languageLatex} />
                  </div>
                </div>

                {result.targetDerivation.chainText && (
                  <div className="space-y-2">
                    <h4 className="text-base font-extrabold text-[var(--navy)]">
                      3. Dẫn xuất đầy đủ minh họa
                    </h4>
                    <div className="p-3.5 rounded-xl border bg-[var(--paper)] border-[var(--border-subtle)] font-stamp text-sm font-bold text-[var(--navy)]">
                      {result.targetDerivation.chainText}
                    </div>
                  </div>
                )}
              </>
            ) : (
              <>
                <div className="space-y-2">
                  <h4 className="text-base font-extrabold text-[var(--navy)]">
                    1. Xây dựng văn phạm phi ngữ cảnh G = &lt;Σ, Δ, I, R&gt;
                  </h4>
                  <ul className="p-4 rounded-xl border bg-[var(--paper)] border-[var(--border-subtle)] space-y-1.5 font-stamp text-sm text-[var(--navy)]">
                    <li>• Σ = &#123; {activeChallenge.alphabet.join(', ')} &#125;</li>
                    <li>
                      • Δ = &#123; {result.nonTerminals.join(', ')} &#125;, với {result.startSymbol}{' '}
                      ∈ Δ là ký hiệu khởi đầu
                    </li>
                    <li>• R = &#123; {result.rules.map((r) => r.display).join(', ')} &#125;</li>
                  </ul>
                </div>

                <div className="space-y-2.5">
                  <h4 className="text-base font-extrabold text-[var(--navy)]">
                    2. Giải thích &amp; Chứng minh bằng dẫn xuất tổng quát
                  </h4>
                  <ul className="space-y-1.5 text-sm text-[var(--text)] list-disc pl-5 leading-relaxed">
                    {activeChallenge.thinkingSteps.map((st, idx) => (
                      <li key={idx}>{st}</li>
                    ))}
                  </ul>
                  <div className="p-4 rounded-xl border-2 bg-[var(--shell)] border-[var(--navy)] space-y-1">
                    <div className="font-stamp text-xs font-bold uppercase text-[var(--navy)]">
                      Dẫn xuất đầy đủ tổng quát:
                    </div>
                    <FormulaBlock latex={`\\small ${activeChallenge.generalDerivationLatex}`} />
                  </div>
                </div>
              </>
            )
          }
          guidedContent={
            <>
              <div className="p-5 rounded-2xl border-2 bg-[var(--shell)] border-[var(--ink)] space-y-4">
                <div className="flex items-center gap-2">
                  <Icon name="route" size={20} className="text-[var(--navy)]" />
                  <h3 className="text-base font-extrabold text-[var(--navy)]">
                    Quy trình 4 bước giải nhanh bài thi Ngôn ngữ hình thức
                  </h3>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {result.essay.roadmap.map((r) => (
                    <div
                      key={r.step}
                      className="p-3.5 rounded-xl border-2 bg-[var(--surface)] border-[var(--ink)] flex items-start gap-3"
                    >
                      <span className="font-stamp text-xs font-bold w-7 h-7 rounded-md border flex items-center justify-center shrink-0 mt-0.5 bg-[var(--navy)] text-[var(--accent)] border-[var(--deep-navy)]">
                        0{r.step}
                      </span>
                      <div className="space-y-0.5">
                        <div className="text-sm font-extrabold text-[var(--navy)]">{r.title}</div>
                        <p className="text-xs text-[var(--text-muted)] leading-relaxed">{r.detail}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h3 className="text-base font-extrabold text-[var(--navy)]">
                    Phân tích chi tiết phân loại Chomsky &amp; cấu trúc quy tắc
                  </h3>
                  <button
                    type="button"
                    onClick={handleToggleAll}
                    aria-expanded={allExpanded}
                    className="nb-btn nb-btn-secondary !px-3.5 !min-h-[40px] !text-xs"
                  >
                    <Icon name={allExpanded ? 'unfold_less' : 'unfold_more'} size={18} />
                    <span>{allExpanded ? 'Thu gọn tất cả' : 'Mở rộng tất cả'}</span>
                  </button>
                </div>

                <div ref={accordionRef} className="nb-accordion space-y-3">
                  <details open onToggle={syncExpandState}>
                    <summary>
                      <span className="nb-accordion-chevron text-[var(--navy)]" aria-hidden="true">
                        <Icon name="expand_more" size={20} />
                      </span>
                      <span className="font-stamp text-xs font-bold px-2 py-0.5 rounded bg-[var(--navy)] text-[var(--accent)]">
                        CHOMSKY
                      </span>
                      <span className="text-sm font-extrabold text-[var(--navy)] flex-1">
                        Vì sao G thuộc {result.chomsky.shortLabel}?
                      </span>
                    </summary>
                    <div className="p-4 sm:p-5 space-y-2 bg-[var(--paper)] text-sm text-[var(--text)]">
                      {result.chomsky.reasons.map((rs, idx) => (
                        <p key={idx} className="leading-relaxed">
                          • {rs}
                        </p>
                      ))}
                    </div>
                  </details>

                  {result.inferredLanguage.nonTerminalBreakdowns.map((b) => (
                    <details key={b.symbol} open onToggle={syncExpandState}>
                      <summary>
                        <span className="nb-accordion-chevron text-[var(--navy)]" aria-hidden="true">
                          <Icon name="expand_more" size={20} />
                        </span>
                        <span className="font-stamp text-xs font-bold px-2 py-0.5 rounded bg-[var(--navy)] text-[var(--accent)]">
                          KÝ HIỆU {b.symbol}
                        </span>
                        <span className="text-sm font-extrabold text-[var(--navy)] flex-1">
                          Vai trò của {b.symbol} trong văn phạm
                        </span>
                      </summary>
                      <div className="p-4 sm:p-5 space-y-2 bg-[var(--paper)]">
                        <p className="text-sm text-[var(--text)] leading-relaxed">{b.explanation}</p>
                        <FormulaBlock latex={`\\small ${b.meaningLatex}`} />
                      </div>
                    </details>
                  ))}
                </div>
              </div>

              <div className="p-5 rounded-2xl border-2 bg-[var(--paper)] border-[var(--ink)] space-y-3">
                <div className="flex items-center gap-2">
                  <span className="font-stamp text-xs font-bold uppercase tracking-wider px-2.5 py-1 rounded bg-[var(--ink)] text-white">
                    LƯU Ý CHẤM ĐIỂM
                  </span>
                  <h3 className="text-base font-extrabold text-[var(--navy)]">
                    Các lỗi thường gặp khi giải bài Ngôn ngữ hình thức
                  </h3>
                </div>
                <ul className="space-y-2 text-sm text-[var(--text)] list-disc pl-5 leading-relaxed">
                  {result.essay.pitfalls.map((p, i) => (
                    <li key={i}>{p}</li>
                  ))}
                </ul>
              </div>
            </>
          }
        />
      )}
    </div>
  );
}
