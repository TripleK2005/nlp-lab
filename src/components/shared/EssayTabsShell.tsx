import { useEffect, useId, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Icon } from './Icon';

type EssayTab = 'clean' | 'guided';

interface EssayTabsShellProps {
  id?: string;
  title: string;
  subtitle: string;
  cleanHeaderTitle: string;
  plainTextToCopy: string;
  cleanContent: ReactNode;
  guidedContent: ReactNode;
}

export function EssayTabsShell({
  id = 'essay-solution',
  title,
  subtitle,
  cleanHeaderTitle,
  plainTextToCopy,
  cleanContent,
  guidedContent,
}: EssayTabsShellProps) {
  const [activeTab, setActiveTab] = useState<EssayTab>('clean');
  const [copied, setCopied] = useState(false);

  const baseId = useId();
  const cleanTabId = `${baseId}-tab-clean`;
  const guidedTabId = `${baseId}-tab-guided`;

  const cleanTabRef = useRef<HTMLButtonElement>(null);
  const guidedTabRef = useRef<HTMLButtonElement>(null);
  const cleanPanelRef = useRef<HTMLDivElement>(null);
  const guidedPanelRef = useRef<HTMLDivElement>(null);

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
  }, []);

  useEffect(() => {
    setCopied(false);
  }, [plainTextToCopy]);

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
    const btn = next === 'clean' ? cleanTabRef.current : guidedTabRef.current;
    btn?.focus();
    btn?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(plainTextToCopy);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = plainTextToCopy;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2200);
  };

  return (
    <section id={id} className="nb-card p-5 sm:p-6 space-y-5" aria-labelledby={`${baseId}-heading`}>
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
            id={`${baseId}-heading`}
            className="text-xl font-extrabold"
            style={{ color: 'var(--navy)' }}
          >
            {title}
          </h2>
          <p className="text-sm max-w-[65ch]" style={{ color: 'var(--text-muted)' }}>
            {subtitle}
          </p>
        </div>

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
              className={activeTab === 'clean' ? 'text-[var(--accent)]' : 'text-[var(--navy)]'}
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
              className={activeTab === 'guided' ? 'text-[var(--accent)]' : 'text-[var(--navy)]'}
            />
            <span>Hướng dẫn chi tiết kèm giải</span>
          </button>
        </div>
      </div>

      <div className="grid">
        {/* TAB 1: CLEAN EXAM WRITEUP */}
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
              boxShadow: 'var(--shadow-md)',
            }}
          >
            <div
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b-2"
              style={{ borderColor: 'var(--border-subtle)' }}
            >
              <div>
                <div className="font-stamp text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  MẪU BÀI LÀM TỰ LUẬN HOÀN CHỈNH
                </div>
                <h3 className="text-lg font-extrabold text-[var(--navy)]">{cleanHeaderTitle}</h3>
              </div>

              <button
                type="button"
                onClick={handleCopy}
                className="nb-btn nb-btn-secondary !px-3.5 self-start sm:self-center"
              >
                <Icon
                  name={copied ? 'check' : 'content_copy'}
                  size={18}
                  className={copied ? 'text-[var(--success)]' : 'text-[var(--navy)]'}
                />
                <span>{copied ? 'Đã sao chép' : 'Sao chép bài làm'}</span>
              </button>
            </div>

            {cleanContent}
          </div>
        </div>

        {/* TAB 2: GUIDED WALKTHROUGH */}
        <div
          ref={guidedPanelRef}
          role="tabpanel"
          aria-labelledby={guidedTabId}
          tabIndex={activeTab === 'guided' ? 0 : undefined}
          {...(activeTab === 'guided' ? {} : ({ hidden: 'until-found' } as Record<string, unknown>))}
          style={{ gridArea: '1 / 1' }}
        >
          <div className="space-y-5">{guidedContent}</div>
        </div>
      </div>
    </section>
  );
}
