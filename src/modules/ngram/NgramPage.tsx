import { useEffect, useMemo, useState } from 'react';
import { Icon } from '../../components/shared/Icon';
import { MatrixTable } from '../../components/shared/MatrixTable';
import {
  formatProbability,
  runNgramSimulation,
} from '../../engine/modules/ngram/engine';
import type { NgramInput, NgramOrder } from '../../engine/modules/ngram/engine';
import { NGRAM_PRESETS } from '../../engine/modules/ngram/presets';
import { EssaySolutionView } from './EssaySolutionView';
import { SentenceTraceView } from './SentenceTraceView';

export function NgramPage() {
  const [input, setInput] = useState<NgramInput>(NGRAM_PRESETS[0].input);
  const [activePresetId, setActivePresetId] = useState<string | null>(NGRAM_PRESETS[0].id);
  const [currentStep, setCurrentStep] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);

  const result = useMemo(() => runNgramSimulation(input), [input]);

  // Keep step index valid when input changes
  useEffect(() => {
    setCurrentStep(0);
    setIsPlaying(false);
  }, [
    input.corpusText,
    input.querySentence,
    input.n,
    input.lowercase,
    input.stripPunctuation,
    input.addBoundaryTokens,
  ]);

  // Step auto-player timer
  useEffect(() => {
    if (!isPlaying || result.steps.length === 0) return;

    const timer = window.setInterval(() => {
      setCurrentStep((prev) => {
        if (prev >= result.steps.length - 1) {
          setIsPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 1150);

    return () => window.clearInterval(timer);
  }, [isPlaying, result.steps.length]);

  const handleSelectPreset = (presetId: string) => {
    const found = NGRAM_PRESETS.find((p) => p.id === presetId);
    if (!found) return;
    setActivePresetId(found.id);
    setInput({ ...found.input });
  };

  const updateInput = <K extends keyof NgramInput>(key: K, value: NgramInput[K]) => {
    setActivePresetId(null);
    setInput((prev) => ({ ...prev, [key]: value }));
  };

  const handleStartSimulation = () => {
    setCurrentStep(0);
    if (result.steps.length > 1) {
      setIsPlaying(true);
    }
    const el = document.getElementById('simulation-trace');
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const activeStepDetail = result.steps[currentStep]?.detail ?? null;
  const activeHighlight = activeStepDetail
    ? { context: activeStepDetail.context, target: activeStepDetail.target }
    : null;

  return (
    <div className="space-y-6">
      {/* Asymmetric 7/5 Academic Neo-Brutalist Hero */}
      <section className="nb-card-strong p-5 sm:p-7 relative overflow-hidden">
        {/* Top Tape Sticker */}
        <div className="mb-4 flex items-center justify-between gap-2 flex-wrap">
          <span className="nb-tape font-stamp text-[11px] font-bold uppercase tracking-wider px-3 py-1 rounded text-[#0D1B4E] inline-block">
            PHASE 01 • BÀI 2: MÔ HÌNH NGÔN NGỮ
          </span>
          <span className="font-stamp text-xs font-bold uppercase tracking-wider text-[#45464F]">
            Ước lượng hợp lý cực đại (MLE)
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left 7 columns */}
          <div className="lg:col-span-7 space-y-4">
            <h1
              className="text-[28px] sm:text-[34px] font-black leading-[1.12] tracking-[-0.02em]"
              style={{ color: 'var(--navy)' }}
            >
              Mô phỏng tính xác suất Unigram, Bigram &amp; Trigram
            </h1>
            <p className="text-sm sm:text-base leading-relaxed max-w-[60ch]" style={{ color: 'var(--text-muted)' }}>
              Nhập tập ngữ liệu huấn luyện và câu kiểm tra để quan sát cách mô hình ngôn ngữ N-gram
              đếm tần suất, lập ma trận xác suất và nhân chuỗi xác suất qua từng cửa sổ trượt.
            </p>
            <div className="pt-1 flex flex-col sm:flex-row sm:items-center gap-3">
              <button
                type="button"
                onClick={handleStartSimulation}
                disabled={Boolean(result.validationError)}
                className="nb-btn nb-btn-primary w-full sm:w-auto"
              >
                <Icon name="play_circle" size={20} />
                <span>Chạy mô phỏng từng bước</span>
              </button>
              {!result.validationError && (
                <a
                  href="#essay-solution"
                  className="inline-flex items-center gap-1.5 text-sm font-bold text-[#0D1B4E] underline underline-offset-4 hover:text-[#45464F] px-1 py-2"
                >
                  <Icon name="article" size={18} />
                  <span>Xem trình bày tự luận</span>
                </a>
              )}
            </div>
          </div>

          {/* Right 5 columns: Live Summary Stats */}
          <div className="lg:col-span-5 grid grid-cols-2 gap-3">
            <div
              className="p-4 rounded-xl border-2"
              style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--ink)' }}
            >
              <div className="font-stamp text-[11px] font-bold uppercase tracking-wider text-[#45464F]">
                Số câu / Số từ (N)
              </div>
              <div className="font-stamp text-2xl sm:text-3xl font-black tabular-nums text-[#0D1B4E] mt-1">
                {result.corpusStats.sentenceCount}
                <span className="text-base font-bold text-[#767680]">
                  {' '}
                  / {result.corpusStats.rawTokenCount}
                </span>
              </div>
            </div>

            <div
              className="p-4 rounded-xl border-2"
              style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--ink)' }}
            >
              <div className="font-stamp text-[11px] font-bold uppercase tracking-wider text-[#45464F]">
                Từ vựng (|V|)
              </div>
              <div className="font-stamp text-2xl sm:text-3xl font-black tabular-nums text-[#0D1B4E] mt-1">
                {result.corpusStats.vocabSize}
              </div>
            </div>

            <div
              className="col-span-2 p-4 rounded-xl border-2"
              style={{
                backgroundColor: 'var(--navy)',
                borderColor: 'var(--deep-navy)',
                boxShadow: '3px 3px 0 #FDB712',
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-stamp text-[11px] font-bold uppercase tracking-wider text-[#FDB712]">
                  Kết quả P(W) — {input.n === 1 ? 'Unigram' : input.n === 2 ? 'Bigram' : 'Trigram'}
                </span>
                <span className="font-stamp text-[11px] font-bold text-[#E9E2D5] tabular-nums">
                  {result.steps.length} bước
                </span>
              </div>
              <div className="font-stamp text-3xl font-black tabular-nums text-white mt-1">
                {result.validationError
                  ? '—'
                  : formatProbability(result.summary.sentenceProbability, 6)}
              </div>
              <div className="font-stamp text-xs tabular-nums text-[#E9E2D5] mt-1">
                {result.validationError
                  ? 'Kiểm tra lại dữ liệu đầu vào'
                  : result.summary.log10Probability !== null
                    ? `log10 P(W) = ${result.summary.log10Probability.toFixed(4)}`
                    : 'Gặp tần suất bằng 0 trong mô hình MLE'}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Corpus & Model Input Section */}
      <section className="nb-card p-5 sm:p-6 space-y-5" aria-labelledby="config-heading">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h2 id="config-heading" className="text-xl font-extrabold text-[#0D1B4E]">
              Dữ liệu đầu vào &amp; Cấu hình mô hình
            </h2>
            <p className="text-sm text-[#45464F]">
              Chọn nhanh ví dụ từ slide bài giảng hoặc tự nhập ngữ liệu của bạn.
            </p>
          </div>
        </div>

        {/* Presets Row */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {NGRAM_PRESETS.map((preset) => {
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
                  boxShadow: isSelected ? '3px 3px 0 #FDB712' : '2px 2px 0 #000525',
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-stamp text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded border border-[#111827] bg-[#F4EDE0] text-[#0D1B4E]">
                    {preset.sourceNote}
                  </span>
                  {isSelected && (
                    <Icon name="check_circle" size={18} className="text-[#0D1B4E]" />
                  )}
                </div>
                <div className="font-extrabold text-sm text-[#0D1B4E]">{preset.label}</div>
                <p className="text-xs text-[#45464F] leading-snug">{preset.description}</p>
              </button>
            );
          })}
        </div>

        {/* Asymmetric 7/5 Input Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left 7: Training Corpus */}
          <div className="lg:col-span-7 space-y-2">
            <label
              htmlFor="corpus-input"
              className="block text-sm font-extrabold text-[#0D1B4E]"
            >
              Ngữ liệu huấn luyện (mỗi câu một dòng)
            </label>
            <textarea
              id="corpus-input"
              rows={6}
              value={input.corpusText}
              onChange={(e) => updateInput('corpusText', e.target.value)}
              placeholder="Nhập các câu huấn luyện, mỗi dòng một câu..."
              className="nb-input font-stamp text-sm resize-y"
            />
            <p className="text-xs text-[#45464F]">
              Thẻ biên <code className="font-stamp font-bold">&lt;s&gt;</code> và{' '}
              <code className="font-stamp font-bold">&lt;/s&gt;</code> được hệ thống tự động gắn
              theo bậc mô hình (không cần gõ thủ công).
            </p>
          </div>

          {/* Right 5: Query + Model Order + Options */}
          <div className="lg:col-span-5 space-y-4">
            <div className="space-y-2">
              <label
                htmlFor="query-input"
                className="block text-sm font-extrabold text-[#0D1B4E]"
              >
                Câu kiểm tra cần tính P(W)
              </label>
              <input
                id="query-input"
                type="text"
                value={input.querySentence}
                onChange={(e) => updateInput('querySentence', e.target.value)}
                placeholder="Ví dụ: I am Sam"
                className="nb-input font-stamp text-sm font-semibold"
              />
            </div>

            {/* Order Selector: Unigram / Bigram / Trigram */}
            <div className="space-y-2">
              <span className="block text-sm font-extrabold text-[#0D1B4E]">
                Chọn bậc mô hình N-gram
              </span>
              <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Bậc mô hình N-gram">
                {([1, 2, 3] as NgramOrder[]).map((order) => {
                  const isSelected = input.n === order;
                  const label = order === 1 ? 'Unigram' : order === 2 ? 'Bigram' : 'Trigram';
                  const sub = `n = ${order}`;
                  return (
                    <button
                      key={order}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      onClick={() => updateInput('n', order)}
                      className="nb-focus min-h-[54px] px-2 py-2 rounded-xl border-2 cursor-pointer transition-all flex flex-col items-center justify-center"
                      style={{
                        backgroundColor: isSelected ? 'var(--navy)' : 'var(--surface)',
                        color: isSelected ? 'var(--surface)' : 'var(--navy)',
                        borderColor: isSelected ? 'var(--deep-navy)' : 'var(--ink)',
                        boxShadow: isSelected ? '3px 3px 0 #FDB712' : '2px 2px 0 #000525',
                      }}
                    >
                      <span className="text-sm font-extrabold">{label}</span>
                      <span
                        className="font-stamp text-[11px] font-bold"
                        style={{ color: isSelected ? 'var(--accent)' : 'var(--text-muted)' }}
                      >
                        {sub}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Checkboxes */}
            <div
              className="p-3.5 rounded-xl border-2 space-y-2.5"
              style={{ backgroundColor: 'var(--shell)', borderColor: 'var(--border-subtle)' }}
            >
              <label className="flex items-start gap-2.5 cursor-pointer min-h-[32px]">
                <input
                  type="checkbox"
                  checked={input.addBoundaryTokens}
                  onChange={(e) => updateInput('addBoundaryTokens', e.target.checked)}
                  className="mt-1 w-4 h-4 accent-[#0D1B4E] cursor-pointer"
                />
                <span className="text-xs leading-snug">
                  <strong className="text-[#0D1B4E]">Gắn thẻ biên câu (&lt;s&gt;, &lt;/s&gt;)</strong>
                  <span className="block text-[#45464F]">
                    Bigram dùng 1 thẻ &lt;s&gt;; Trigram dùng 2 thẻ &lt;s&gt; &lt;s&gt; ở đầu câu.
                  </span>
                </span>
              </label>

              <label className="flex items-center gap-2.5 cursor-pointer min-h-[28px]">
                <input
                  type="checkbox"
                  checked={input.lowercase}
                  onChange={(e) => updateInput('lowercase', e.target.checked)}
                  className="w-4 h-4 accent-[#0D1B4E] cursor-pointer"
                />
                <span className="text-xs font-semibold text-[#1E1B14]">
                  Chuyển toàn bộ về chữ thường (lowercase)
                </span>
              </label>

              <label className="flex items-center gap-2.5 cursor-pointer min-h-[28px]">
                <input
                  type="checkbox"
                  checked={input.stripPunctuation}
                  onChange={(e) => updateInput('stripPunctuation', e.target.checked)}
                  className="w-4 h-4 accent-[#0D1B4E] cursor-pointer"
                />
                <span className="text-xs font-semibold text-[#1E1B14]">
                  Tự động bỏ dấu câu khi tách từ
                </span>
              </label>
            </div>
          </div>
        </div>
      </section>

      {/* Step-by-step Simulation */}
      <SentenceTraceView
        result={result}
        currentStep={currentStep}
        isPlaying={isPlaying}
        onSelectStep={(idx) => {
          setIsPlaying(false);
          setCurrentStep(idx);
        }}
        onPrev={() => {
          setIsPlaying(false);
          setCurrentStep((prev) => Math.max(0, prev - 1));
        }}
        onNext={() => {
          setIsPlaying(false);
          setCurrentStep((prev) => Math.min(result.steps.length - 1, prev + 1));
        }}
        onTogglePlay={() => {
          if (currentStep >= result.steps.length - 1) {
            setCurrentStep(0);
            setIsPlaying(true);
          } else {
            setIsPlaying((prev) => !prev);
          }
        }}
        onReset={() => {
          setIsPlaying(false);
          setCurrentStep(0);
        }}
      />

      {/* Essay / Written Exam Solution (2 modes: Clean & Guided Walkthrough) */}
      <EssaySolutionView result={result} />

      {/* Frequency & Probability Matrix Explorer */}
      <MatrixTable
        activeOrder={input.n}
        unigramRows={result.tables.unigramRows}
        bigramMatrix={result.tables.bigramMatrix}
        trigramRows={result.tables.trigramRows}
        activeHighlight={activeHighlight}
      />
    </div>
  );
}
