import { Fragment, useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { EssayTabsShell } from '../../components/shared/EssayTabsShell';
import { FormulaBlock } from '../../components/shared/FormulaBlock';
import { Icon } from '../../components/shared/Icon';
import { StepPlayer } from '../../components/shared/StepPlayer';
import { runLongestMatching } from '../../engine/modules/longest-matching/engine';
import type {
  LongestMatchingInput,
  ScanDirection,
  WordGraphEdge,
} from '../../engine/modules/longest-matching/engine';
import { LONGEST_MATCHING_PRESETS } from '../../engine/modules/longest-matching/presets';

export function LongestMatchingPage() {
  const [input, setInput] = useState<LongestMatchingInput>(LONGEST_MATCHING_PRESETS[0].input);
  const [activePresetId, setActivePresetId] = useState<string | null>(
    LONGEST_MATCHING_PRESETS[0].id
  );
  const [currentStep, setCurrentStep] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [highlightedPathIdx, setHighlightedPathIdx] = useState<number | null>(null);
  const [allExpanded, setAllExpanded] = useState(false);
  const accordionRef = useRef<HTMLDivElement>(null);

  const result = useMemo(() => runLongestMatching(input), [input]);

  useEffect(() => {
    setCurrentStep(0);
    setIsPlaying(false);
    setHighlightedPathIdx(null);
  }, [input.sentence, input.dictionaryText, input.direction, input.lowercase]);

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
    const found = LONGEST_MATCHING_PRESETS.find((p) => p.id === id);
    if (!found) return;
    setActivePresetId(found.id);
    setInput({ ...found.input });
  };

  const updateInput = <K extends keyof LongestMatchingInput>(
    key: K,
    value: LongestMatchingInput[K]
  ) => {
    setActivePresetId(null);
    setInput((prev) => ({ ...prev, [key]: value }));
  };

  const handleStartSimulation = () => {
    setCurrentStep(0);
    if (result.steps.length > 1) setIsPlaying(true);
    document.getElementById('lm-trace')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const safeIdx = result.steps.length > 0 ? Math.min(currentStep, result.steps.length - 1) : 0;
  const activeStep = result.steps[safeIdx];

  const completedIndices = useMemo(() => {
    const set = new Set<number>();
    for (let idx = 0; idx < safeIdx; idx++) {
      const st = result.steps[idx]?.detail;
      if (!st) continue;
      for (let pos = st.startSyllableIdx; pos <= st.endSyllableIdx; pos++) {
        set.add(pos);
      }
    }
    return set;
  }, [result.steps, safeIdx]);

  // Vertices to highlight on the SVG Word Graph (either user-selected path or LM path)
  const highlightedVertices = useMemo(() => {
    if (highlightedPathIdx !== null) {
      const p = result.graph.enumeratedPaths.find((item) => item.index === highlightedPathIdx);
      if (p) return p.vertices;
    }
    return result.graph.lmVertices;
  }, [highlightedPathIdx, result.graph.enumeratedPaths, result.graph.lmVertices]);

  return (
    <div className="space-y-6">
      {/* Asymmetric 7/5 Hero */}
      <section className="nb-card-strong p-5 sm:p-7">
        <div className="mb-4 flex items-center justify-between gap-2 flex-wrap">
          <span className="nb-tape font-stamp text-[11px] font-bold uppercase tracking-wider px-3 py-1 rounded text-[var(--navy)] inline-block">
            PHASE 02 • BÀI 3: TÁCH TỪ &amp; ĐỒ THỊ TỪ VỰNG
          </span>
          <span className="font-stamp text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
            Chuẩn form tự luận (mốc 0..n &amp; đồ thị G = (V, E))
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 space-y-4">
            <h1 className="text-[28px] sm:text-[34px] font-black leading-[1.12] tracking-[-0.02em] text-[var(--navy)]">
              Mô phỏng tách từ Longest Matching &amp; Đồ thị đường đi
            </h1>
            <p className="text-sm sm:text-base leading-relaxed max-w-[62ch] text-[var(--text-muted)]">
              Mô phỏng bảng vết chuẩn bài thi với mốc ranh giới{' '}
              <code className="font-stamp font-bold text-[var(--navy)]">0 .. n</code> (s, e), đồng
              thời dựng tập cạnh <strong className="text-[var(--navy)]">E</strong>, vẽ đồ thị có
              hướng <strong className="text-[var(--navy)]">G = (V, E)</strong> và liệt kê tất cả
              các đường đi tách từ từ <strong className="text-[var(--navy)]">v₀ → vₙ</strong>.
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
                  className="inline-flex items-center gap-1.5 text-sm font-bold text-[var(--navy)] underline underline-offset-4 hover:opacity-80 px-1 py-2"
                >
                  <Icon name="article" size={18} />
                  <span>Xem trình bày tự luận chuẩn form</span>
                </a>
              )}
            </div>
          </div>

          <div className="lg:col-span-5 grid grid-cols-2 gap-3">
            <div className="p-4 rounded-xl border-2 bg-[var(--surface)] border-[var(--ink)]">
              <div className="font-stamp text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                Âm tiết (n) / Số cạnh |E|
              </div>
              <div className="font-stamp text-2xl sm:text-3xl font-black tabular-nums text-[var(--navy)] mt-1">
                {result.syllables.length}
                <span className="text-base font-bold text-[var(--text-quiet)]">
                  {' '}
                  / {result.graph.edges.length} cạnh
                </span>
              </div>
            </div>

            <div className="p-4 rounded-xl border-2 bg-[var(--surface)] border-[var(--ink)]">
              <div className="font-stamp text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                Tổng đường đi v₀→vₙ
              </div>
              <div className="font-stamp text-2xl sm:text-3xl font-black tabular-nums text-[var(--navy)] mt-1">
                {result.graph.totalPathCount}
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
                  Kết quả Longest Matching ({input.direction === 'ltr' ? 'Trái → Phải' : 'Phải → Trái'})
                </span>
                <span className="font-stamp text-[11px] font-bold text-white/80 tabular-nums">
                  {result.steps.length} bước • {result.totalTrials} lần tra
                </span>
              </div>
              <div className="font-stamp text-base sm:text-lg font-bold text-white mt-1.5 leading-snug break-words">
                {result.validationError ? '—' : result.bracketSentence}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Presets & Input Card */}
      <section className="nb-card p-5 sm:p-6 space-y-5" aria-labelledby="lm-config-heading">
        <div>
          <h2 id="lm-config-heading" className="text-xl font-extrabold text-[var(--navy)]">
            Dữ liệu đầu vào &amp; Từ điển (Dict)
          </h2>
          <p className="text-sm text-[var(--text-muted)]">
            Chọn ngay <strong>Đề 2: sinh viên học xử lý dữ liệu</strong> (khớp 100% 3 ảnh mẫu) hoặc
            tự nhập câu và từ điển của bạn.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {LONGEST_MATCHING_PRESETS.map((preset) => {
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

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 space-y-4">
            <div className="space-y-2">
              <label htmlFor="lm-sentence" className="block text-sm font-extrabold text-[var(--navy)]">
                Câu tiếng Việt cần tách từ
              </label>
              <input
                id="lm-sentence"
                type="text"
                value={input.sentence}
                onChange={(e) => updateInput('sentence', e.target.value)}
                placeholder="Ví dụ: sinh viên học xử lý dữ liệu"
                className="nb-input font-stamp text-sm font-semibold"
              />
            </div>

            <div className="space-y-2">
              <span className="block text-sm font-extrabold text-[var(--navy)]">
                Hướng duyệt cửa sổ (mốc ranh giới 0 .. n)
              </span>
              <div className="grid grid-cols-2 gap-2.5" role="radiogroup" aria-label="Hướng quét">
                {(
                  [
                    { value: 'ltr', label: 'Trái sang phải (LTR)', sub: 'Chuẩn form bài thi' },
                    { value: 'rtl', label: 'Phải sang trái (RTL)', sub: 'So sánh nhập nhằng' },
                  ] as { value: ScanDirection; label: string; sub: string }[]
                ).map((opt) => {
                  const isSelected = input.direction === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      onClick={() => updateInput('direction', opt.value)}
                      className="nb-focus min-h-[54px] px-3 py-2 rounded-xl border-2 cursor-pointer transition-all flex flex-col items-center justify-center"
                      style={{
                        backgroundColor: isSelected ? 'var(--navy)' : 'var(--surface)',
                        color: isSelected ? 'var(--surface)' : 'var(--navy)',
                        borderColor: isSelected ? 'var(--deep-navy)' : 'var(--ink)',
                        boxShadow: isSelected ? '3px 3px 0 var(--accent)' : 'var(--shadow-sm)',
                      }}
                    >
                      <span className="text-sm font-extrabold">{opt.label}</span>
                      <span
                        className="font-stamp text-[11px] font-bold"
                        style={{ color: isSelected ? 'var(--accent)' : 'var(--text-muted)' }}
                      >
                        {opt.sub}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <label className="flex items-center gap-2.5 cursor-pointer min-h-[36px]">
              <input
                type="checkbox"
                checked={input.lowercase}
                onChange={(e) => updateInput('lowercase', e.target.checked)}
                className="w-4 h-4 accent-[var(--navy)] cursor-pointer"
              />
              <span className="text-xs font-semibold text-[var(--text)]">
                Chuẩn hóa chữ thường khi tra từ điển
              </span>
            </label>
          </div>

          <div className="lg:col-span-5 space-y-2">
            <label htmlFor="lm-dict" className="block text-sm font-extrabold text-[var(--navy)]">
              Từ điển Dict ({result.dictionaryEntries.length} mục từ)
            </label>
            <textarea
              id="lm-dict"
              rows={7}
              value={input.dictionaryText}
              onChange={(e) => updateInput('dictionaryText', e.target.value)}
              placeholder="Mỗi từ một dòng (hoặc ngăn cách bằng dấu phẩy)..."
              className="nb-input font-stamp text-sm resize-y"
            />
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
            <h3 className="font-extrabold text-base">Chưa thể chạy tách từ</h3>
            <p className="text-sm font-medium text-[var(--text)]">{result.validationError}</p>
          </div>
        </div>
      )}

      {/* Interactive Step-by-Step Trace */}
      {!result.validationError && activeStep && (
        <section id="lm-trace" className="nb-card p-5 sm:p-6 space-y-6" aria-labelledby="lm-trace-h">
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
                PHẦN I • MÔ PHỎNG BẢNG VẾT (s, e)
              </span>
              <h2 id="lm-trace-h" className="text-xl font-extrabold text-[var(--navy)]">
                Quét mốc ranh giới 0 .. {result.syllables.length} &amp; Tra từ điển
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-3 text-xs font-bold">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3.5 h-3.5 rounded border-2 bg-[var(--accent)] border-[var(--ink)] inline-block" />
                <span className="text-[var(--text-muted)]">Từ chọn ở bước này</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3.5 h-3.5 rounded border-2 bg-[var(--success-surface)] border-[var(--success)] inline-block" />
                <span className="text-[var(--text-muted)]">Đã tách xong</span>
              </span>
            </div>
          </div>

          <StepPlayer
            steps={result.steps.map((s) => ({
              index: s.index,
              label: `[${s.detail.s}..${s.detail.e}] ${s.detail.matchedPhrase}`,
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
              setCurrentStep((p) => Math.min(result.steps.length - 1, p + 1));
            }}
            onTogglePlay={() => {
              if (currentStep >= result.steps.length - 1) {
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

          {/* Boundary-indexed Syllable Strip matching notebook header: 0 sinh(w0) 1 viên(w1) ... n */}
          <div className="p-4 sm:p-5 rounded-xl border-2 bg-[var(--shell)] border-[var(--ink)] overflow-x-auto">
            <p className="font-stamp text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)] mb-3">
              Chuỗi đánh mốc ranh giới (0 .. {result.syllables.length}) và chỉ số âm tiết (w₀ .. w
              {result.syllables.length - 1})
            </p>
            <div className="flex flex-wrap items-center gap-y-3 gap-x-1">
              {result.syllables.map((syl, idx) => {
                const isInActive =
                  idx >= activeStep.detail.startSyllableIdx &&
                  idx <= activeStep.detail.endSyllableIdx;
                const isDone = completedIndices.has(idx);
                const isStartMarker = idx === activeStep.detail.s;

                return (
                  <div key={`${syl}-${idx}`} className="inline-flex items-center gap-1">
                    {/* Boundary marker idx */}
                    <span
                      className="font-stamp text-xs font-black w-6 h-6 rounded-full border-2 inline-flex items-center justify-center tabular-nums"
                      style={{
                        backgroundColor: isStartMarker ? 'var(--navy)' : 'var(--surface)',
                        color: isStartMarker ? 'var(--accent)' : 'var(--text-muted)',
                        borderColor: isStartMarker ? 'var(--deep-navy)' : 'var(--border-input)',
                      }}
                      title={`Mốc ranh giới ${idx} (v${idx})`}
                    >
                      {idx}
                    </span>

                    {/* Syllable Box */}
                    <div className="flex flex-col items-center">
                      <span
                        className="font-stamp px-3 py-1.5 rounded-lg border-2 text-sm font-bold transition-all"
                        style={{
                          backgroundColor: isInActive
                            ? 'var(--accent)'
                            : isDone
                              ? 'var(--success-surface)'
                              : 'var(--surface)',
                          borderColor: isInActive
                            ? 'var(--ink)'
                            : isDone
                              ? 'var(--success)'
                              : 'var(--border-input)',
                          color: 'var(--navy)',
                          boxShadow: isInActive ? '2px 2px 0 var(--deep-navy)' : 'none',
                        }}
                      >
                        {syl}
                      </span>
                      <span className="font-stamp text-[10px] font-bold text-[var(--text-muted)] mt-0.5">
                        w{idx}
                      </span>
                    </div>
                  </div>
                );
              })}

              {/* Final boundary marker n */}
              <span
                className="font-stamp text-xs font-black w-6 h-6 rounded-full border-2 inline-flex items-center justify-center tabular-nums self-start mt-1.5"
                style={{
                  backgroundColor:
                    activeStep.detail.e === result.syllables.length
                      ? 'var(--navy)'
                      : 'var(--surface)',
                  color:
                    activeStep.detail.e === result.syllables.length
                      ? 'var(--accent)'
                      : 'var(--text-muted)',
                  borderColor:
                    activeStep.detail.e === result.syllables.length
                      ? 'var(--deep-navy)'
                      : 'var(--border-input)',
                }}
                title={`Mốc kết thúc ${result.syllables.length} (v${result.syllables.length})`}
              >
                {result.syllables.length}
              </span>
            </div>
          </div>

          {/* Active Step Trial Table & Transition Note (7/5 Grid) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div
              className="lg:col-span-7 p-5 rounded-xl border-2 bg-[var(--surface)] border-[var(--ink)] space-y-3"
              style={{ boxShadow: 'var(--shadow-sm)' }}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-stamp text-xs font-bold uppercase tracking-wider text-[var(--navy)]">
                  Chi tiết bảng vết Bước {activeStep.index + 1} (s = {activeStep.detail.s})
                </span>
                <span className="font-stamp text-xs font-bold text-[var(--text-muted)] tabular-nums">
                  {activeStep.detail.trials.length} dòng thử
                </span>
              </div>

              <div className="overflow-x-auto rounded-lg border border-[var(--border-input)]">
                <table className="w-full text-left border-collapse text-xs sm:text-sm">
                  <thead>
                    <tr className="bg-[var(--canvas)] border-b border-[var(--ink)] font-stamp text-[11px] uppercase text-[var(--navy)]">
                      <th className="py-2 px-2.5 text-center">s</th>
                      <th className="py-2 px-2.5 text-center">e</th>
                      <th className="py-2 px-2.5">Chuỗi con s..e</th>
                      <th className="py-2 px-2.5 text-center">Dict?</th>
                      <th className="py-2 px-2.5">TT ds words</th>
                    </tr>
                  </thead>
                  <tbody>
                    {activeStep.detail.trials.map((tr, tIdx) => (
                      <tr
                        key={tIdx}
                        className="border-b last:border-b-0 border-[var(--border-subtle)]"
                        style={{
                          backgroundColor: tr.found
                            ? 'var(--success-surface)'
                            : tr.isFallback
                              ? 'var(--warning-cream)'
                              : 'var(--surface)',
                        }}
                      >
                        <td className="py-2 px-2.5 text-center font-stamp font-bold tabular-nums">
                          {tr.s}
                        </td>
                        <td className="py-2 px-2.5 text-center font-stamp font-bold tabular-nums">
                          {tr.e}
                        </td>
                        <td className="py-2 px-2.5 font-stamp">
                          <span className="font-bold text-[var(--navy)]">
                            {tr.found || tr.isFallback ? `'${tr.phrase}'` : tr.wordRangeLabel}
                          </span>
                          {!tr.found && !tr.isFallback && (
                            <span className="text-[11px] text-[var(--text-muted)] block">
                              "{tr.phrase}"
                            </span>
                          )}
                        </td>
                        <td
                          className="py-2 px-2.5 text-center font-bold"
                          style={{
                            color: tr.found
                              ? 'var(--success)'
                              : tr.isFallback
                                ? 'var(--navy)'
                                : 'var(--danger)',
                          }}
                        >
                          {tr.found ? 'Có' : tr.isFallback ? 'Lấy đơn' : 'Không'}
                        </td>
                        <td className="py-2 px-2.5 font-stamp text-xs text-[var(--navy)]">
                          [{tr.wordsSnapshot.map((w) => `'${w}'`).join(', ')}]
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="p-2.5 px-3.5 rounded-lg border-2 border-dashed border-[var(--navy)] bg-[var(--shell)] font-stamp text-xs font-bold text-[var(--navy)]">
                ⇒ Cập nhật sau bước {activeStep.index + 1}: {activeStep.detail.transitionNote}
              </div>
            </div>

            <div
              className="lg:col-span-5 p-5 rounded-xl border-2 bg-[var(--paper)] border-[var(--ink)] flex flex-col justify-between gap-4"
              style={{ boxShadow: 'var(--shadow-sm)' }}
            >
              <div className="space-y-3">
                <span className="font-stamp text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  Tóm tắt Bước {activeStep.index + 1}
                </span>
                <div className="p-3 rounded-lg border bg-[var(--surface)] border-[var(--border-subtle)]">
                  <FormulaBlock latex={activeStep.formulaLatex} />
                </div>
                <p className="text-sm text-[var(--text)] leading-relaxed">{activeStep.explanation}</p>
              </div>

              <div
                className="p-3.5 rounded-lg border-2 space-y-1.5"
                style={{ backgroundColor: 'var(--navy)', borderColor: 'var(--deep-navy)' }}
              >
                <div className="font-stamp text-[11px] font-bold uppercase tracking-wider text-[var(--accent)]">
                  Danh sách words hiện tại
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {activeStep.detail.wordsSoFar.map((w, wIdx) => (
                    <span
                      key={`${w}-${wIdx}`}
                      className="font-stamp text-xs font-bold px-2.5 py-1 rounded bg-white/15 text-white border border-white/25"
                    >
                      [{w}]
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Interactive Directed Word Graph G = (V, E) & All Paths */}
      {!result.validationError && (
        <section className="nb-card p-5 sm:p-6 space-y-5" aria-labelledby="lm-graph-h">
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
                PHẦN II • ĐỒ THỊ TÁCH TỪ G = (V, E)
              </span>
              <h2 id="lm-graph-h" className="text-xl font-extrabold text-[var(--navy)]">
                Đồ thị có hướng &amp; Tất cả đường đi từ v₀ → v{result.syllables.length}
              </h2>
            </div>

            {highlightedPathIdx !== null && (
              <button
                type="button"
                onClick={() => setHighlightedPathIdx(null)}
                className="nb-btn nb-btn-secondary !min-h-[40px] !px-3 !text-xs self-start sm:self-auto"
              >
                <Icon name="restart_alt" size={16} />
                <span>Hiện lại đường Longest Matching</span>
              </button>
            )}
          </div>

          {/* Vertex & Edge Set E */}
          <div className="p-4 rounded-xl border-2 bg-[var(--shell)] border-[var(--ink)] space-y-2">
            <div className="font-stamp text-xs font-bold text-[var(--navy)]">
              Đánh đỉnh:{' '}
              {result.syllables.map((s, i) => `v${i} ${s}`).join(' ')} v{result.syllables.length}
            </div>
            <div className="p-2.5 rounded-lg border bg-[var(--surface)] border-[var(--border-subtle)]">
              <FormulaBlock latex={`\\small ${result.graph.edgesSetLatex}`} />
            </div>
          </div>

          {/* SVG Directed Word Graph */}
          <div className="p-4 rounded-xl border-2 bg-[var(--surface)] border-[var(--ink)] space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
              <span className="text-[var(--text-muted)]">
                Đang highlight:{' '}
                <strong className="font-stamp text-[var(--navy)]">
                  {highlightedVertices.map((v) => `v${v}`).join(' → ')}
                </strong>
              </span>
              <div className="flex flex-wrap items-center gap-3">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3.5 h-3.5 rounded border-2 bg-[var(--accent)] border-[var(--ink)] inline-block" />
                  <span className="text-[var(--text-muted)]">Đường đi đang chọn</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3.5 h-3.5 rounded border-2 bg-[var(--paper)] border-[var(--border-input)] inline-block" />
                  <span className="text-[var(--text-muted)]">Cạnh khả dĩ khác trong E</span>
                </span>
              </div>
            </div>
            <WordGraphSvg
              vertexCount={result.graph.vertexCount}
              edges={result.graph.edges}
              highlightedVertices={highlightedVertices}
            />
          </div>

          {/* Interactive All-Paths List */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-base font-extrabold text-[var(--navy)]">
                Tất cả đường đi từ v₀ → v{result.syllables.length} ({result.graph.totalPathCount}{' '}
                cách tách — nhấn vào dòng để chiếu lên đồ thị)
              </h3>
              {result.graph.pathsTruncated && (
                <span className="font-stamp text-xs font-bold text-[var(--text-muted)]">
                  Đang hiển thị {result.graph.enumeratedPaths.length} / {result.graph.totalPathCount}{' '}
                  đường đầu tiên
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {result.graph.enumeratedPaths.map((p) => {
                const isSelected =
                  highlightedPathIdx === p.index || (highlightedPathIdx === null && p.isLmPath);
                return (
                  <button
                    key={p.index}
                    type="button"
                    onClick={() => setHighlightedPathIdx(p.index)}
                    className="nb-focus text-left p-3 rounded-xl border-2 cursor-pointer transition-all space-y-1"
                    style={{
                      backgroundColor: isSelected ? 'var(--warning-cream)' : 'var(--surface)',
                      borderColor: isSelected ? 'var(--navy)' : 'var(--border-input)',
                      boxShadow: isSelected ? '2px 2px 0 var(--deep-navy)' : 'none',
                    }}
                  >
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span className="font-stamp text-xs font-bold text-[var(--navy)]">
                        #{p.index}. {p.vertexChainText}
                      </span>
                      <div className="flex items-center gap-1">
                        {p.isLmPath && (
                          <span className="font-stamp text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-[var(--navy)] text-[var(--accent)]">
                            Longest Matching
                          </span>
                        )}
                        {p.isShortestPath && (
                          <span className="font-stamp text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-[var(--success-surface)] text-[var(--success)] border border-[var(--success)]">
                            Ít từ nhất ({p.wordCount})
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="font-stamp text-xs sm:text-sm font-semibold text-[var(--text)]">
                      {p.bracketText}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* 2-Mode Standardized Essay Solution matching the 3 Reference Photos */}
      {!result.validationError && (
        <EssayTabsShell
          title="Bài giải tự luận chuẩn form bài thi (Bảng vết s, e + Đồ thị G=(V,E) + Đường đi)"
          subtitle="Chuẩn hóa 100% theo bố cục bài làm mẫu: bảng 6 cột (Bước | s | e | Chuỗi con | Dict? | TT ds words), tập cạnh E, đồ thị có hướng và liệt kê đường đi v₀ → vₙ."
          cleanHeaderTitle={`Bài làm hoàn chỉnh — "${input.sentence.trim()}"`}
          plainTextToCopy={result.essay.plainTextEssay}
          cleanContent={
            <>
              {/* PART I: LONGEST MATCHING TRACE TABLE (matching longestmatching3.jpg) */}
              <div className="space-y-3">
                <h4 className="text-base font-extrabold text-[var(--navy)]">
                  Phần I. Thuật toán Longest Matching (Bảng vết chuẩn 6 cột)
                </h4>
                <div className="p-3 rounded-xl border bg-[var(--paper)] border-[var(--border-subtle)] font-stamp text-sm text-[var(--navy)] overflow-x-auto">
                  {result.syllables.map((s, i) => `${i} ${s} (w${i})`).join('  ')}{' '}
                  {result.syllables.length}
                </div>

                <div className="overflow-x-auto rounded-xl border-2 border-[var(--ink)] bg-[var(--surface)]">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b-2 border-[var(--ink)] bg-[var(--canvas)]">
                        <th className="py-2.5 px-3 font-stamp text-xs font-bold uppercase text-[var(--navy)] text-center">
                          Bước
                        </th>
                        <th className="py-2.5 px-3 font-stamp text-xs font-bold uppercase text-[var(--navy)] text-center">
                          s
                        </th>
                        <th className="py-2.5 px-3 font-stamp text-xs font-bold uppercase text-[var(--navy)] text-center">
                          e
                        </th>
                        <th className="py-2.5 px-3 font-stamp text-xs font-bold uppercase text-[var(--navy)]">
                          Chuỗi con s..e đang xét
                        </th>
                        <th className="py-2.5 px-3 font-stamp text-xs font-bold uppercase text-[var(--navy)] text-center">
                          Có trong Dict?
                        </th>
                        <th className="py-2.5 px-3 font-stamp text-xs font-bold uppercase text-[var(--navy)]">
                          TT ds words
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {result.steps.map((st) => (
                        <Fragment key={st.index}>
                          {st.detail.trials.map((tr, trIdx) => (
                            <tr
                              key={`${st.index}-${trIdx}`}
                              className="border-b border-[var(--border-subtle)]"
                              style={{
                                backgroundColor: tr.found
                                  ? 'var(--success-surface)'
                                  : tr.isFallback
                                    ? 'var(--warning-cream)'
                                    : 'var(--surface)',
                              }}
                            >
                              {trIdx === 0 && (
                                <td
                                  rowSpan={st.detail.trials.length}
                                  className="py-2.5 px-3 font-stamp text-sm font-black text-center align-top border-r border-[var(--border-subtle)] text-[var(--navy)] bg-[var(--paper)]"
                                >
                                  {st.index + 1}
                                </td>
                              )}
                              <td className="py-2 px-3 font-stamp text-xs sm:text-sm font-bold text-center tabular-nums">
                                {tr.s}
                              </td>
                              <td className="py-2 px-3 font-stamp text-xs sm:text-sm font-bold text-center tabular-nums">
                                {tr.e}
                              </td>
                              <td className="py-2 px-3 font-stamp text-xs sm:text-sm text-[var(--navy)]">
                                {tr.found || tr.isFallback ? (
                                  <strong>'{tr.phrase}'</strong>
                                ) : (
                                  <span>
                                    <strong>{tr.wordRangeLabel}</strong>{' '}
                                    <span className="text-[var(--text-muted)]">("{tr.phrase}")</span>
                                  </span>
                                )}
                              </td>
                              <td
                                className="py-2 px-3 text-xs sm:text-sm font-bold text-center"
                                style={{
                                  color: tr.found
                                    ? 'var(--success)'
                                    : tr.isFallback
                                      ? 'var(--navy)'
                                      : 'var(--danger)',
                                }}
                              >
                                {tr.found ? 'Có' : tr.isFallback ? 'Lấy đơn' : 'Không'}
                              </td>
                              <td className="py-2 px-3 font-stamp text-xs text-[var(--navy)]">
                                [{tr.wordsSnapshot.map((w) => `'${w}'`).join(', ')}]
                              </td>
                            </tr>
                          ))}
                          {/* Step Transition / Stopping Condition Row matching longestmatching3.jpg */}
                          <tr
                            key={`note-${st.index}`}
                            className="border-b-2 border-[var(--ink)] bg-[var(--shell)]"
                          >
                            <td
                              colSpan={6}
                              className="py-2 px-4 font-stamp text-xs font-bold text-[var(--navy)]"
                            >
                              {st.detail.transitionNote}
                            </td>
                          </tr>
                        </Fragment>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="p-3.5 rounded-xl border-2 bg-[var(--shell)] border-[var(--navy)] font-stamp text-sm font-bold text-[var(--navy)]">
                  Chuỗi sau khi tách: → {result.bracketSentence}
                </div>
              </div>

              {/* PART II: GRAPH G = (V, E) & ALL PATHS (matching longestmatching2.jpg & longestmatching1.jpg) */}
              <div className="space-y-3 pt-2 border-t-2 border-[var(--border-subtle)]">
                <h4 className="text-base font-extrabold text-[var(--navy)]">
                  Phần II. Xây dựng đồ thị từ vựng G = (V, E) &amp; Liệt kê đường đi
                </h4>

                <div className="space-y-1.5 text-sm">
                  <p className="font-bold text-[var(--navy)]">
                    1) Xác định đỉnh ranh giới và tập cạnh E:
                  </p>
                  <div className="p-3 rounded-xl border bg-[var(--paper)] border-[var(--border-subtle)] font-stamp text-sm text-[var(--navy)] space-y-2">
                    <div>
                      {result.syllables.map((s, i) => `v${i} ${s}`).join('  ')} v
                      {result.syllables.length}
                    </div>
                    <FormulaBlock latex={`\\small ${result.graph.edgesSetLatex}`} />
                  </div>
                </div>

                <div className="space-y-1.5 text-sm">
                  <p className="font-bold text-[var(--navy)]">2) Biểu diễn đồ thị có hướng:</p>
                  <div className="p-3 rounded-xl border bg-[var(--paper)] border-[var(--border-subtle)]">
                    <WordGraphSvg
                      vertexCount={result.graph.vertexCount}
                      edges={result.graph.edges}
                      highlightedVertices={result.graph.lmVertices}
                    />
                  </div>
                </div>

                <div className="space-y-1.5 text-sm">
                  <p className="font-bold text-[var(--navy)]">
                    3) Tất cả các đường đi từ v₀ → v{result.syllables.length} (
                    {result.graph.totalPathCount} cách tách):
                  </p>
                  <ul className="p-4 rounded-xl border bg-[var(--paper)] border-[var(--border-subtle)] space-y-2.5 font-stamp text-xs sm:text-sm">
                    {result.graph.enumeratedPaths.map((p) => (
                      <li
                        key={p.index}
                        className="pb-2 border-b last:border-b-0 last:pb-0 border-[var(--border-subtle)]"
                      >
                        <div className="font-bold text-[var(--navy)] flex items-center gap-2 flex-wrap">
                          <span>+) {p.vertexChainText}</span>
                          {p.isLmPath && (
                            <span className="text-[10px] uppercase px-1.5 py-0.5 rounded bg-[var(--accent)] text-[var(--navy)] border border-[var(--ink)]">
                              Longest Matching
                            </span>
                          )}
                        </div>
                        <div className="text-[var(--text)] pl-4 mt-0.5">{p.bracketText}</div>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </>
          }
          guidedContent={
            <>
              <div className="p-5 rounded-2xl border-2 bg-[var(--shell)] border-[var(--ink)] space-y-4">
                <div className="flex items-center gap-2">
                  <Icon name="route" size={20} className="text-[var(--navy)]" />
                  <h3 className="text-base font-extrabold text-[var(--navy)]">
                    Quy trình 4 bước giải chuẩn bài thi Tách từ + Đồ thị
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
                    Hướng dẫn chi tiết từng bước bảng vết &amp; kiểm tra tập cạnh E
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
                  {result.steps.map((st, idx) => (
                    <details key={st.index} open={idx === 0} onToggle={syncExpandState}>
                      <summary>
                        <span className="nb-accordion-chevron text-[var(--navy)]" aria-hidden="true">
                          <Icon name="expand_more" size={20} />
                        </span>
                        <span className="font-stamp text-xs font-bold px-2 py-0.5 rounded bg-[var(--navy)] text-[var(--accent)] shrink-0">
                          BƯỚC {st.index + 1}
                        </span>
                        <span className="text-sm font-extrabold text-[var(--navy)] flex-1">
                          s = {st.detail.s} → Khớp e = {st.detail.e} ('{st.detail.matchedPhrase}')
                        </span>
                        <span className="font-stamp text-xs font-bold px-2 py-0.5 rounded border bg-[var(--canvas)] border-[var(--ink)] text-[var(--navy)]">
                          {st.detail.trials.length} dòng bảng
                        </span>
                      </summary>
                      <div className="p-4 sm:p-5 space-y-3 bg-[var(--paper)]">
                        <p className="text-sm text-[var(--text)] leading-relaxed">{st.explanation}</p>
                        <ul className="space-y-1 text-xs font-stamp">
                          {st.detail.trials.map((t, ti) => (
                            <li key={ti} className="text-[var(--text)]">
                              • (s={t.s}, e={t.e}) → {t.wordRangeLabel} ("{t.phrase}"):{' '}
                              <strong
                                style={{
                                  color: t.found
                                    ? 'var(--success)'
                                    : t.isFallback
                                      ? 'var(--navy)'
                                      : 'var(--danger)',
                                }}
                              >
                                {t.found
                                  ? 'CÓ trong Dict → Nạp vào words & dừng vòng này'
                                  : t.isFallback
                                    ? 'Còn 1 âm tiết → Giữ âm tiết đơn'
                                    : 'KHÔNG có → Giảm e xuống 1 đơn vị'}
                              </strong>
                            </li>
                          ))}
                        </ul>
                        <div className="p-3 rounded-lg border-2 bg-[var(--warning-cream)] border-[var(--ink)] text-xs font-bold text-[var(--navy)]">
                          Dòng ghi chuyển bước trên giấy thi: {st.detail.transitionNote}
                        </div>
                      </div>
                    </details>
                  ))}

                  <details onToggle={syncExpandState}>
                    <summary>
                      <span className="nb-accordion-chevron text-[var(--navy)]" aria-hidden="true">
                        <Icon name="expand_more" size={20} />
                      </span>
                      <span className="font-stamp text-xs font-bold px-2 py-0.5 rounded bg-[var(--navy)] text-[var(--accent)] shrink-0">
                        ĐỒ THỊ E
                      </span>
                      <span className="text-sm font-extrabold text-[var(--navy)] flex-1">
                        Cách lập nhanh tập cạnh E ({result.graph.edges.length} cạnh) &amp; kiểm tra
                        đủ {result.graph.totalPathCount} đường đi
                      </span>
                    </summary>
                    <div className="p-4 sm:p-5 space-y-3 bg-[var(--paper)] text-sm">
                      <p className="text-[var(--text)] leading-relaxed">
                        Xét lần lượt từng đỉnh bắt đầu <strong>vᵢ</strong> (từ v₀ đến v
                        {result.syllables.length - 1}), ghép sang phải để tìm mọi cụm từ có trong từ
                        điển:
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 font-stamp text-xs">
                        {result.graph.edges.map((ed, ei) => (
                          <div
                            key={ei}
                            className="p-2.5 rounded-lg border bg-[var(--surface)] border-[var(--border-subtle)] flex items-center justify-between"
                          >
                            <span className="font-bold text-[var(--navy)]">
                              (v{ed.from}, v{ed.to})
                            </span>
                            <span className="text-[var(--text-muted)]">
                              "{ed.label}" ({ed.span} âm tiết)
                            </span>
                          </div>
                        ))}
                      </div>
                      <p className="text-xs font-semibold text-[var(--text-muted)]">
                        Tổng số đường đi từ v₀ đến v{result.syllables.length} tính bằng quy hoạch
                        động là <strong className="text-[var(--navy)]">{result.graph.totalPathCount}</strong>{' '}
                        đường đi — hãy đối chiếu đúng con số này khi viết tay câu 2.3 để chắc chắn
                        không bỏ sót phương án nào!
                      </p>
                    </div>
                  </details>
                </div>
              </div>

              <div className="p-5 rounded-2xl border-2 bg-[var(--paper)] border-[var(--ink)] space-y-3">
                <div className="flex items-center gap-2">
                  <span className="font-stamp text-xs font-bold uppercase tracking-wider px-2.5 py-1 rounded bg-[var(--ink)] text-white">
                    LƯU Ý CHẤM ĐIỂM
                  </span>
                  <h3 className="text-base font-extrabold text-[var(--navy)]">
                    Các lỗi thường gặp cần tránh khi làm bài thi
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

/**
 * Interactive SVG Directed Word Graph (G = (V, E)) matching longestmatching2.jpg
 * with horizontal vertices v0..vn, straight 1-span edges, and curved multi-span arcs.
 */
function WordGraphSvg({
  vertexCount,
  edges,
  highlightedVertices,
}: {
  vertexCount: number;
  edges: WordGraphEdge[];
  highlightedVertices: number[];
}) {
  const uid = useId();
  const arrowNormalId = `${uid}-arrow-normal`;
  const arrowActiveId = `${uid}-arrow-active`;
  const highlightedEdgeKeys = useMemo(() => {
    const set = new Set<string>();
    for (let i = 0; i < highlightedVertices.length - 1; i++) {
      set.add(`${highlightedVertices[i]}-${highlightedVertices[i + 1]}`);
    }
    return set;
  }, [highlightedVertices]);

  const highlightedVertexSet = useMemo(() => new Set(highlightedVertices), [highlightedVertices]);

  const spacing = 118;
  const padX = 52;
  const spineY = 148;
  const width = Math.max(420, padX * 2 + Math.max(0, vertexCount - 1) * spacing);
  const height = 276;

  // Separate multi-syllable edges cleanly: span=2 above, span>=3 below (alternating if overlapping)
  const multiEdges = edges.filter((e) => e.span > 1);
  const singleEdges = edges.filter((e) => e.span === 1);

  return (
    <div className="overflow-x-auto">
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        className="mx-auto block"
        role="img"
        aria-label="Đồ thị có hướng tách từ G = (V, E)"
      >
        <defs>
          <marker
            id={arrowNormalId}
            viewBox="0 0 10 10"
            refX="8.5"
            refY="5"
            markerWidth="7"
            markerHeight="7"
            orient="auto-start-reverse"
          >
            <path d="M 0 1.5 L 10 5 L 0 8.5 z" fill="var(--text-muted)" />
          </marker>
          <marker
            id={arrowActiveId}
            viewBox="0 0 10 10"
            refX="8.5"
            refY="5"
            markerWidth="8"
            markerHeight="8"
            orient="auto-start-reverse"
          >
            <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--navy)" />
          </marker>
        </defs>

        {/* 1-syllable straight spine edges */}
        {singleEdges.map((edge) => {
          const x1 = padX + edge.from * spacing + 21;
          const x2 = padX + edge.to * spacing - 22;
          const midX = (x1 + x2) / 2;
          const isActive = highlightedEdgeKeys.has(`${edge.from}-${edge.to}`);
          const pillW = Math.max(44, edge.label.length * 8 + 14);

          return (
            <g key={`s-${edge.from}-${edge.to}`}>
              <line
                x1={x1}
                y1={spineY}
                x2={x2}
                y2={spineY}
                stroke={isActive ? 'var(--navy)' : 'var(--border-input)'}
                strokeWidth={isActive ? 3.2 : 2}
                markerEnd={isActive ? `url(#${arrowActiveId})` : `url(#${arrowNormalId})`}
              />
              <rect
                x={midX - pillW / 2}
                y={spineY + 10}
                width={pillW}
                height={22}
                rx={5}
                fill={isActive ? 'var(--accent)' : 'var(--paper)'}
                stroke={isActive ? 'var(--ink)' : 'var(--border-input)'}
                strokeWidth={isActive ? 1.8 : 1.2}
              />
              <text
                x={midX}
                y={spineY + 21}
                textAnchor="middle"
                dominantBaseline="central"
                fontSize={11}
                fontWeight={isActive ? 800 : 600}
                fill={isActive ? 'var(--navy)' : 'var(--text-muted)'}
                fontFamily="'Space Grotesk', 'Be Vietnam Pro', sans-serif"
              >
                {edge.label}
              </text>
            </g>
          );
        })}

        {/* Multi-syllable curved arc edges */}
        {multiEdges.map((edge, idx) => {
          const x1 = padX + edge.from * spacing;
          const x2 = padX + edge.to * spacing;
          const midX = (x1 + x2) / 2;
          const isActive = highlightedEdgeKeys.has(`${edge.from}-${edge.to}`);

          // Span 2 arcs curve above; span >= 3 curve below (matching longestmatching2.jpg symmetry!)
          const goBelow = edge.span >= 3 || (edge.span === 2 && idx % 3 === 2);
          const arcLift = Math.min(110, 56 + (edge.span - 2) * 34);
          const startY = spineY + (goBelow ? 20 : -20);
          const endY = spineY + (goBelow ? 21 : -21);
          const ctrlY = spineY + (goBelow ? arcLift + 26 : -(arcLift + 24));
          const labelY = 0.25 * startY + 0.5 * ctrlY + 0.25 * endY;
          const pillW = Math.max(60, edge.label.length * 7.8 + 18);

          return (
            <g key={`m-${edge.from}-${edge.to}`}>
              <path
                d={`M ${x1} ${startY} Q ${midX} ${ctrlY} ${x2} ${endY}`}
                fill="none"
                stroke={isActive ? 'var(--navy)' : 'var(--text-muted)'}
                strokeWidth={isActive ? 3.2 : 2}
                strokeDasharray={isActive ? undefined : '5 3'}
                markerEnd={isActive ? `url(#${arrowActiveId})` : `url(#${arrowNormalId})`}
              />
              <rect
                x={midX - pillW / 2}
                y={labelY - 12}
                width={pillW}
                height={24}
                rx={6}
                fill={isActive ? 'var(--accent)' : 'var(--shell)'}
                stroke={isActive ? 'var(--ink)' : 'var(--ink)'}
                strokeWidth={isActive ? 2 : 1.2}
              />
              <text
                x={midX}
                y={labelY}
                textAnchor="middle"
                dominantBaseline="central"
                fontSize={11.5}
                fontWeight={isActive ? 800 : 700}
                fill="var(--navy)"
                fontFamily="'Space Grotesk', 'Be Vietnam Pro', sans-serif"
              >
                {edge.label}
              </text>
            </g>
          );
        })}

        {/* Vertices v0 .. vn */}
        {Array.from({ length: vertexCount }, (_, v) => {
          const cx = padX + v * spacing;
          const isActive = highlightedVertexSet.has(v);
          return (
            <g key={`v-${v}`} transform={`translate(${cx}, ${spineY})`}>
              <circle cx={2} cy={2} r={19} fill="var(--deep-navy)" />
              <circle
                cx={0}
                cy={0}
                r={19}
                fill={isActive ? 'var(--navy)' : 'var(--surface)'}
                stroke="var(--ink)"
                strokeWidth={2.5}
              />
              <text
                textAnchor="middle"
                dominantBaseline="central"
                y={1}
                fontSize={13}
                fontWeight={800}
                fill={isActive ? 'var(--accent)' : 'var(--navy)'}
                fontFamily="'Space Grotesk', 'Be Vietnam Pro', sans-serif"
              >
                v{v}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
