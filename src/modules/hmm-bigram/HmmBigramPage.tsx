import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { EssayTabsShell } from '../../components/shared/EssayTabsShell';
import { FormulaBlock } from '../../components/shared/FormulaBlock';
import { Icon } from '../../components/shared/Icon';
import { StepPlayer } from '../../components/shared/StepPlayer';
import { runHmmBigram } from '../../engine/modules/hmm-bigram/engine';
import type { HmmBigramInput } from '../../engine/modules/hmm-bigram/engine';
import { HMM_BIGRAM_PRESETS } from '../../engine/modules/hmm-bigram/presets';
import { formatProbability } from '../../engine/modules/ngram/engine';

export function HmmBigramPage() {
  const [input, setInput] = useState<HmmBigramInput>(HMM_BIGRAM_PRESETS[0].input);
  const [activePresetId, setActivePresetId] = useState<string | null>(HMM_BIGRAM_PRESETS[0].id);
  const [selectedCandIdx, setSelectedCandIdx] = useState(0);
  const [currentStep, setCurrentStep] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [matrixTab, setMatrixTab] = useState<'transition' | 'emission'>('transition');
  const [matrixMode, setMatrixMode] = useState<'prob' | 'count'>('prob');
  const [allExpanded, setAllExpanded] = useState(false);
  const accordionRef = useRef<HTMLDivElement>(null);

  const result = useMemo(() => runHmmBigram(input), [input]);

  useEffect(() => {
    setSelectedCandIdx(0);
    setCurrentStep(0);
    setIsPlaying(false);
  }, [
    input.taggedCorpusText,
    input.querySentence,
    input.candidatesText,
    input.includeEndTransition,
    input.lowercaseWords,
  ]);

  const activeCandidate =
    result.candidates[Math.min(selectedCandIdx, Math.max(0, result.candidates.length - 1))] ?? null;

  useEffect(() => {
    if (!isPlaying || !activeCandidate || activeCandidate.steps.length === 0) return;
    const timer = window.setInterval(() => {
      setCurrentStep((prev) => {
        if (prev >= activeCandidate.steps.length - 1) {
          setIsPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 1150);
    return () => window.clearInterval(timer);
  }, [isPlaying, activeCandidate]);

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
    const found = HMM_BIGRAM_PRESETS.find((p) => p.id === id);
    if (!found) return;
    setActivePresetId(found.id);
    setInput({ ...found.input });
  };

  const updateInput = <K extends keyof HmmBigramInput>(key: K, value: HmmBigramInput[K]) => {
    setActivePresetId(null);
    setInput((prev) => ({ ...prev, [key]: value }));
  };

  const handleStartSimulation = () => {
    setCurrentStep(0);
    if (activeCandidate && activeCandidate.steps.length > 1) {
      setIsPlaying(true);
    }
    document.getElementById('hmm-trace')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const safeStepIdx =
    activeCandidate && activeCandidate.steps.length > 0
      ? Math.min(currentStep, activeCandidate.steps.length - 1)
      : 0;
  const activeStep = activeCandidate?.steps[safeStepIdx] ?? null;
  const winner = result.candidates.find((c) => c.id === result.winnerCandidateId) ?? null;

  const activeMatrixData =
    matrixTab === 'transition' ? result.transitionMatrix : result.emissionMatrix;

  return (
    <div className="space-y-6">
      {/* Asymmetric 7/5 Hero */}
      <section className="nb-card-strong p-5 sm:p-7">
        <div className="mb-4 flex items-center justify-between gap-2 flex-wrap">
          <span className="nb-tape font-stamp text-[11px] font-bold uppercase tracking-wider px-3 py-1 rounded text-[var(--navy)] inline-block">
            PHASE 03 • BÀI 4: GÁN NHÃN TỪ LOẠI (POS)
          </span>
          <span className="font-stamp text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
            Mô hình Markov ẩn (HMM Bigram)
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 space-y-4">
            <h1 className="text-[28px] sm:text-[34px] font-black leading-[1.12] tracking-[-0.02em] text-[var(--navy)]">
              Mô phỏng gán nhãn từ loại HMM Bigram
            </h1>
            <p className="text-sm sm:text-base leading-relaxed max-w-[60ch] text-[var(--text-muted)]">
              Tính ma trận xác suất chuyển tiếp{' '}
              <strong className="text-[var(--navy)]">P(tᵢ | tᵢ₋₁)</strong> và xác suất phát xạ{' '}
              <strong className="text-[var(--navy)]">P(wᵢ | tᵢ)</strong> từ ngữ liệu gán nhãn, sau
              đó so sánh xác suất đồng thời <strong className="text-[var(--navy)]">P(T, W)</strong>{' '}
              giữa các phương án để giải nhập nhằng từ loại.
            </p>
            <div className="pt-1 flex flex-col sm:flex-row sm:items-center gap-3">
              <button
                type="button"
                onClick={handleStartSimulation}
                disabled={Boolean(result.validationError) || !activeCandidate}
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
                  <span>Xem trình bày tự luận</span>
                </a>
              )}
            </div>
          </div>

          <div className="lg:col-span-5 grid grid-cols-2 gap-3">
            <div className="p-4 rounded-xl border-2 bg-[var(--surface)] border-[var(--ink)]">
              <div className="font-stamp text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                Số câu / Tập nhãn
              </div>
              <div className="font-stamp text-2xl sm:text-3xl font-black tabular-nums text-[var(--navy)] mt-1">
                {result.parsedCorpus.length}
                <span className="text-base font-bold text-[var(--text-quiet)]">
                  {' '}
                  / {result.tags.length} nhãn
                </span>
              </div>
            </div>

            <div className="p-4 rounded-xl border-2 bg-[var(--surface)] border-[var(--ink)]">
              <div className="font-stamp text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                Phương án so sánh
              </div>
              <div className="font-stamp text-2xl sm:text-3xl font-black tabular-nums text-[var(--navy)] mt-1">
                {result.candidates.length}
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
                  Phương án tối ưu (argmax P(T, W))
                </span>
                {winner && (
                  <span className="font-stamp text-xs font-bold text-white/85 tabular-nums">
                    P = {formatProbability(winner.jointProbability, 6)}
                  </span>
                )}
              </div>
              <div className="font-stamp text-xl sm:text-2xl font-black text-white mt-1">
                {result.validationError
                  ? '—'
                  : winner
                    ? winner.label
                    : 'Tất cả phương án có P = 0'}
              </div>
              {winner && (
                <div className="font-stamp text-xs text-white/80 mt-1">
                  {result.queryWords.map((w, i) => `${w}/${winner.tags[i]}`).join('  ')}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Input & Presets Section */}
      <section className="nb-card p-5 sm:p-6 space-y-5" aria-labelledby="hmm-config-heading">
        <div>
          <h2 id="hmm-config-heading" className="text-xl font-extrabold text-[var(--navy)]">
            Ngữ liệu gán nhãn &amp; Các phương án kiểm tra
          </h2>
          <p className="text-sm text-[var(--text-muted)]">
            Chọn ngay đề ôn thi <strong>POS-02 (Lan cân đường)</strong> hoặc ví dụ Slide Bài 4.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {HMM_BIGRAM_PRESETS.map((preset) => {
            const isSelected = activePresetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleSelectPreset(preset.id)}
                className="nb-focus text-left p-4 rounded-xl border-2 cursor-pointer transition-all space-y-1.5"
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
          {/* Left 7: Tagged Corpus */}
          <div className="lg:col-span-7 space-y-2">
            <label htmlFor="hmm-corpus" className="block text-sm font-extrabold text-[var(--navy)]">
              Ngữ liệu huấn luyện đã gán nhãn (định dạng từ/NHÃN)
            </label>
            <textarea
              id="hmm-corpus"
              rows={7}
              value={input.taggedCorpusText}
              onChange={(e) => updateInput('taggedCorpusText', e.target.value)}
              placeholder="Ví dụ: <s> Lan/Np cân/V đường/N </s>"
              className="nb-input font-stamp text-sm resize-y"
            />
            <p className="text-xs text-[var(--text-muted)]">
              Mỗi câu một dòng; có thể ghi hoặc không ghi thẻ biên{' '}
              <code className="font-stamp font-bold">&lt;s&gt;</code> /{' '}
              <code className="font-stamp font-bold">&lt;/s&gt;</code> (hệ thống tự chuẩn hóa).
            </p>
          </div>

          {/* Right 5: Query + Candidate tag sequences + Options */}
          <div className="lg:col-span-5 space-y-4">
            <div className="space-y-2">
              <label htmlFor="hmm-query" className="block text-sm font-extrabold text-[var(--navy)]">
                Câu kiểm tra W
              </label>
              <input
                id="hmm-query"
                type="text"
                value={input.querySentence}
                onChange={(e) => updateInput('querySentence', e.target.value)}
                placeholder="Ví dụ: Lan cân đường"
                className="nb-input font-stamp text-sm font-semibold"
              />
            </div>

            <div className="space-y-2">
              <label
                htmlFor="hmm-candidates"
                className="block text-sm font-extrabold text-[var(--navy)]"
              >
                Các phương án gán nhãn cần so sánh (mỗi dòng 1 chuỗi nhãn)
              </label>
              <textarea
                id="hmm-candidates"
                rows={3}
                value={input.candidatesText}
                onChange={(e) => updateInput('candidatesText', e.target.value)}
                placeholder={'Np V N\nNp N N'}
                className="nb-input font-stamp text-sm resize-y"
              />
            </div>

            <div className="p-3.5 rounded-xl border-2 bg-[var(--shell)] border-[var(--border-subtle)] space-y-2">
              <label className="flex items-start gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={input.includeEndTransition}
                  onChange={(e) => updateInput('includeEndTransition', e.target.checked)}
                  className="mt-1 w-4 h-4 accent-[var(--navy)] cursor-pointer"
                />
                <span className="text-xs leading-snug">
                  <strong className="text-[var(--navy)]">
                    Nhân thêm xác suất kết thúc P(&lt;/s&gt; | tₘ)
                  </strong>
                  <span className="block text-[var(--text-muted)]">
                    Tắt nếu đề bài chỉ nhân đến hết từ cuối cùng wₘ.
                  </span>
                </span>
              </label>

              <label className="flex items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={input.lowercaseWords}
                  onChange={(e) => updateInput('lowercaseWords', e.target.checked)}
                  className="w-4 h-4 accent-[var(--navy)] cursor-pointer"
                />
                <span className="text-xs font-semibold text-[var(--text)]">
                  Chuyển từ về chữ thường (giữ nguyên hoa/thường thẻ nhãn)
                </span>
              </label>
            </div>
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
            <h3 className="font-extrabold text-base">Chưa thể tính HMM Bigram</h3>
            <p className="text-sm font-medium text-[var(--text)]">{result.validationError}</p>
          </div>
        </div>
      )}

      {/* Candidate Comparison + Step-by-Step Trace */}
      {!result.validationError && (
        <section id="hmm-trace" className="nb-card p-5 sm:p-6 space-y-6" aria-labelledby="hmm-trace-h">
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
                SO SÁNH PHƯƠNG ÁN &amp; MÔ PHỎNG
              </span>
              <h2 id="hmm-trace-h" className="text-xl font-extrabold text-[var(--navy)]">
                Tính xác suất đồng thời P(T, W) cho từng phương án
              </h2>
            </div>

            {result.viterbiBest && (
              <div className="font-stamp text-xs font-bold px-3 py-1.5 rounded-lg border-2 bg-[var(--shell)] border-[var(--ink)] text-[var(--navy)]">
                Đối chiếu Viterbi: ({result.viterbiBest.tags.join(', ')})
              </div>
            )}
          </div>

          {/* Clickable Candidate Selector Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {result.candidates.map((cand, idx) => {
              const isSelected = idx === selectedCandIdx;
              const isWinner = cand.id === result.winnerCandidateId;
              return (
                <button
                  key={cand.id}
                  type="button"
                  onClick={() => {
                    setSelectedCandIdx(idx);
                    setCurrentStep(0);
                    setIsPlaying(false);
                  }}
                  className="nb-focus text-left p-4 rounded-xl border-2 cursor-pointer transition-all space-y-2"
                  style={{
                    backgroundColor: isSelected ? 'var(--shell)' : 'var(--surface)',
                    borderColor: isWinner ? 'var(--navy)' : 'var(--ink)',
                    boxShadow: isSelected ? '4px 4px 0 var(--accent)' : 'var(--shadow-sm)',
                  }}
                >
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="font-stamp text-sm font-black text-[var(--navy)]">
                      {cand.label}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {isWinner && (
                        <span className="font-stamp text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-[var(--accent)] text-[var(--navy)] border border-[var(--ink)]">
                          TỐI ƯU
                        </span>
                      )}
                      {isSelected && (
                        <span className="font-stamp text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-[var(--navy)] text-white">
                          ĐANG XEM
                        </span>
                      )}
                    </div>
                  </div>

                  {cand.lengthMismatchError ? (
                    <p className="text-xs font-bold text-[var(--danger)]">
                      {cand.lengthMismatchError}
                    </p>
                  ) : (
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-xs text-[var(--text-muted)]">
                        {result.queryWords.map((w, wi) => `${w}/${cand.tags[wi]}`).join(' ')}
                      </span>
                      <span
                        className="font-stamp text-lg font-black tabular-nums"
                        style={{ color: cand.hasZero ? 'var(--danger)' : 'var(--navy)' }}
                      >
                        {formatProbability(cand.jointProbability, 6)}
                      </span>
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          {/* StepPlayer & Step Details for selected Candidate */}
          {activeCandidate && !activeCandidate.lengthMismatchError && activeStep && (
            <div className="space-y-4">
              <StepPlayer
                steps={activeCandidate.steps.map((s) => ({
                  index: s.index,
                  label: s.detail.isEndStep ? '</s>' : `${s.detail.word}/${s.detail.tag}`,
                  status: s.status,
                }))}
                currentStep={safeStepIdx}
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
                  setCurrentStep((p) => Math.min(activeCandidate.steps.length - 1, p + 1));
                }}
                onTogglePlay={() => {
                  if (safeStepIdx >= activeCandidate.steps.length - 1) {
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

              {/* Active Word + Tag Transition Diagram */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                <div
                  className="lg:col-span-7 p-5 rounded-xl border-2 space-y-3"
                  style={{
                    backgroundColor: activeStep.detail.isZero
                      ? 'var(--error-surface)'
                      : 'var(--surface)',
                    borderColor: activeStep.detail.isZero ? 'var(--danger)' : 'var(--ink)',
                    boxShadow: 'var(--shadow-sm)',
                  }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-stamp text-xs font-bold uppercase tracking-wider text-[var(--navy)]">
                      {activeCandidate.id} — {activeStep.title}
                    </span>
                    <span
                      className="font-stamp text-xs font-bold px-2 py-0.5 rounded border tabular-nums"
                      style={{
                        backgroundColor: activeStep.detail.isZero
                          ? 'var(--danger)'
                          : 'var(--success-surface)',
                        color: activeStep.detail.isZero ? '#FFFFFF' : 'var(--success)',
                        borderColor: activeStep.detail.isZero
                          ? 'var(--danger)'
                          : 'var(--success)',
                      }}
                    >
                      Bước = {formatProbability(activeStep.detail.stepProb)}
                    </span>
                  </div>

                  <div className="p-3.5 rounded-lg border bg-[var(--paper)] border-[var(--border-subtle)]">
                    <FormulaBlock latex={activeStep.formulaLatex} />
                  </div>
                  <p className="text-sm text-[var(--text)] leading-relaxed">
                    {activeStep.explanation}
                  </p>
                </div>

                <div
                  className="lg:col-span-5 p-5 rounded-xl border-2 bg-[var(--paper)] border-[var(--ink)] flex flex-col justify-between gap-3"
                  style={{ boxShadow: 'var(--shadow-sm)' }}
                >
                  <div className="grid grid-cols-2 gap-3">
                    <div className="p-3 rounded-lg border bg-[var(--surface)] border-[var(--border-subtle)]">
                      <div className="font-stamp text-[10px] font-bold uppercase text-[var(--text-muted)]">
                        Chuyển tiếp P({activeStep.detail.tag} | {activeStep.detail.prevTag})
                      </div>
                      <div className="font-stamp text-xl font-black tabular-nums text-[var(--navy)] mt-1">
                        {activeStep.detail.transNum}/{activeStep.detail.transDen}
                      </div>
                      <div className="font-stamp text-xs font-bold text-[var(--text-muted)] tabular-nums">
                        = {formatProbability(activeStep.detail.transProb)}
                      </div>
                    </div>

                    <div className="p-3 rounded-lg border bg-[var(--surface)] border-[var(--border-subtle)]">
                      <div className="font-stamp text-[10px] font-bold uppercase text-[var(--text-muted)]">
                        {activeStep.detail.isEndStep
                          ? 'Kết thúc câu'
                          : `Phát xạ P(${activeStep.detail.word} | ${activeStep.detail.tag})`}
                      </div>
                      <div className="font-stamp text-xl font-black tabular-nums text-[var(--navy)] mt-1">
                        {activeStep.detail.isEndStep
                          ? '—'
                          : `${activeStep.detail.emitNum}/${activeStep.detail.emitDen}`}
                      </div>
                      <div className="font-stamp text-xs font-bold text-[var(--text-muted)] tabular-nums">
                        {activeStep.detail.isEndStep
                          ? 'Chỉ có chuyển tiếp'
                          : `= ${formatProbability(activeStep.detail.emitProb)}`}
                      </div>
                    </div>
                  </div>

                  <div
                    className="p-3.5 rounded-lg border-2"
                    style={{ backgroundColor: 'var(--navy)', borderColor: 'var(--deep-navy)' }}
                  >
                    <div className="font-stamp text-[11px] font-bold uppercase tracking-wider text-[var(--accent)]">
                      Tích P({activeCandidate.id}, W) tích lũy đến bước {activeStep.index + 1}
                    </div>
                    <div className="font-stamp text-2xl font-black tabular-nums text-white mt-0.5">
                      {formatProbability(activeStep.detail.cumulativeProb, 6)}
                    </div>
                  </div>
                </div>
              </div>

              {/* Full Chain Formula for selected Candidate */}
              <div className="p-4 rounded-xl border-2 bg-[var(--surface)] border-[var(--ink)] space-y-2">
                <div className="font-stamp text-xs font-bold uppercase text-[var(--navy)]">
                  Biểu thức đầy đủ của {activeCandidate.label}
                </div>
                <div className="p-3 rounded-lg border bg-[var(--paper)] border-[var(--border-subtle)] space-y-1">
                  <FormulaBlock latex={activeCandidate.formulaLatex} />
                  <FormulaBlock latex={activeCandidate.substitutionLatex} />
                </div>
              </div>
            </div>
          )}
        </section>
      )}

      {/* 2-Mode Essay Solution (POS-02 3-part Rubric!) */}
      {!result.validationError && (
        <EssayTabsShell
          title="Bài giải tự luận — Mô hình Bigram HMM (Chuẩn cấu trúc đề POS-02)"
          subtitle="Bám sát bố cục 3 phần chấm điểm: (1) Tính P chuyển tiếp & phát xạ, (2) Tính P(T, W) các phương án, (3) So sánh & Kết luận."
          cleanHeaderTitle={`Bài làm hoàn chỉnh cho câu W = "${result.queryWords.join(' ')}"`}
          plainTextToCopy={result.essay.plainTextEssay}
          cleanContent={
            <>
              {/* Part 1 */}
              <div className="space-y-3">
                <h4 className="text-base font-extrabold text-[var(--navy)]">
                  1. Tính các xác suất Chuyển tiếp P(tᵢ | tᵢ₋₁) và Xác suất Phát xạ P(wᵢ | tᵢ) cần thiết
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-3.5 rounded-xl border bg-[var(--paper)] border-[var(--border-subtle)] space-y-1.5">
                    <div className="font-stamp text-xs font-bold uppercase text-[var(--navy)]">
                      a) Xác suất chuyển tiếp P(tᵢ | tᵢ₋₁)
                    </div>
                    <ul className="space-y-1 font-stamp text-xs sm:text-sm tabular-nums text-[var(--text)]">
                      {result.neededTransitions.map((f) => (
                        <li key={`${f.prevTag}->${f.tag}`}>
                          P({f.tag} | {f.prevTag}) = {f.count}/{f.prevCount} ={' '}
                          <strong className="text-[var(--navy)]">
                            {formatProbability(f.probability)}
                          </strong>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="p-3.5 rounded-xl border bg-[var(--paper)] border-[var(--border-subtle)] space-y-1.5">
                    <div className="font-stamp text-xs font-bold uppercase text-[var(--navy)]">
                      b) Xác suất phát xạ P(wᵢ | tᵢ)
                    </div>
                    <ul className="space-y-1 font-stamp text-xs sm:text-sm tabular-nums text-[var(--text)]">
                      {result.neededEmissions.map((f) => (
                        <li key={`${f.tag}->${f.word}`}>
                          P({f.word} | {f.tag}) = {f.count}/{f.tagCount} ={' '}
                          <strong className="text-[var(--navy)]">
                            {formatProbability(f.probability)}
                          </strong>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>

              {/* Part 2 */}
              <div className="space-y-3">
                <h4 className="text-base font-extrabold text-[var(--navy)]">
                  2. Áp dụng Bigram HMM tính P(T, W) cho từng phương án
                </h4>
                <div className="space-y-3">
                  {result.candidates
                    .filter((c) => !c.lengthMismatchError)
                    .map((cand) => (
                      <div
                        key={cand.id}
                        className="p-4 rounded-xl border bg-[var(--paper)] border-[var(--border-subtle)] space-y-1.5"
                      >
                        <div className="font-stamp text-xs font-bold text-[var(--navy)]">
                          • Phương án {cand.label}:
                        </div>
                        <FormulaBlock latex={cand.formulaLatex} />
                        <FormulaBlock latex={cand.substitutionLatex} />
                      </div>
                    ))}
                </div>
              </div>

              {/* Part 3 */}
              <div className="space-y-2">
                <h4 className="text-base font-extrabold text-[var(--navy)]">
                  3. So sánh xác suất và kết luận
                </h4>
                <div className="p-4 rounded-xl border-2 bg-[var(--shell)] border-[var(--navy)] space-y-1.5">
                  {winner ? (
                    <>
                      <p className="text-sm font-bold text-[var(--navy)] leading-relaxed">
                        So sánh các phương án, ta thấy phương án <strong>{winner.label}</strong> đạt
                        xác suất đồng thời cao nhất với{' '}
                        <strong className="font-stamp tabular-nums">
                          P({winner.id}, W) = {formatProbability(winner.jointProbability, 6)}
                        </strong>
                        .
                      </p>
                      <p className="font-stamp text-sm font-bold text-[var(--navy)]">
                        ⇒ Kết quả gán nhãn chuẩn xác nhất:{' '}
                        {result.queryWords.map((w, i) => `${w}/${winner.tags[i]}`).join('  ')}
                      </p>
                    </>
                  ) : (
                    <p className="text-sm font-bold text-[var(--danger)]">
                      Tất cả các phương án hiện tại đều cho P(T, W) = 0 trong tập ngữ liệu MLE.
                    </p>
                  )}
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
                    Quy trình 4 bước giải nhanh bài thi Bigram HMM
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
                    Trích dẫn đếm từng xác suất trên ngữ liệu ({result.neededTransitions.length} chuyển
                    tiếp + {result.neededEmissions.length} phát xạ)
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
                        PHẦN 1A
                      </span>
                      <span className="text-sm font-extrabold text-[var(--navy)] flex-1">
                        Cách đếm xác suất Chuyển tiếp P(tᵢ | tᵢ₋₁)
                      </span>
                    </summary>
                    <div className="p-4 sm:p-5 space-y-2.5 bg-[var(--paper)]">
                      {result.neededTransitions.map((f) => (
                        <div
                          key={`${f.prevTag}->${f.tag}`}
                          className="p-3 rounded-lg border bg-[var(--surface)] border-[var(--border-subtle)] text-xs space-y-1"
                        >
                          <div className="flex items-center justify-between font-stamp font-bold text-sm text-[var(--navy)]">
                            <span>
                              P({f.tag} | {f.prevTag}) = C({f.prevTag}, {f.tag}) / C({f.prevTag})
                            </span>
                            <span className="tabular-nums">
                              {f.count}/{f.prevCount} = {formatProbability(f.probability)}
                            </span>
                          </div>
                          <p className="text-[var(--text-muted)]">
                            {f.citations.length > 0
                              ? `Cặp (${f.prevTag} → ${f.tag}) xuất hiện tại: ${f.citations
                                  .map((c) => `Câu ${c.sentenceNumber} (${c.occurrences} lần)`)
                                  .join(', ')}.`
                              : `Không có câu nào trong ngữ liệu chứa chuyển tiếp (${f.prevTag} → ${f.tag}), nên xác suất bằng 0.`}
                          </p>
                        </div>
                      ))}
                    </div>
                  </details>

                  <details onToggle={syncExpandState}>
                    <summary>
                      <span className="nb-accordion-chevron text-[var(--navy)]" aria-hidden="true">
                        <Icon name="expand_more" size={20} />
                      </span>
                      <span className="font-stamp text-xs font-bold px-2 py-0.5 rounded bg-[var(--navy)] text-[var(--accent)]">
                        PHẦN 1B
                      </span>
                      <span className="text-sm font-extrabold text-[var(--navy)] flex-1">
                        Cách đếm xác suất Phát xạ P(wᵢ | tᵢ)
                      </span>
                    </summary>
                    <div className="p-4 sm:p-5 space-y-2.5 bg-[var(--paper)]">
                      {result.neededEmissions.map((f) => (
                        <div
                          key={`${f.tag}->${f.word}`}
                          className="p-3 rounded-lg border bg-[var(--surface)] border-[var(--border-subtle)] text-xs space-y-1"
                        >
                          <div className="flex items-center justify-between font-stamp font-bold text-sm text-[var(--navy)]">
                            <span>
                              P({f.word} | {f.tag}) = C({f.word}/{f.tag}) / C({f.tag})
                            </span>
                            <span className="tabular-nums">
                              {f.count}/{f.tagCount} = {formatProbability(f.probability)}
                            </span>
                          </div>
                          <p className="text-[var(--text-muted)]">
                            {f.citations.length > 0
                              ? `Cặp "${f.word}/${f.tag}" xuất hiện tại: ${f.citations
                                  .map((c) => `Câu ${c.sentenceNumber} (${c.occurrences} lần)`)
                                  .join(', ')}.`
                              : `Từ "${f.word}" không từng mang nhãn ${f.tag} trong ngữ liệu nên P(${f.word} | ${f.tag}) = 0.`}
                          </p>
                        </div>
                      ))}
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
                    Các lỗi thường gặp khi trình bày Bigram HMM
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

      {/* Interactive Transition & Emission Matrices */}
      {!result.validationError && (
        <section className="nb-card p-5 sm:p-6 space-y-4" aria-labelledby="hmm-mat-h">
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
                MA TRẬN HMM
              </span>
              <h2 id="hmm-mat-h" className="text-xl font-extrabold text-[var(--navy)]">
                Tra cứu Ma trận Chuyển tiếp &amp; Phát xạ
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-lg border-2 border-[var(--ink)] overflow-hidden bg-[var(--surface)]">
                <button
                  type="button"
                  onClick={() => setMatrixTab('transition')}
                  className="min-h-[40px] px-3 text-xs font-bold cursor-pointer"
                  style={{
                    backgroundColor: matrixTab === 'transition' ? 'var(--navy)' : 'var(--surface)',
                    color: matrixTab === 'transition' ? '#FFFFFF' : 'var(--navy)',
                  }}
                >
                  Chuyển tiếp P(tᵢ|tᵢ₋₁)
                </button>
                <button
                  type="button"
                  onClick={() => setMatrixTab('emission')}
                  className="min-h-[40px] px-3 text-xs font-bold border-l-2 border-[var(--ink)] cursor-pointer"
                  style={{
                    backgroundColor: matrixTab === 'emission' ? 'var(--navy)' : 'var(--surface)',
                    color: matrixTab === 'emission' ? '#FFFFFF' : 'var(--navy)',
                  }}
                >
                  Phát xạ P(wᵢ|tᵢ)
                </button>
              </div>

              <div className="inline-flex rounded-lg border-2 border-[var(--ink)] overflow-hidden bg-[var(--surface)]">
                <button
                  type="button"
                  onClick={() => setMatrixMode('prob')}
                  className="min-h-[40px] px-3 text-xs font-bold cursor-pointer"
                  style={{
                    backgroundColor: matrixMode === 'prob' ? 'var(--accent)' : 'var(--surface)',
                    color: 'var(--navy)',
                  }}
                >
                  Xác suất
                </button>
                <button
                  type="button"
                  onClick={() => setMatrixMode('count')}
                  className="min-h-[40px] px-3 text-xs font-bold border-l-2 border-[var(--ink)] cursor-pointer"
                  style={{
                    backgroundColor: matrixMode === 'count' ? 'var(--accent)' : 'var(--surface)',
                    color: 'var(--navy)',
                  }}
                >
                  Tần suất
                </button>
              </div>
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border-2 border-[var(--ink)] bg-[var(--surface)]">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b-2 border-[var(--ink)] bg-[var(--canvas)]">
                  <th className="py-3 px-3.5 font-stamp text-xs font-bold uppercase text-[var(--navy)] sticky left-0 z-10 bg-[var(--canvas)] border-r-2 border-[var(--ink)]">
                    {matrixTab === 'transition' ? 'tᵢ₋₁ \\ tᵢ' : 'tᵢ \\ wᵢ'}
                  </th>
                  {activeMatrixData.cols.map((col) => (
                    <th
                      key={col}
                      className="py-3 px-3 font-stamp text-xs font-bold text-[var(--navy)] text-center whitespace-nowrap"
                    >
                      {col}
                    </th>
                  ))}
                  <th className="py-3 px-3 font-stamp text-xs font-bold uppercase text-[var(--navy)] text-right border-l-2 border-[var(--ink)]">
                    Tổng C
                  </th>
                </tr>
              </thead>
              <tbody>
                {activeMatrixData.rows.map((row) => (
                  <tr key={row} className="border-b border-[var(--border-subtle)]">
                    <th
                      scope="row"
                      className="py-2.5 px-3.5 font-stamp text-xs font-bold text-[var(--navy)] sticky left-0 z-10 bg-[var(--shell)] border-r-2 border-[var(--ink)] whitespace-nowrap"
                    >
                      {row}
                    </th>
                    {activeMatrixData.cols.map((col) => {
                      const count = activeMatrixData.counts[row]?.[col] ?? 0;
                      const prob = activeMatrixData.probabilities[row]?.[col] ?? 0;

                      const isActiveCell =
                        activeStep &&
                        (matrixTab === 'transition'
                          ? activeStep.detail.prevTag === row && activeStep.detail.tag === col
                          : !activeStep.detail.isEndStep &&
                            activeStep.detail.tag === row &&
                            activeStep.detail.word === col);

                      return (
                        <td
                          key={col}
                          className="py-2.5 px-3 text-center font-stamp text-xs tabular-nums whitespace-nowrap"
                          style={{
                            backgroundColor: isActiveCell
                              ? 'var(--accent)'
                              : count > 0
                                ? `rgba(var(--navy-tint-rgb), ${Math.min(0.07 + prob * 0.2, 0.27)})`
                                : 'var(--surface)',
                            color: count > 0 || isActiveCell ? 'var(--navy)' : 'var(--text-quiet)',
                            fontWeight: count > 0 || isActiveCell ? 700 : 500,
                            outline: isActiveCell ? '2px solid var(--navy)' : undefined,
                          }}
                          title={`${count}/${activeMatrixData.rowTotals[row]} = ${formatProbability(prob)}`}
                        >
                          {matrixMode === 'count'
                            ? count
                            : count === 0
                              ? '0'
                              : formatProbability(prob, 2)}
                        </td>
                      );
                    })}
                    <td className="py-2.5 px-3 text-right font-stamp text-xs font-bold tabular-nums border-l-2 border-[var(--ink)] bg-[var(--paper)] text-[var(--navy)]">
                      {activeMatrixData.rowTotals[row]}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
