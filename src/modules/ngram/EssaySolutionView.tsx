import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { FormulaBlock } from '../../components/shared/FormulaBlock';
import { Icon } from '../../components/shared/Icon';
import type { NgramSimulationResult } from '../../engine/modules/ngram/engine';
import { buildNgramEssaySolution } from '../../engine/modules/ngram/essay';
import type { SentenceCitation } from '../../engine/modules/ngram/essay';

type EssayTab = 'clean' | 'guided';

interface EssaySolutionViewProps {
  result: NgramSimulationResult;
}

export function EssaySolutionView({ result }: EssaySolutionViewProps) {
  const [activeTab, setActiveTab] = useState<EssayTab>('clean');
  const [copied, setCopied] = useState(false);
  const [allExpanded, setAllExpanded] = useState(false);

  const baseId = useId();
  const cleanTabId = `${baseId}-tab-clean`;
  const guidedTabId = `${baseId}-tab-guided`;

  const cleanTabRef = useRef<HTMLButtonElement>(null);
  const guidedTabRef = useRef<HTMLButtonElement>(null);
  const cleanPanelRef = useRef<HTMLDivElement>(null);
  const guidedPanelRef = useRef<HTMLDivElement>(null);
  const accordionRef = useRef<HTMLDivElement>(null);

  const essay = useMemo(() => buildNgramEssaySolution(result), [result]);

  // Sync hidden="until-found" beforematch events so Ctrl+F switches to matching tab automatically
  useEffect(() => {
    const cleanPanel = cleanPanelRef.current;
    const guidedPanel = guidedPanelRef.current;

    const onCleanMatch = () => setActiveTab('clean');
    const onGuidedMatch = () => setActiveTab('guided');

    cleanPanel?.addEventListener('beforematch', onCleanMatch);
    guidedPanel?.addEventListener('beforematch', onGuidedMatch);

    return () => {
      cleanPanel?.removeEventListener('beforematch', onCleanMatch);
      guidedPanel?.removeEventListener('beforematch', onGuidedMatch);
    };
  }, [essay]);

  const syncAllExpandedState = useCallback(() => {
    const container = accordionRef.current;
    if (!container) return;
    const items = Array.from(container.querySelectorAll<HTMLDetailsElement>(':scope > details'));
    if (items.length === 0) {
      setAllExpanded(false);
      return;
    }
    setAllExpanded(items.every((el) => el.open));
  }, []);

  // Reset expand-all state when the essay steps change
  useEffect(() => {
    setCopied(false);
    const frame = window.requestAnimationFrame(syncAllExpandedState);
    return () => window.cancelAnimationFrame(frame);
  }, [essay, syncAllExpandedState]);

  const handleToggleAll = () => {
    const container = accordionRef.current;
    if (!container) return;
    const items = Array.from(container.querySelectorAll<HTMLDetailsElement>(':scope > details'));
    const nextOpen = !allExpanded;
    for (const item of items) {
      item.open = nextOpen;
    }
    setAllExpanded(nextOpen);
  };

  const handleTabKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, current: EssayTab) => {
    let next: EssayTab | null = null;
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      next = current === 'clean' ? 'guided' : 'clean';
    } else if (e.key === 'Home') {
      next = 'clean';
    } else if (e.key === 'End') {
      next = 'guided';
    }

    if (!next) return;
    e.preventDefault();
    setActiveTab(next);
    const targetBtn = next === 'clean' ? cleanTabRef.current : guidedTabRef.current;
    targetBtn?.focus();
    targetBtn?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  };

  const handleCopyEssay = async () => {
    if (!essay) return;
    try {
      await navigator.clipboard.writeText(essay.clean.plainTextEssay);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      // Fallback copy via temporary textarea
      const ta = document.createElement('textarea');
      ta.value = essay.clean.plainTextEssay;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    }
  };

  if (!essay) {
    return null;
  }

  return (
    <section
      id="essay-solution"
      className="nb-card p-5 sm:p-6 space-y-5"
      aria-labelledby="essay-heading"
    >
      {/* Header + Tabs (stacked cleanly so both tabs always fit without horizontal clipping) */}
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
            ÔN THI &amp; TRÌNH BÀY TỰ LUẬN
          </span>
          <h2
            id="essay-heading"
            className="text-xl font-extrabold"
            style={{ color: 'var(--navy)' }}
          >
            Bài giải tự luận — {essay.clean.modelName}
          </h2>
          <p className="text-sm max-w-[65ch]" style={{ color: 'var(--text-muted)' }}>
            Chuyển đổi giữa bản trình bày ngắn gọn như bài thi và bản hướng dẫn chi tiết từng bước
            kèm trích dẫn câu trong ngữ liệu.
          </p>
        </div>

        {/* Accessible Tablist (Selection follows focus + arrow keys + physical border underline) */}
        <div
          role="tablist"
          aria-label="Chế độ xem bài trình bày tự luận"
          className="nb-tablist pb-1"
        >
          <button
            ref={cleanTabRef}
            id={cleanTabId}
            type="button"
            role="tab"
            aria-selected={activeTab === 'clean'}
            tabIndex={activeTab === 'clean' ? 0 : -1}
            onClick={() => setActiveTab('clean')}
            onKeyDown={(e) => handleTabKeyDown(e, 'clean')}
            className="nb-tab nb-focus"
          >
            <Icon
              name="article"
              size={18}
              className={activeTab === 'clean' ? 'text-[#FDB712]' : 'text-[#0D1B4E]'}
            />
            <span>Bản hoàn thiện trình bày</span>
          </button>

          <button
            ref={guidedTabRef}
            id={guidedTabId}
            type="button"
            role="tab"
            aria-selected={activeTab === 'guided'}
            tabIndex={activeTab === 'guided' ? 0 : -1}
            onClick={() => setActiveTab('guided')}
            onKeyDown={(e) => handleTabKeyDown(e, 'guided')}
            className="nb-tab nb-focus"
          >
            <Icon
              name="menu_book"
              size={18}
              className={activeTab === 'guided' ? 'text-[#FDB712]' : 'text-[#0D1B4E]'}
            />
            <span>Hướng dẫn chi tiết kèm giải</span>
          </button>
        </div>
      </div>

      {/* Panels share one grid cell with zero gap so hidden="until-found" leaves no empty strip */}
      <div className="grid">
        {/* PANEL 1: CLEAN EXAM-READY WRITEUP */}
        <div
          ref={cleanPanelRef}
          role="tabpanel"
          aria-labelledby={cleanTabId}
          tabIndex={activeTab === 'clean' ? 0 : undefined}
          {...(activeTab === 'clean' ? {} : ({ hidden: 'until-found' } as Record<string, unknown>))}
          style={{ gridArea: '1 / 1' }}
        >
          <div
            className="p-5 sm:p-7 rounded-2xl border-2 space-y-6"
            style={{
              backgroundColor: 'var(--surface)',
              borderColor: 'var(--ink)',
              boxShadow: '4px 4px 0 #000525',
            }}
          >
            {/* Paper Header Bar */}
            <div
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b-2"
              style={{ borderColor: 'var(--border-subtle)' }}
            >
              <div>
                <div className="font-stamp text-xs font-bold uppercase tracking-wider text-[#45464F]">
                  MẪU BÀI LÀM TỰ LUẬN HOÀN CHỈNH
                </div>
                <h3 className="text-lg font-extrabold text-[#0D1B4E]">
                  Tính xác suất câu theo mô hình {essay.clean.modelName}
                </h3>
              </div>

              <button
                type="button"
                onClick={handleCopyEssay}
                className="nb-btn nb-btn-secondary !px-3.5 self-start sm:self-center"
              >
                <Icon
                  name={copied ? 'check' : 'content_copy'}
                  size={18}
                  className={copied ? 'text-[#16A34A]' : 'text-[#0D1B4E]'}
                />
                <span>{copied ? 'Đã sao chép' : 'Sao chép bài làm'}</span>
              </button>
            </div>

            {/* Section 1: Prepared Data */}
            <div className="space-y-2.5 max-w-[68ch]">
              <h4 className="text-base font-extrabold text-[#0D1B4E]">
                1. Chuẩn hóa tập ngữ liệu huấn luyện và câu kiểm tra
              </h4>
              <p className="text-sm text-[#1E1B14] leading-relaxed">
                {essay.n === 1
                  ? `Tập ngữ liệu huấn luyện gồm ${essay.clean.preparedCorpusLines.length} câu với tổng số từ N = ${result.corpusStats.rawTokenCount}:`
                  : result.input.addBoundaryTokens
                    ? `Gắn thẻ biên ${essay.n === 2 ? '<s> ở đầu' : '<s> <s> ở đầu'} và </s> ở cuối mỗi câu cho tập ngữ liệu (${essay.clean.preparedCorpusLines.length} câu):`
                    : `Tập ngữ liệu huấn luyện (${essay.clean.preparedCorpusLines.length} câu, không gắn thẻ biên):`}
              </p>
              <ul
                className="p-3.5 rounded-xl border space-y-1.5 font-stamp text-sm"
                style={{ backgroundColor: 'var(--paper)', borderColor: 'var(--border-subtle)' }}
              >
                {essay.clean.preparedCorpusLines.map((line) => (
                  <li key={line.index} className="text-[#1E1B14]">
                    <span className="font-bold text-[#0D1B4E]">Câu {line.index}:</span> {line.text}
                  </li>
                ))}
              </ul>
              <p className="text-sm text-[#1E1B14]">
                Câu cần tính xác suất:{' '}
                <strong className="font-stamp text-[#0D1B4E] px-2 py-0.5 rounded bg-[#F4EDE0] border border-[#E9E2D5]">
                  W = {essay.clean.preparedQueryText}
                </strong>
              </p>
            </div>

            {/* Section 2: General & Chain Formula */}
            <div className="space-y-2.5">
              <h4 className="text-base font-extrabold text-[#0D1B4E]">
                2. Công thức ước lượng hợp lý cực đại (MLE) áp dụng
              </h4>
              <div
                className="p-4 rounded-xl border space-y-2"
                style={{ backgroundColor: 'var(--paper)', borderColor: 'var(--border-subtle)' }}
              >
                <FormulaBlock latex={essay.clean.generalFormulaLatex} />
                <p className="text-xs font-bold text-[#45464F] pt-1">
                  Triển khai cho câu kiểm tra W:
                </p>
                <FormulaBlock latex={essay.clean.chainRuleLatex} />
              </div>
            </div>

            {/* Section 3: Frequency Counts & Component Probabilities */}
            <div className="space-y-3">
              <h4 className="text-base font-extrabold text-[#0D1B4E]">
                3. Thống kê tần suất và tính các xác suất thành phần
              </h4>

              {/* Compact frequency ledger */}
              <div className="flex flex-wrap gap-2">
                {essay.n === 1 && (
                  <span
                    className="font-stamp text-xs font-bold px-2.5 py-1.5 rounded-lg border tabular-nums"
                    style={{
                      backgroundColor: 'var(--shell)',
                      borderColor: 'var(--ink)',
                      color: 'var(--navy)',
                    }}
                  >
                    N = {result.corpusStats.rawTokenCount}
                  </span>
                )}
                {essay.clean.frequencyFacts.map((fact) => (
                  <span
                    key={fact.plainLabel}
                    className="font-stamp text-xs font-bold px-2.5 py-1.5 rounded-lg border tabular-nums"
                    style={{
                      backgroundColor: fact.count === 0 ? 'var(--error-surface)' : 'var(--shell)',
                      borderColor: fact.count === 0 ? 'var(--danger)' : 'var(--border-input)',
                      color: fact.count === 0 ? 'var(--danger)' : 'var(--navy)',
                    }}
                  >
                    {fact.plainLabel} = {fact.count}
                  </span>
                ))}
              </div>

              {/* Clean bullet list of component probability formulas */}
              <div
                className="p-4 rounded-xl border space-y-2"
                style={{ backgroundColor: 'var(--paper)', borderColor: 'var(--border-subtle)' }}
              >
                {essay.clean.stepFormulasLatex.map((latex, idx) => (
                  <div
                    key={idx}
                    className="py-1.5 border-b last:border-b-0"
                    style={{ borderColor: 'var(--border-subtle)' }}
                  >
                    <FormulaBlock latex={latex} />
                  </div>
                ))}
              </div>
            </div>

            {/* Section 4: Substitution & Final Conclusion */}
            <div className="space-y-3">
              <h4 className="text-base font-extrabold text-[#0D1B4E]">
                4. Thay số và kết luận
              </h4>
              <div
                className="p-4 rounded-xl border-2 space-y-3"
                style={{
                  backgroundColor: result.summary.hasZeroProbability
                    ? 'var(--error-surface)'
                    : 'var(--shell)',
                  borderColor: result.summary.hasZeroProbability ? 'var(--danger)' : 'var(--navy)',
                }}
              >
                <FormulaBlock latex={essay.clean.finalSubstitutionLatex} />
                <div
                  className="pt-2 border-t space-y-1 text-sm"
                  style={{ borderColor: 'var(--border-subtle)' }}
                >
                  <p className="font-bold text-[#0D1B4E] leading-relaxed">
                    {essay.clean.conclusionText}
                  </p>
                  <p className="text-xs font-medium text-[#45464F]">
                    {essay.clean.logConclusionText}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* PANEL 2: DETAILED GUIDED WALKTHROUGH + SOLUTION */}
        <div
          ref={guidedPanelRef}
          role="tabpanel"
          aria-labelledby={guidedTabId}
          tabIndex={activeTab === 'guided' ? 0 : undefined}
          {...(activeTab === 'guided' ? {} : ({ hidden: 'until-found' } as Record<string, unknown>))}
          style={{ gridArea: '1 / 1' }}
        >
          <div className="space-y-5">
            {/* 4-Step Exam Strategy Roadmap */}
            <div
              className="p-5 rounded-2xl border-2 space-y-4"
              style={{ backgroundColor: 'var(--shell)', borderColor: 'var(--ink)' }}
            >
              <div className="flex items-center gap-2">
                <Icon name="route" size={20} className="text-[#0D1B4E]" />
                <h3 className="text-base font-extrabold text-[#0D1B4E]">
                  Quy trình 4 bước giải nhanh bài tự luận {essay.clean.modelName}
                </h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {essay.guided.roadmap.map((item) => (
                  <div
                    key={item.step}
                    className="p-3.5 rounded-xl border-2 flex items-start gap-3"
                    style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--ink)' }}
                  >
                    <span
                      className="font-stamp text-xs font-bold w-7 h-7 rounded-md border flex items-center justify-center shrink-0 mt-0.5"
                      style={{
                        backgroundColor: 'var(--navy)',
                        color: 'var(--accent)',
                        borderColor: 'var(--deep-navy)',
                      }}
                    >
                      0{item.step}
                    </span>
                    <div className="space-y-0.5">
                      <div className="text-sm font-extrabold text-[#0D1B4E]">{item.title}</div>
                      <p className="text-xs text-[#45464F] leading-relaxed">{item.detail}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Step-by-Step Guided Accordion */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-base font-extrabold text-[#0D1B4E]">
                    Hướng dẫn đếm tần suất &amp; giải chi tiết từng bước (
                    {essay.guided.guidedSteps.length} bước)
                  </h3>
                  <p className="text-xs text-[#45464F]">
                    Mở từng mục để xem chính xác câu nào trong ngữ liệu đóng góp vào tử số và mẫu số.
                  </p>
                </div>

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
                {essay.guided.guidedSteps.map((step, idx) => (
                  <details
                    key={step.stepNumber}
                    open={idx === 0}
                    onToggle={syncAllExpandedState}
                  >
                    <summary>
                      <span className="nb-accordion-chevron text-[#0D1B4E]" aria-hidden="true">
                        <Icon name="expand_more" size={20} />
                      </span>
                      <span className="font-stamp text-xs font-bold px-2 py-0.5 rounded bg-[#0D1B4E] text-[#FDB712] shrink-0">
                        BƯỚC {step.stepNumber}
                      </span>
                      <span className="text-sm font-extrabold text-[#0D1B4E] flex-1">
                        {step.title.replace(/^Bước \d+:\s*/, '')}
                      </span>
                      <span
                        className="font-stamp text-xs font-bold px-2 py-0.5 rounded border tabular-nums shrink-0 inline-flex items-center gap-1"
                        style={{
                          backgroundColor: step.isZero
                            ? 'var(--error-surface)'
                            : 'var(--success-surface)',
                          color: step.isZero ? 'var(--danger)' : 'var(--success)',
                          borderColor: step.isZero ? 'var(--danger)' : 'var(--success)',
                        }}
                      >
                        {step.isZero && <Icon name="error" size={14} />}
                        <span>
                          {step.numeratorCount}/{step.denominatorCount} = {step.probabilityText}
                        </span>
                      </span>
                    </summary>

                    <div className="p-4 sm:p-5 space-y-4 bg-[#FFFDF7]">
                      <p className="text-sm font-semibold text-[#1E1B14]">{step.goal}</p>

                      {/* Numerator & Denominator Corpus Line Citations */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <CitationCard
                          badge="MẪU SỐ"
                          label={step.denominatorLabel}
                          count={step.denominatorCount}
                          citations={step.denominatorCitations}
                          isTotalWords={essay.n === 1}
                          totalWords={result.corpusStats.rawTokenCount}
                          totalSentences={result.corpusStats.sentenceCount}
                        />
                        <CitationCard
                          badge="TỬ SỐ"
                          label={step.numeratorLabel}
                          count={step.numeratorCount}
                          citations={step.numeratorCitations}
                        />
                      </div>

                      {/* Formula & Running Result */}
                      <div
                        className="p-3.5 rounded-xl border space-y-1.5"
                        style={{
                          backgroundColor: 'var(--surface)',
                          borderColor: 'var(--border-subtle)',
                        }}
                      >
                        <FormulaBlock latex={step.formulaLatex} />
                        <p className="text-xs font-stamp font-bold text-[#45464F] tabular-nums">
                          Tích lũy đến hết Bước {step.stepNumber}: P = {step.cumulativeText}
                        </p>
                      </div>

                      {/* Step Exam Tip */}
                      <div
                        className="p-3.5 rounded-xl border-2 flex items-start gap-2.5"
                        style={{
                          backgroundColor: step.isZero
                            ? 'var(--error-surface)'
                            : 'var(--warning-cream)',
                          borderColor: step.isZero ? 'var(--danger)' : 'var(--ink)',
                        }}
                      >
                        <span
                          className="font-stamp text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded shrink-0 mt-0.5"
                          style={{
                            backgroundColor: step.isZero ? 'var(--danger)' : 'var(--ink)',
                            color: 'var(--surface)',
                          }}
                        >
                          {step.isZero ? 'CHÚ Ý' : 'MẸO'}
                        </span>
                        <p className="text-xs sm:text-sm text-[#1E1B14] leading-relaxed">
                          {step.tip}
                        </p>
                      </div>
                    </div>
                  </details>
                ))}
              </div>
            </div>

            {/* Common Exam Pitfalls */}
            <div
              className="p-5 rounded-2xl border-2 space-y-3"
              style={{ backgroundColor: 'var(--paper)', borderColor: 'var(--ink)' }}
            >
              <div className="flex items-center gap-2">
                <span
                  className="font-stamp text-xs font-bold uppercase tracking-wider px-2.5 py-1 rounded"
                  style={{ backgroundColor: 'var(--ink)', color: 'var(--surface)' }}
                >
                  LƯU Ý CHẤM ĐIỂM
                </span>
                <h3 className="text-base font-extrabold text-[#0D1B4E]">
                  Các lỗi thường gặp cần tránh khi trình bày tự luận
                </h3>
              </div>
              <ul className="space-y-2 text-sm text-[#1E1B14] list-disc pl-5 leading-relaxed">
                {essay.guided.commonPitfalls.map((pitfall, i) => (
                  <li key={i}>{pitfall}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function CitationCard({
  badge,
  label,
  count,
  citations,
  isTotalWords = false,
  totalWords = 0,
  totalSentences = 0,
}: {
  badge: string;
  label: string;
  count: number;
  citations: SentenceCitation[];
  isTotalWords?: boolean;
  totalWords?: number;
  totalSentences?: number;
}) {
  return (
    <div
      className="p-3.5 rounded-xl border-2 space-y-2"
      style={{
        backgroundColor: count === 0 ? 'var(--error-surface)' : 'var(--surface)',
        borderColor: count === 0 ? 'var(--danger)' : 'var(--border-input)',
      }}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="font-stamp text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-[#F4EDE0] text-[#0D1B4E] border border-[#111827]">
          {badge}
        </span>
        <span
          className="font-stamp text-sm font-black tabular-nums"
          style={{ color: count === 0 ? 'var(--danger)' : 'var(--navy)' }}
        >
          = {count}
        </span>
      </div>

      <div className="font-stamp text-xs font-bold text-[#0D1B4E]">{label}</div>

      {isTotalWords ? (
        <p className="text-xs text-[#45464F] leading-relaxed">
          Cộng tổng số từ trong cả {totalSentences} câu huấn luyện thu được N = {totalWords}.
        </p>
      ) : citations.length === 0 ? (
        <p className="text-xs font-semibold text-[#BA1A1A]">
          Không xuất hiện ở bất kỳ câu nào trong ngữ liệu huấn luyện.
        </p>
      ) : (
        <ul className="space-y-1 text-xs text-[#45464F]">
          {citations.map((c) => (
            <li key={c.sentenceNumber} className="leading-snug">
              <strong className="text-[#0D1B4E]">Câu {c.sentenceNumber}</strong> ({c.occurrences}{' '}
              lần): <span className="font-stamp">{c.sentenceText}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
