import { FormulaBlock } from '../../components/shared/FormulaBlock';
import { Icon } from '../../components/shared/Icon';
import { StepPlayer } from '../../components/shared/StepPlayer';
import { formatProbability } from '../../engine/modules/ngram/engine';
import type { NgramSimulationResult } from '../../engine/modules/ngram/engine';

interface SentenceTraceViewProps {
  result: NgramSimulationResult;
  currentStep: number;
  isPlaying: boolean;
  onSelectStep: (index: number) => void;
  onPrev: () => void;
  onNext: () => void;
  onTogglePlay: () => void;
  onReset: () => void;
}

export function SentenceTraceView({
  result,
  currentStep,
  isPlaying,
  onSelectStep,
  onPrev,
  onNext,
  onTogglePlay,
  onReset,
}: SentenceTraceViewProps) {
  const { steps, queryTokens, summary, n } = result;
  const safeIdx = steps.length > 0 ? Math.min(currentStep, steps.length - 1) : 0;
  const activeStep = steps[safeIdx];

  const playerItems = steps.map((s) => ({
    index: s.index,
    label: n === 1 ? `P(${s.detail.target})` : `P(${s.detail.target} | ${s.detail.context.join(' ')})`,
    status: s.status,
  }));

  if (result.validationError) {
    return (
      <div
        role="alert"
        className="p-5 rounded-2xl border-2 flex items-start gap-3"
        style={{
          backgroundColor: 'var(--error-surface)',
          borderColor: 'var(--danger)',
          color: 'var(--danger)',
        }}
      >
        <Icon name="error" size={24} className="shrink-0 mt-0.5" />
        <div className="space-y-1">
          <h3 className="font-extrabold text-base">Chưa thể tính xác suất</h3>
          <p className="text-sm font-medium text-[#1E1B14]">{result.validationError}</p>
        </div>
      </div>
    );
  }

  return (
    <section
      id="simulation-trace"
      className="nb-card p-5 sm:p-6 space-y-6"
      aria-labelledby="trace-heading"
    >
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
            MÔ PHỎNG TỪNG BƯỚC
          </span>
          <h2 id="trace-heading" className="text-xl font-extrabold" style={{ color: 'var(--navy)' }}>
            Cửa sổ trượt &amp; Công thức {n === 1 ? 'Unigram' : n === 2 ? 'Bigram' : 'Trigram'}
          </h2>
        </div>

        {/* Legend (never color alone — includes border + label) */}
        <div className="flex flex-wrap items-center gap-3 text-xs font-bold">
          {n > 1 && (
            <span className="inline-flex items-center gap-1.5">
              <span
                className="w-3.5 h-3.5 rounded border-2 inline-block"
                style={{ backgroundColor: 'var(--info-surface)', borderColor: 'var(--info)' }}
              />
              <span style={{ color: 'var(--text-muted)' }}>Ngữ cảnh</span>
            </span>
          )}
          <span className="inline-flex items-center gap-1.5">
            <span
              className="w-3.5 h-3.5 rounded border-2 inline-block"
              style={{ backgroundColor: 'var(--accent)', borderColor: 'var(--ink)' }}
            />
            <span style={{ color: 'var(--text-muted)' }}>Từ đang tính</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="w-3.5 h-3.5 rounded border-2 inline-block"
              style={{ backgroundColor: 'var(--error-surface)', borderColor: 'var(--danger)' }}
            />
            <span style={{ color: 'var(--text-muted)' }}>Không xuất hiện (C = 0)</span>
          </span>
        </div>
      </div>

      {/* Step Player Controls */}
      <StepPlayer
        steps={playerItems}
        currentStep={safeIdx}
        isPlaying={isPlaying}
        onSelectStep={onSelectStep}
        onPrev={onPrev}
        onNext={onNext}
        onTogglePlay={onTogglePlay}
        onReset={onReset}
      />

      {/* Sliding Window Token Strip */}
      {activeStep && (
        <div className="space-y-4">
          <div
            className="p-4 sm:p-5 rounded-xl border-2"
            style={{ backgroundColor: 'var(--shell)', borderColor: 'var(--ink)' }}
          >
            <p className="font-stamp text-[11px] font-bold uppercase tracking-wider text-[#45464F] mb-3">
              Chuỗi token của câu kiểm tra ({queryTokens.length} token)
            </p>
            <div className="flex flex-wrap items-end gap-2.5">
              {queryTokens.map((tok, idx) => {
                const isTarget = idx === activeStep.detail.targetIndex;
                const isContext = activeStep.detail.contextIndices.includes(idx);
                const isZeroTarget = isTarget && activeStep.detail.isZero;

                let bg = 'var(--surface)';
                let border = 'var(--border-input)';
                let color = 'var(--text)';
                let shadow = 'none';
                let roleTag: string | null = null;

                if (isZeroTarget) {
                  bg = 'var(--error-surface)';
                  border = 'var(--danger)';
                  color = 'var(--danger)';
                  shadow = '2px 2px 0 #BA1A1A';
                  roleTag = 'C = 0';
                } else if (isTarget) {
                  bg = 'var(--accent)';
                  border = 'var(--ink)';
                  color = 'var(--navy)';
                  shadow = '3px 3px 0 #000525';
                  roleTag = 'ĐANG TÍNH';
                } else if (isContext) {
                  bg = 'var(--info-surface)';
                  border = 'var(--info)';
                  color = 'var(--navy)';
                  shadow = '2px 2px 0 #0284C7';
                  roleTag = 'NGỮ CẢNH';
                }

                return (
                  <div key={`${tok}-${idx}`} className="flex flex-col items-center gap-1">
                    {roleTag ? (
                      <span
                        className="font-stamp text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded"
                        style={{
                          backgroundColor: isZeroTarget
                            ? 'var(--danger)'
                            : isTarget
                              ? 'var(--navy)'
                              : 'var(--info)',
                          color: 'var(--surface)',
                        }}
                      >
                        {roleTag}
                      </span>
                    ) : (
                      <span className="h-5" aria-hidden="true" />
                    )}
                    <span
                      className="font-stamp px-3.5 py-2 rounded-lg border-2 text-sm font-bold inline-flex items-center gap-1 transition-all"
                      style={{
                        backgroundColor: bg,
                        borderColor: border,
                        color,
                        boxShadow: shadow,
                      }}
                    >
                      {isZeroTarget && <Icon name="error" size={16} />}
                      <span>{tok}</span>
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Active Step Detail Card (Asymmetric 7/5 layout) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div
              className="lg:col-span-7 p-5 rounded-xl border-2 space-y-3"
              style={{
                backgroundColor: activeStep.detail.isZero
                  ? 'var(--error-surface)'
                  : 'var(--surface)',
                borderColor: activeStep.detail.isZero ? 'var(--danger)' : 'var(--ink)',
                boxShadow: '3px 3px 0 #000525',
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-stamp text-xs font-bold uppercase tracking-wider text-[#0D1B4E]">
                  {activeStep.title}
                </span>
                <span
                  className="font-stamp text-xs font-bold px-2 py-0.5 rounded border tabular-nums"
                  style={{
                    backgroundColor: activeStep.detail.isZero
                      ? 'var(--danger)'
                      : 'var(--success-surface)',
                    color: activeStep.detail.isZero ? 'var(--surface)' : 'var(--success)',
                    borderColor: activeStep.detail.isZero ? 'var(--danger)' : 'var(--success)',
                  }}
                >
                  {activeStep.detail.isZero ? 'P = 0' : `P = ${formatProbability(activeStep.detail.probability)}`}
                </span>
              </div>

              <div
                className="p-3.5 rounded-lg border"
                style={{
                  backgroundColor: 'var(--paper)',
                  borderColor: 'var(--border-subtle)',
                }}
              >
                <FormulaBlock latex={activeStep.formulaLatex} />
              </div>

              <p className="text-sm leading-relaxed" style={{ color: 'var(--text)' }}>
                {activeStep.explanation}
              </p>
            </div>

            <div
              className="lg:col-span-5 p-5 rounded-xl border-2 flex flex-col justify-between gap-4"
              style={{
                backgroundColor: 'var(--paper)',
                borderColor: 'var(--ink)',
                boxShadow: '3px 3px 0 #000525',
              }}
            >
              <div className="space-y-3">
                <span className="font-stamp text-xs font-bold uppercase tracking-wider text-[#45464F]">
                  Tích lũy đến bước {activeStep.index + 1}
                </span>

                <div className="grid grid-cols-2 gap-3">
                  <div
                    className="p-3 rounded-lg border"
                    style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border-subtle)' }}
                  >
                    <div className="font-stamp text-[11px] font-bold uppercase text-[#45464F]">
                      Tử số (C)
                    </div>
                    <div className="font-stamp text-2xl font-black tabular-nums text-[#0D1B4E]">
                      {activeStep.detail.numerator}
                    </div>
                  </div>
                  <div
                    className="p-3 rounded-lg border"
                    style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border-subtle)' }}
                  >
                    <div className="font-stamp text-[11px] font-bold uppercase text-[#45464F]">
                      Mẫu số
                    </div>
                    <div className="font-stamp text-2xl font-black tabular-nums text-[#0D1B4E]">
                      {activeStep.detail.denominator}
                    </div>
                  </div>
                </div>
              </div>

              <div
                className="p-3.5 rounded-lg border-2 space-y-1"
                style={{ backgroundColor: 'var(--navy)', borderColor: 'var(--deep-navy)' }}
              >
                <div className="font-stamp text-[11px] font-bold uppercase tracking-wider text-[#FDB712]">
                  Tích xác suất tích lũy
                </div>
                <div className="font-stamp text-2xl font-black tabular-nums text-white">
                  {formatProbability(activeStep.detail.cumulativeProbability, 6)}
                </div>
                <div className="font-stamp text-xs tabular-nums text-[#E9E2D5]">
                  {activeStep.detail.cumulativeLog10 !== null
                    ? `log10 tích lũy = ${activeStep.detail.cumulativeLog10.toFixed(4)}`
                    : 'log10 không xác định do tích bằng 0'}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Zero Probability Warning Alert (follows DESIGN.md Alert rule) */}
      {summary.hasZeroProbability && (
        <div
          className="p-4 rounded-xl border-2 flex flex-col sm:flex-row sm:items-center gap-3"
          style={{
            backgroundColor: 'var(--warning-cream)',
            borderColor: 'var(--ink)',
            boxShadow: '3px 3px 0 #000525',
          }}
        >
          <span
            className="font-stamp text-xs font-bold uppercase tracking-wider px-2.5 py-1 rounded self-start sm:self-center shrink-0"
            style={{ backgroundColor: 'var(--ink)', color: 'var(--surface)' }}
          >
            LƯU Ý
          </span>
          <p className="text-sm font-medium" style={{ color: 'var(--text)' }}>
            Có <strong className="font-bold">{summary.zeroStepCount}</strong> bước có tần suất bằng{' '}
            <strong className="font-bold">0</strong> trong tập huấn luyện, khiến xác suất cả câu{' '}
            <strong className="font-bold">P(W) = 0</strong>. Hãy thử thêm câu chứa cụm từ đó vào ngữ
            liệu huấn luyện hoặc chuyển sang bậc thấp hơn (ví dụ Bigram hoặc Unigram) để quan sát sự
            khác biệt.
          </p>
        </div>
      )}

      {/* Full Chain Product Formula */}
      <div
        className="p-5 rounded-xl border-2 space-y-3"
        style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--ink)' }}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-extrabold text-[#0D1B4E]">
            Công thức tổng quát &amp; Kết quả cuối cùng
          </h3>
          <div className="flex flex-wrap items-center gap-2 font-stamp text-xs font-bold tabular-nums">
            <span
              className="px-2.5 py-1 rounded border"
              style={{
                backgroundColor: summary.hasZeroProbability
                  ? 'var(--error-surface)'
                  : 'var(--success-surface)',
                color: summary.hasZeroProbability ? 'var(--danger)' : 'var(--success)',
                borderColor: summary.hasZeroProbability ? 'var(--danger)' : 'var(--success)',
              }}
            >
              P(W) = {formatProbability(summary.sentenceProbability, 6)}
            </span>
            <span
              className="px-2.5 py-1 rounded border"
              style={{
                backgroundColor: 'var(--canvas)',
                color: 'var(--navy)',
                borderColor: 'var(--ink)',
              }}
            >
              {summary.log10Probability !== null
                ? `log10 P(W) = ${summary.log10Probability.toFixed(4)}`
                : 'log10 P(W) = -∞'}
            </span>
          </div>
        </div>

        <div
          className="p-3.5 rounded-lg border space-y-2"
          style={{ backgroundColor: 'var(--paper)', borderColor: 'var(--border-subtle)' }}
        >
          <FormulaBlock latex={summary.overallFormulaLatex} />
          <FormulaBlock latex={summary.productLatex} />
        </div>
      </div>

      {/* All Steps Summary Table (Desktop table + Mobile record cards) */}
      <div className="space-y-3">
        <h3 className="text-base font-extrabold text-[#0D1B4E]">
          Bảng tóm tắt toàn bộ các bước (nhấn vào dòng để nhảy tới bước)
        </h3>

        <div
          className="hidden md:block overflow-x-auto rounded-xl border-2"
          style={{ borderColor: 'var(--ink)', backgroundColor: 'var(--surface)' }}
        >
          <table className="w-full text-left border-collapse">
            <thead>
              <tr
                className="border-b-2"
                style={{ backgroundColor: 'var(--canvas)', borderColor: 'var(--ink)' }}
              >
                <th className="py-3 px-4 font-stamp text-xs font-bold uppercase text-[#0D1B4E]">
                  Bước
                </th>
                <th className="py-3 px-4 font-stamp text-xs font-bold uppercase text-[#0D1B4E]">
                  Thành phần
                </th>
                <th className="py-3 px-4 font-stamp text-xs font-bold uppercase text-[#0D1B4E]">
                  Tần suất (Tử / Mẫu)
                </th>
                <th className="py-3 px-4 font-stamp text-xs font-bold uppercase text-[#0D1B4E]">
                  Xác suất bước
                </th>
                <th className="py-3 px-4 font-stamp text-xs font-bold uppercase text-[#0D1B4E]">
                  Tích lũy P
                </th>
              </tr>
            </thead>
            <tbody>
              {steps.map((step) => {
                const isSelected = step.index === safeIdx;
                return (
                  <tr
                    key={step.index}
                    onClick={() => onSelectStep(step.index)}
                    className="min-h-[48px] border-b cursor-pointer transition-colors"
                    style={{
                      borderColor: 'var(--border-subtle)',
                      backgroundColor: isSelected
                        ? 'var(--warning-cream)'
                        : step.detail.isZero
                          ? '#FFF4F2'
                          : 'var(--surface)',
                    }}
                  >
                    <td className="py-3 px-4 font-stamp text-xs font-bold tabular-nums text-[#0D1B4E]">
                      #{step.index + 1}
                    </td>
                    <td className="py-3 px-4 font-stamp text-sm font-bold text-[#0D1B4E]">
                      {n === 1
                        ? `P(${step.detail.target})`
                        : `P(${step.detail.target} | ${step.detail.context.join(' ')})`}
                    </td>
                    <td className="py-3 px-4 font-stamp text-sm tabular-nums text-[#45464F]">
                      {step.detail.numerator} / {step.detail.denominator}
                    </td>
                    <td
                      className="py-3 px-4 font-stamp text-sm font-bold tabular-nums"
                      style={{
                        color: step.detail.isZero ? 'var(--danger)' : 'var(--navy)',
                      }}
                    >
                      {formatProbability(step.detail.probability)}
                    </td>
                    <td className="py-3 px-4 font-stamp text-sm font-bold tabular-nums text-[#0D1B4E]">
                      {formatProbability(step.detail.cumulativeProbability, 6)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Mobile Cards */}
        <div className="grid grid-cols-1 gap-2.5 md:hidden">
          {steps.map((step) => {
            const isSelected = step.index === safeIdx;
            return (
              <button
                key={step.index}
                type="button"
                onClick={() => onSelectStep(step.index)}
                className="w-full text-left p-3.5 rounded-xl border-2 space-y-1 cursor-pointer"
                style={{
                  borderColor: isSelected ? 'var(--navy)' : 'var(--ink)',
                  backgroundColor: isSelected
                    ? 'var(--warning-cream)'
                    : step.detail.isZero
                      ? 'var(--error-surface)'
                      : 'var(--surface)',
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-stamp text-sm font-bold text-[#0D1B4E]">
                    #{step.index + 1}{' '}
                    {n === 1
                      ? `P(${step.detail.target})`
                      : `P(${step.detail.target} | ${step.detail.context.join(' ')})`}
                  </span>
                  <span
                    className="font-stamp text-sm font-bold tabular-nums"
                    style={{ color: step.detail.isZero ? 'var(--danger)' : 'var(--navy)' }}
                  >
                    {formatProbability(step.detail.probability)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs font-stamp tabular-nums text-[#45464F]">
                  <span>
                    Tần suất: {step.detail.numerator}/{step.detail.denominator}
                  </span>
                  <span>Tích lũy: {formatProbability(step.detail.cumulativeProbability, 6)}</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
