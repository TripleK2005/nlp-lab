import { Icon } from './Icon';
import type { StepStatus } from '../../engine/core/types';

export interface StepPlayerItem {
  index: number;
  label: string;
  status: StepStatus;
}

interface StepPlayerProps {
  steps: StepPlayerItem[];
  currentStep: number;
  isPlaying: boolean;
  onSelectStep: (index: number) => void;
  onPrev: () => void;
  onNext: () => void;
  onTogglePlay: () => void;
  onReset: () => void;
}

export function StepPlayer({
  steps,
  currentStep,
  isPlaying,
  onSelectStep,
  onPrev,
  onNext,
  onTogglePlay,
  onReset,
}: StepPlayerProps) {
  const total = steps.length;
  const progressPercent = total > 0 ? ((currentStep + 1) / total) * 100 : 0;

  return (
    <div className="nb-card-surface p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span
            className="font-stamp text-xs font-bold uppercase tracking-wider px-2.5 py-1 rounded-md border-2"
            style={{
              backgroundColor: 'var(--navy)',
              color: 'var(--surface)',
              borderColor: 'var(--deep-navy)',
            }}
          >
            BƯỚC {total > 0 ? currentStep + 1 : 0} / {total}
          </span>
          <span className="text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
            Điều khiển mô phỏng từng bước
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onReset}
            disabled={total === 0 || (currentStep === 0 && !isPlaying)}
            className="nb-btn nb-btn-secondary !px-3"
            aria-label="Đặt lại về bước đầu tiên"
            title="Đặt lại về bước đầu tiên"
          >
            <Icon name="restart_alt" size={20} />
            <span className="hidden sm:inline">Đặt lại</span>
          </button>

          <button
            type="button"
            onClick={onPrev}
            disabled={total === 0 || currentStep <= 0}
            className="nb-btn nb-btn-secondary !px-3"
            aria-label="Bước trước"
            title="Bước trước"
          >
            <Icon name="skip_previous" size={20} />
            <span className="hidden sm:inline">Trước</span>
          </button>

          <button
            type="button"
            onClick={onTogglePlay}
            disabled={total === 0}
            className="nb-btn nb-btn-dark !px-4"
            aria-label={isPlaying ? 'Tạm dừng mô phỏng' : 'Chạy tự động từng bước'}
          >
            <Icon
              name={isPlaying ? 'pause' : 'play_arrow'}
              size={20}
              className="text-[var(--accent)]"
            />
            <span>{isPlaying ? 'Tạm dừng' : 'Tự động'}</span>
          </button>

          <button
            type="button"
            onClick={onNext}
            disabled={total === 0 || currentStep >= total - 1}
            className="nb-btn nb-btn-secondary !px-3"
            aria-label="Bước tiếp theo"
            title="Bước tiếp theo"
          >
            <span className="hidden sm:inline">Tiếp</span>
            <Icon name="skip_next" size={20} />
          </button>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="space-y-1.5">
        <div
          className="h-2.5 w-full rounded-md overflow-hidden border"
          style={{ backgroundColor: 'var(--canvas)', borderColor: 'var(--ink)' }}
          role="progressbar"
          aria-valuenow={total > 0 ? currentStep + 1 : 0}
          aria-valuemin={0}
          aria-valuemax={total}
        >
          <div
            className="h-full transition-all duration-200 relative"
            style={{
              width: `${progressPercent}%`,
              backgroundColor: 'var(--navy)',
            }}
          >
            <span
              className="absolute right-0 top-0 bottom-0 w-2"
              style={{ backgroundColor: 'var(--accent)' }}
            />
          </div>
        </div>
      </div>

      {/* Clickable Step Buttons */}
      {total > 0 && (
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Danh sách bước tính">
          {steps.map((step) => {
            const isActive = step.index === currentStep;
            const isZero = step.status === 'zero';

            return (
              <button
                key={step.index}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => onSelectStep(step.index)}
                className="nb-focus min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-bold border-2 inline-flex items-center gap-1.5 cursor-pointer transition-all"
                style={{
                  backgroundColor: isActive
                    ? 'var(--navy)'
                    : isZero
                      ? 'var(--error-surface)'
                      : 'var(--paper)',
                  color: isActive
                    ? 'var(--surface)'
                    : isZero
                      ? 'var(--danger)'
                      : 'var(--text)',
                  borderColor: isActive
                    ? 'var(--deep-navy)'
                    : isZero
                      ? 'var(--danger)'
                      : 'var(--ink)',
                  boxShadow: isActive ? '2px 2px 0 var(--accent)' : 'none',
                }}
              >
                <span className="font-stamp tabular-nums">#{step.index + 1}</span>
                <span>{step.label}</span>
                {isZero && (
                  <Icon
                    name="error"
                    size={15}
                    className={isActive ? 'text-[var(--accent)]' : 'text-[var(--danger)]'}
                  />
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
