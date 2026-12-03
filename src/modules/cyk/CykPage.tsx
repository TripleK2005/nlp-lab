import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { EssayTabsShell } from '../../components/shared/EssayTabsShell';
import { FormulaBlock } from '../../components/shared/FormulaBlock';
import { Icon } from '../../components/shared/Icon';
import { StepPlayer } from '../../components/shared/StepPlayer';
import { cellKey, runCykParser } from '../../engine/modules/cyk/engine';
import type { CykInput, ParseTreeNode } from '../../engine/modules/cyk/engine';
import { CYK_PRESETS } from '../../engine/modules/cyk/presets';
import { CykExamMatrix } from './CykExamMatrix';

export function CykPage() {
  const [input, setInput] = useState<CykInput>(CYK_PRESETS[0].input);
  const [activePresetId, setActivePresetId] = useState<string | null>(CYK_PRESETS[0].id);
  const [currentStep, setCurrentStep] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [showFullTable, setShowFullTable] = useState(true);
  const [selectedSplitK, setSelectedSplitK] = useState<number | null>(null);
  const [allExpanded, setAllExpanded] = useState(false);
  const accordionRef = useRef<HTMLDivElement>(null);

  const result = useMemo(() => runCykParser(input), [input]);

  useEffect(() => {
    setCurrentStep(result.steps.length > 0 ? result.steps.length - 1 : 0);
    setIsPlaying(false);
    setSelectedSplitK(null);
  }, [input.grammarText, input.sentence, input.startSymbol, input.caseSensitiveTerminals, result.steps.length]);

  useEffect(() => {
    setSelectedSplitK(null);
  }, [currentStep]);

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
    }, 950);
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
    const found = CYK_PRESETS.find((p) => p.id === id);
    if (!found) return;
    setActivePresetId(found.id);
    setInput({ ...found.input });
  };

  const updateInput = <K extends keyof CykInput>(key: K, value: CykInput[K]) => {
    setActivePresetId(null);
    setInput((prev) => ({ ...prev, [key]: value }));
  };

  const handleStartSimulation = () => {
    setShowFullTable(false);
    setCurrentStep(0);
    if (result.steps.length > 1) setIsPlaying(true);
    document.getElementById('cyk-trace')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const safeIdx = result.steps.length > 0 ? Math.min(currentStep, result.steps.length - 1) : 0;
  const activeStep = result.steps[safeIdx] ?? null;

  // Map cellKey -> stepIndex for clicking cells in the CYK triangle
  const cellToStepIndex = useMemo(() => {
    const map = new Map<string, number>();
    for (const st of result.steps) {
      map.set(cellKey(st.detail.i, st.detail.j), st.index);
    }
    return map;
  }, [result.steps]);

  // Determine which split k to highlight on the CYK triangle
  const activeSplit = useMemo(() => {
    if (!activeStep || activeStep.detail.splits.length === 0) return null;
    if (selectedSplitK !== null) {
      return activeStep.detail.splits.find((sp) => sp.k === selectedSplitK) ?? null;
    }
    return (
      activeStep.detail.splits.find((sp) => sp.matchedRules.length > 0) ??
      activeStep.detail.splits[0]
    );
  }, [activeStep, selectedSplitK]);

  // Group steps by substring length for essay views
  const stepsByLength = useMemo(() => {
    const groups: { length: number; items: typeof result.steps }[] = [];
    for (let len = 1; len <= result.tokens.length; len++) {
      groups.push({
        length: len,
        items: result.steps.filter((s) => s.detail.length === len),
      });
    }
    return groups;
  }, [result.steps, result.tokens.length]);

  const n = result.tokens.length;
  const topSetText =
    result.topCellSymbols.length > 0 ? `{${result.topCellSymbols.join(', ')}}` : '∅';

  return (
    <div className="space-y-6">
      {/* Asymmetric 7/5 Hero */}
      <section className="nb-card-strong p-5 sm:p-7">
        <div className="mb-4 flex items-center justify-between gap-2 flex-wrap">
          <span className="nb-tape font-stamp text-[11px] font-bold uppercase tracking-wider px-3 py-1 rounded text-[var(--navy)] inline-block">
            PHASE 04 • BÀI 5: PHÂN TÍCH CÚ PHÁP (PARSING)
          </span>
          <span className="font-stamp text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
            Quy hoạch động Bottom-Up • O(n³|G|)
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 space-y-4">
            <h1 className="text-[28px] sm:text-[34px] font-black leading-[1.12] tracking-[-0.02em] text-[var(--navy)]">
              Mô phỏng thuật toán phân tích cú pháp CYK
            </h1>
            <p className="text-sm sm:text-base leading-relaxed max-w-[60ch] text-[var(--text-muted)]">
              Điền bảng tam giác quy hoạch động{' '}
              <strong className="text-[var(--navy)]">T[i, j]</strong> từ chuỗi con độ dài 1 lên độ
              dài n dựa trên văn phạm dạng chuẩn Chomsky (CNF), kiểm tra{' '}
              <strong className="text-[var(--navy)]">{result.startSymbol} ∈ T[1, n]</strong> và dựng
              cây cú pháp trực quan.
            </p>
            <div className="pt-1 flex flex-col sm:flex-row sm:items-center gap-3">
              <button
                type="button"
                onClick={handleStartSimulation}
                disabled={Boolean(result.validationError)}
                className="nb-btn nb-btn-primary w-full sm:w-auto"
              >
                <Icon name="play_circle" size={20} />
                <span>Chạy điền bảng từng bước</span>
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
                Độ dài chuỗi (n)
              </div>
              <div className="font-stamp text-2xl sm:text-3xl font-black tabular-nums text-[var(--navy)] mt-1">
                {n}
                <span className="text-base font-bold text-[var(--text-quiet)]">
                  {' '}
                  / {result.steps.length} ô
                </span>
              </div>
            </div>

            <div className="p-4 rounded-xl border-2 bg-[var(--surface)] border-[var(--ink)]">
              <div className="font-stamp text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                Số luật CNF
              </div>
              <div className="font-stamp text-2xl sm:text-3xl font-black tabular-nums text-[var(--navy)] mt-1">
                {result.binaryRules.length + result.lexicalRules.length}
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
                  Ô đỉnh T[1, {n || 'n'}] = {result.validationError ? '—' : topSetText}
                </span>
                {!result.validationError && (
                  <span
                    className="font-stamp text-[10px] font-bold uppercase px-2 py-0.5 rounded"
                    style={{
                      backgroundColor: result.accepted ? 'var(--success)' : 'var(--danger)',
                      color: '#FFFFFF',
                    }}
                  >
                    {result.accepted ? 'CHẤP NHẬN' : 'TỪ CHỐI'}
                  </span>
                )}
              </div>
              <div className="font-stamp text-xl sm:text-2xl font-black text-white mt-1">
                {result.validationError
                  ? 'Kiểm tra lại văn phạm'
                  : result.accepted
                    ? `${result.startSymbol} ∈ T[1, ${n}] — Thuộc L(G)`
                    : `${result.startSymbol} ∉ T[1, ${n}] — Không thuộc L(G)`}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Presets & Grammar Input */}
      <section className="nb-card p-5 sm:p-6 space-y-5" aria-labelledby="cyk-config-heading">
        <div>
          <h2 id="cyk-config-heading" className="text-xl font-extrabold text-[var(--navy)]">
            Văn phạm dạng chuẩn Chomsky (CNF) &amp; Câu đầu vào
          </h2>
          <p className="text-sm text-[var(--text-muted)]">
            Chọn ví dụ trích trực tiếp từ Slide Bài 5 hoặc nhập văn phạm CNF của bạn (mỗi luật có
            dạng <code className="font-stamp font-bold">A -&gt; B C</code> hoặc{' '}
            <code className="font-stamp font-bold">A -&gt; a</code>).
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
          {CYK_PRESETS.map((preset) => {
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
          <div className="lg:col-span-7 space-y-2">
            <label htmlFor="cyk-grammar" className="block text-sm font-extrabold text-[var(--navy)]">
              Tập luật sinh dạng chuẩn Chomsky (CNF)
            </label>
            <textarea
              id="cyk-grammar"
              rows={7}
              value={input.grammarText}
              onChange={(e) => updateInput('grammarText', e.target.value)}
              placeholder={'S -> A B | X B\nT -> A B | X B\nX -> A T\nA -> a\nB -> b'}
              className="nb-input font-stamp text-sm resize-y"
            />
          </div>

          <div className="lg:col-span-5 space-y-4">
            <div className="space-y-2">
              <label htmlFor="cyk-sentence" className="block text-sm font-extrabold text-[var(--navy)]">
                Chuỗi / Câu đầu vào
              </label>
              <input
                id="cyk-sentence"
                type="text"
                value={input.sentence}
                onChange={(e) => updateInput('sentence', e.target.value)}
                placeholder="Ví dụ: aaabbb hoặc Bò vàng gặm cỏ non"
                className="nb-input font-stamp text-sm font-semibold"
              />
              <p className="text-xs text-[var(--text-muted)]">
                Tự động tách theo khoảng trắng cho câu tiếng Việt/Anh, hoặc tách từng ký tự cho chuỗi
                hình thức như <code className="font-stamp font-bold">aaabbb</code>.
              </p>
            </div>

            <div className="space-y-2">
              <label htmlFor="cyk-start" className="block text-sm font-extrabold text-[var(--navy)]">
                Ký hiệu bắt đầu (Start Symbol)
              </label>
              <input
                id="cyk-start"
                type="text"
                value={input.startSymbol}
                onChange={(e) => updateInput('startSymbol', e.target.value)}
                placeholder="S"
                className="nb-input font-stamp text-sm font-bold max-w-[140px]"
              />
            </div>

            <label className="flex items-center gap-2.5 cursor-pointer min-h-[32px]">
              <input
                type="checkbox"
                checked={input.caseSensitiveTerminals}
                onChange={(e) => updateInput('caseSensitiveTerminals', e.target.checked)}
                className="w-4 h-4 accent-[var(--navy)] cursor-pointer"
              />
              <span className="text-xs font-semibold text-[var(--text)]">
                Phân biệt chữ hoa / chữ thường ở ký hiệu kết thúc
              </span>
            </label>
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
            <h3 className="font-extrabold text-base">Lỗi kiểm tra văn phạm / đầu vào</h3>
            <p className="text-sm font-medium text-[var(--text)]">{result.validationError}</p>
          </div>
        </div>
      )}

      {/* Interactive CYK Triangle & StepPlayer */}
      {!result.validationError && activeStep && (
        <section id="cyk-trace" className="nb-card p-5 sm:p-6 space-y-6" aria-labelledby="cyk-trace-h">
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
                BẢNG TAM GIÁC CYK T[i, j]
              </span>
              <h2 id="cyk-trace-h" className="text-xl font-extrabold text-[var(--navy)]">
                Mô phỏng quy hoạch động từ đáy lên đỉnh
              </h2>
            </div>

            <div className="inline-flex rounded-lg border-2 border-[var(--ink)] overflow-hidden bg-[var(--surface)] self-start sm:self-auto">
              <button
                type="button"
                onClick={() => setShowFullTable(true)}
                className="min-h-[40px] px-3 text-xs font-bold cursor-pointer"
                style={{
                  backgroundColor: showFullTable ? 'var(--navy)' : 'var(--surface)',
                  color: showFullTable ? '#FFFFFF' : 'var(--navy)',
                }}
              >
                Hiện cả bảng
              </button>
              <button
                type="button"
                onClick={() => setShowFullTable(false)}
                className="min-h-[40px] px-3 text-xs font-bold border-l-2 border-[var(--ink)] cursor-pointer"
                style={{
                  backgroundColor: !showFullTable ? 'var(--navy)' : 'var(--surface)',
                  color: !showFullTable ? '#FFFFFF' : 'var(--navy)',
                }}
              >
                Điền dần theo bước
              </button>
            </div>
          </div>

          <StepPlayer
            steps={result.steps.map((s) => ({
              index: s.index,
              label: `T[${s.detail.i},${s.detail.j}]`,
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
              setShowFullTable(false);
              if (safeIdx >= result.steps.length - 1) {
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

          {/* Interactive CYK Bottom-Up Triangle Table */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
              <span className="text-[var(--text-muted)]">
                Nhấn trực tiếp vào bất kỳ ô T[i, j] nào để xem cách tính chi tiết của ô đó.
              </span>
              <div className="flex flex-wrap items-center gap-3">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3.5 h-3.5 rounded border-2 bg-[var(--accent)] border-[var(--ink)] inline-block" />
                  <span className="text-[var(--text-muted)]">Ô đang xét T[i, j]</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3.5 h-3.5 rounded border-2 bg-[var(--info-surface)] border-[var(--info)] inline-block" />
                  <span className="text-[var(--text-muted)]">2 ô con ghép (T[i,k], T[k+1,j])</span>
                </span>
              </div>
            </div>

            <div className="overflow-x-auto rounded-xl border-2 border-[var(--ink)] bg-[var(--surface)] p-3">
              <table className="w-full border-collapse min-w-[460px]">
                <tbody>
                  {/* Rows from top length = n down to bottom length = 1 */}
                  {Array.from({ length: n }, (_, rowOffset) => {
                    const len = n - rowOffset;
                    return (
                      <tr key={len}>
                        <th
                          scope="row"
                          className="pr-3 py-1.5 font-stamp text-[11px] font-bold uppercase text-[var(--text-muted)] whitespace-nowrap text-right w-20"
                        >
                          Dài l = {len}
                        </th>
                        {Array.from({ length: n }, (_, colIdx) => {
                          const i = colIdx + 1;
                          const j = i + len - 1;
                          if (j > n) {
                            return <td key={colIdx} className="p-1" />;
                          }

                          const key = cellKey(i, j);
                          const cell = result.table[key];
                          const stepIdx = cellToStepIndex.get(key) ?? 0;
                          const isVisible = showFullTable || stepIdx <= safeIdx;
                          const isActive =
                            activeStep.detail.i === i && activeStep.detail.j === j;
                          const isLeftChild =
                            activeSplit &&
                            activeSplit.leftRange[0] === i &&
                            activeSplit.leftRange[1] === j;
                          const isRightChild =
                            activeSplit &&
                            activeSplit.rightRange[0] === i &&
                            activeSplit.rightRange[1] === j;
                          const isTopCell = len === n && i === 1;

                          let bg = 'var(--paper)';
                          let border = 'var(--border-input)';
                          let textColor = 'var(--navy)';

                          if (isActive) {
                            bg = 'var(--accent)';
                            border = 'var(--ink)';
                          } else if (isLeftChild || isRightChild) {
                            bg = 'var(--info-surface)';
                            border = 'var(--info)';
                          } else if (isTopCell && isVisible) {
                            bg = result.accepted ? 'var(--success-surface)' : 'var(--error-surface)';
                            border = result.accepted ? 'var(--success)' : 'var(--danger)';
                            textColor = result.accepted ? 'var(--success)' : 'var(--danger)';
                          } else if (isVisible && cell && cell.symbols.length > 0) {
                            bg = 'var(--shell)';
                            border = 'var(--ink)';
                          }

                          return (
                            <td key={colIdx} className="p-1 align-middle">
                              <button
                                type="button"
                                onClick={() => {
                                  setIsPlaying(false);
                                  setCurrentStep(stepIdx);
                                }}
                                className="nb-focus w-full min-h-[54px] px-2 py-1.5 rounded-lg border-2 cursor-pointer transition-all flex flex-col items-center justify-center gap-0.5"
                                style={{
                                  backgroundColor: isVisible ? bg : 'var(--surface)',
                                  borderColor: isVisible ? border : 'var(--border-subtle)',
                                  boxShadow: isActive ? '2px 2px 0 var(--deep-navy)' : 'none',
                                }}
                                title={`T[${i}, ${j}]`}
                              >
                                <span className="font-stamp text-[10px] font-bold text-[var(--text-muted)]">
                                  T[{i},{j}]
                                </span>
                                <span
                                  className="font-stamp text-xs sm:text-sm font-black"
                                  style={{
                                    color: !isVisible
                                      ? 'var(--text-quiet)'
                                      : cell && cell.symbols.length > 0
                                        ? textColor
                                        : 'var(--text-quiet)',
                                  }}
                                >
                                  {!isVisible
                                    ? '…'
                                    : cell && cell.symbols.length > 0
                                      ? `{${cell.symbols.join(', ')}}`
                                      : '∅'}
                                </span>
                              </button>
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}

                  {/* Input Tokens Footer Row */}
                  <tr>
                    <th className="pr-3 pt-2 font-stamp text-[11px] font-bold uppercase text-[var(--navy)] text-right">
                      Đầu vào
                    </th>
                    {result.displayTokens.map((tok, idx) => (
                      <td key={`${tok}-${idx}`} className="p-1 pt-2">
                        <div className="py-2 px-2 rounded-lg border-2 border-[var(--deep-navy)] bg-[var(--navy)] text-center">
                          <div className="font-stamp text-[10px] font-bold text-[var(--accent)]">
                            w{idx + 1}
                          </div>
                          <div className="font-stamp text-sm font-extrabold text-white">{tok}</div>
                        </div>
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Active Cell Split Inspector */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div
              className="lg:col-span-7 p-5 rounded-xl border-2 bg-[var(--surface)] border-[var(--ink)] space-y-3"
              style={{ boxShadow: 'var(--shadow-sm)' }}
            >
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="font-stamp text-xs font-bold uppercase tracking-wider text-[var(--navy)]">
                  {activeStep.title} — "{activeStep.detail.substring}"
                </span>
                <span className="font-stamp text-xs font-bold px-2 py-0.5 rounded border bg-[var(--canvas)] border-[var(--ink)] text-[var(--navy)]">
                  Kết quả:{' '}
                  {activeStep.detail.symbols.length > 0
                    ? `{${activeStep.detail.symbols.join(', ')}}`
                    : '∅'}
                </span>
              </div>

              <div className="p-3 rounded-lg border bg-[var(--paper)] border-[var(--border-subtle)]">
                <FormulaBlock latex={activeStep.formulaLatex} />
              </div>

              <p className="text-sm text-[var(--text)] leading-relaxed">{activeStep.explanation}</p>
            </div>

            <div
              className="lg:col-span-5 p-5 rounded-xl border-2 bg-[var(--paper)] border-[var(--ink)] space-y-3"
              style={{ boxShadow: 'var(--shadow-sm)' }}
            >
              <span className="font-stamp text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] block">
                {activeStep.detail.length === 1
                  ? 'Các luật từ vựng khớp (A → a)'
                  : 'Các điểm cắt k đã thử (nhấn để highlight 2 ô con)'}
              </span>

              {activeStep.detail.length === 1 ? (
                activeStep.detail.lexicalMatches.length > 0 ? (
                  <ul className="space-y-1.5 font-stamp text-sm">
                    {activeStep.detail.lexicalMatches.map((m, idx) => (
                      <li
                        key={idx}
                        className="p-2.5 rounded-lg border-2 bg-[var(--success-surface)] border-[var(--success)] font-bold text-[var(--navy)]"
                      >
                        {m.lhs} → {m.terminal}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm font-semibold text-[var(--danger)]">
                    Không có luật nào sinh ra "{activeStep.detail.substring}".
                  </p>
                )
              ) : (
                <div className="space-y-2">
                  {activeStep.detail.splits.map((sp) => {
                    const isFocusedSplit = activeSplit?.k === sp.k;
                    const hasMatch = sp.matchedRules.length > 0;
                    return (
                      <button
                        key={sp.k}
                        type="button"
                        onClick={() => setSelectedSplitK(sp.k)}
                        className="nb-focus w-full text-left p-2.5 rounded-lg border-2 cursor-pointer transition-all space-y-1"
                        style={{
                          backgroundColor: hasMatch
                            ? 'var(--success-surface)'
                            : isFocusedSplit
                              ? 'var(--info-surface)'
                              : 'var(--surface)',
                          borderColor: isFocusedSplit
                            ? 'var(--navy)'
                            : hasMatch
                              ? 'var(--success)'
                              : 'var(--border-input)',
                        }}
                      >
                        <div className="flex items-center justify-between gap-2 font-stamp text-xs font-bold text-[var(--navy)]">
                          <span>
                            k = {sp.k}: T[{sp.leftRange[0]},{sp.leftRange[1]}] × T[
                            {sp.rightRange[0]},{sp.rightRange[1]}]
                          </span>
                          <span>
                            {sp.leftSymbols.length > 0 ? `{${sp.leftSymbols.join(',')}}` : '∅'} ×{' '}
                            {sp.rightSymbols.length > 0 ? `{${sp.rightSymbols.join(',')}}` : '∅'}
                          </span>
                        </div>
                        <div className="font-stamp text-xs text-[var(--text-muted)]">
                          {hasMatch
                            ? `Khớp luật: ${sp.matchedRules.map((r) => `${r.lhs} → ${r.rhs[0]} ${r.rhs[1]}`).join(', ')}`
                            : 'Không khớp luật nhị phân nào'}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Parse Tree SVG (when Accepted) */}
          {result.accepted && result.parseTree && (
            <div className="p-5 rounded-xl border-2 border-[var(--ink)] bg-[var(--surface)] space-y-3">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2">
                  <Icon name="account_tree" size={20} className="text-[var(--navy)]" />
                  <h3 className="text-base font-extrabold text-[var(--navy)]">
                    Cây cú pháp truy vết từ bảng CYK
                  </h3>
                </div>
                <span className="font-stamp text-xs font-bold px-2 py-0.5 rounded bg-[var(--success-surface)] text-[var(--success)] border border-[var(--success)]">
                  Gốc: {result.startSymbol}
                </span>
              </div>
              <CykParseTreeSvg root={result.parseTree} />
            </div>
          )}
        </section>
      )}

      {/* 2-Mode Essay Solution */}
      {!result.validationError && (
        <EssayTabsShell
          title="Bài giải tự luận — Thuật toán phân tích cú pháp CYK"
          subtitle="Trình bày gọn theo từng mức độ dài chuỗi con l = 1 .. n kèm hướng dẫn chi tiết mọi điểm cắt k."
          cleanHeaderTitle={`Phân tích cú pháp chuỗi "${input.sentence.trim()}" bằng CYK`}
          plainTextToCopy={result.essay.plainTextEssay}
          cleanContent={
            <>
              <div className="space-y-2">
                <h4 className="text-base font-extrabold text-[var(--navy)]">
                  1. Chuẩn bị chuỗi đầu vào &amp; Văn phạm CNF
                </h4>
                <p className="text-sm text-[var(--text)]">
                  Chuỗi gồm n = {n} ký hiệu:{' '}
                  <span className="font-stamp font-bold text-[var(--navy)]">
                    {result.displayTokens.map((t, i) => `w${i + 1}="${t}"`).join(', ')}
                  </span>
                  . Ký hiệu bắt đầu:{' '}
                  <strong className="font-stamp text-[var(--navy)]">{result.startSymbol}</strong>.
                </p>
              </div>

              <div className="space-y-3">
                <h4 className="text-base font-extrabold text-[var(--navy)]">
                  2. Bảng CYK tam giác trên chuẩn bài thi (hàng 0..{Math.max(0, n - 1)}, cột 1..{n})
                </h4>
                <CykExamMatrix result={result} />
              </div>

              <div className="space-y-3">
                <h4 className="text-base font-extrabold text-[var(--navy)]">
                  3. Diễn giải các ô theo từng độ dài chuỗi con
                </h4>
                <div className="space-y-3">
                  {stepsByLength.map((grp) => (
                    <div
                      key={grp.length}
                      className="p-3.5 rounded-xl border bg-[var(--paper)] border-[var(--border-subtle)] space-y-1.5"
                    >
                      <div className="font-stamp text-xs font-bold uppercase text-[var(--navy)]">
                        • Chuỗi con độ dài l = {grp.length}:
                      </div>
                      <div className="flex flex-wrap gap-2 font-stamp text-xs sm:text-sm">
                        {grp.items.map((st) => (
                          <span
                            key={st.index}
                            className="px-2.5 py-1 rounded-lg border bg-[var(--surface)] border-[var(--border-input)] text-[var(--navy)]"
                          >
                            ({st.detail.i - 1},{st.detail.j}) ={' '}
                            <strong>
                              {st.detail.symbols.length > 0
                                ? `{${st.detail.symbols.join(', ')}}`
                                : '∅'}
                            </strong>
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <h4 className="text-base font-extrabold text-[var(--navy)]">
                  4. Kiểm tra ô góc trên phải (0, {n}) và kết luận
                </h4>
                <div
                  className="p-4 rounded-xl border-2 space-y-1"
                  style={{
                    backgroundColor: result.accepted
                      ? 'var(--success-surface)'
                      : 'var(--error-surface)',
                    borderColor: result.accepted ? 'var(--success)' : 'var(--danger)',
                  }}
                >
                  <p className="font-stamp text-sm font-bold text-[var(--navy)]">
                    Ô góc trên phải (0, {n}) [T[1, {n}]] = {topSetText}.
                  </p>
                  <p className="text-sm font-bold text-[var(--text)]">
                    {result.accepted
                      ? `Vì ký hiệu bắt đầu ${result.startSymbol} ∈ T[1, ${n}], nên văn phạm G CÓ THỂ sinh ra câu "${input.sentence.trim()}" (câu hợp lệ).`
                      : `Vì ký hiệu bắt đầu ${result.startSymbol} ∉ T[1, ${n}], nên văn phạm G KHÔNG THỂ sinh ra câu "${input.sentence.trim()}" (câu không hợp lệ).`}
                  </p>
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
                    Quy trình 4 bước giải nhanh bài tự luận CYK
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
                    Chi tiết ghép luật theo từng mức độ dài (l = 1 .. {n})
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
                  {stepsByLength.map((grp, idx) => (
                    <details key={grp.length} open={idx === 0 || idx === stepsByLength.length - 1} onToggle={syncExpandState}>
                      <summary>
                        <span className="nb-accordion-chevron text-[var(--navy)]" aria-hidden="true">
                          <Icon name="expand_more" size={20} />
                        </span>
                        <span className="font-stamp text-xs font-bold px-2 py-0.5 rounded bg-[var(--navy)] text-[var(--accent)]">
                          ĐỘ DÀI l = {grp.length}
                        </span>
                        <span className="text-sm font-extrabold text-[var(--navy)] flex-1">
                          {grp.items.length} ô cần tính
                        </span>
                      </summary>
                      <div className="p-4 sm:p-5 space-y-2.5 bg-[var(--paper)]">
                        {grp.items.map((st) => (
                          <div
                            key={st.index}
                            className="p-3 rounded-lg border bg-[var(--surface)] border-[var(--border-subtle)] space-y-1 text-xs"
                          >
                            <div className="flex items-center justify-between font-stamp font-bold text-sm text-[var(--navy)]">
                              <span>
                                T[{st.detail.i}, {st.detail.j}] ("{st.detail.substring}")
                              </span>
                              <span>
                                ={' '}
                                {st.detail.symbols.length > 0
                                  ? `{${st.detail.symbols.join(', ')}}`
                                  : '∅'}
                              </span>
                            </div>
                            <p className="text-[var(--text-muted)] leading-relaxed">
                              {st.explanation}
                            </p>
                          </div>
                        ))}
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
                    Các lỗi thường gặp khi điền bảng CYK bằng tay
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
 * Recursive SVG Parse Tree Renderer (Academic Neo-Brutalist style)
 */
interface PositionedNode {
  id: number;
  label: string;
  isTerminal: boolean;
  x: number;
  y: number;
  children: PositionedNode[];
}

function CykParseTreeSvg({ root }: { root: ParseTreeNode }) {
  const layout = useMemo(() => {
    let nextLeafX = 0;
    let nextId = 1;
    let maxDepth = 0;
    const colGap = 112;
    const rowGap = 72;
    const padX = 64;
    const padY = 36;

    function place(node: ParseTreeNode, depth: number): PositionedNode {
      maxDepth = Math.max(maxDepth, depth);
      const id = nextId++;

      if (node.children.length === 0) {
        const x = padX + nextLeafX * colGap;
        nextLeafX += 1;
        return { id, label: node.label, isTerminal: node.isTerminal, x, y: padY + depth * rowGap, children: [] };
      }

      const placedChildren = node.children.map((ch) => place(ch, depth + 1));
      const minX = placedChildren[0].x;
      const maxX = placedChildren[placedChildren.length - 1].x;
      const x = (minX + maxX) / 2;

      return {
        id,
        label: node.label,
        isTerminal: node.isTerminal,
        x,
        y: padY + depth * rowGap,
        children: placedChildren,
      };
    }

    const positionedRoot = place(root, 0);
    const width = Math.max(360, padX * 2 + Math.max(0, nextLeafX - 1) * colGap);
    const height = padY * 2 + maxDepth * rowGap + 24;

    const nodes: PositionedNode[] = [];
    const edges: { from: PositionedNode; to: PositionedNode }[] = [];

    function flatten(node: PositionedNode) {
      nodes.push(node);
      for (const ch of node.children) {
        edges.push({ from: node, to: ch });
        flatten(ch);
      }
    }
    flatten(positionedRoot);

    return { width, height, nodes, edges };
  }, [root]);

  return (
    <div className="overflow-x-auto rounded-lg border bg-[var(--paper)] border-[var(--border-subtle)] p-2">
      <svg
        width={layout.width}
        height={layout.height}
        viewBox={`0 0 ${layout.width} ${layout.height}`}
        className="mx-auto block"
        role="img"
        aria-label="Cây cú pháp phân tích từ bảng CYK"
      >
        {layout.edges.map((edge) => (
          <line
            key={`${edge.from.id}-${edge.to.id}`}
            x1={edge.from.x}
            y1={edge.from.y + 16}
            x2={edge.to.x}
            y2={edge.to.y - 16}
            stroke="var(--ink)"
            strokeWidth={2.5}
          />
        ))}
        {layout.nodes.map((node) => {
          const boxWidth = Math.max(46, node.label.length * 10 + 22);
          return (
            <g key={node.id} transform={`translate(${node.x}, ${node.y})`}>
              <rect
                x={-boxWidth / 2 + 2}
                y={-15 + 2}
                width={boxWidth}
                height={32}
                rx={8}
                fill="var(--deep-navy)"
              />
              <rect
                x={-boxWidth / 2}
                y={-15}
                width={boxWidth}
                height={32}
                rx={8}
                fill={node.isTerminal ? 'var(--accent)' : 'var(--navy)'}
                stroke="var(--ink)"
                strokeWidth={2}
              />
              <text
                textAnchor="middle"
                dominantBaseline="central"
                y={1}
                fill={node.isTerminal ? 'var(--navy)' : '#FFFFFF'}
                fontSize={13}
                fontWeight={800}
                fontFamily="'Space Grotesk', 'Be Vietnam Pro', sans-serif"
              >
                {node.label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
