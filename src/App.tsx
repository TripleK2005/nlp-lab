import { useEffect, useState } from 'react';
import { Icon } from './components/shared/Icon';
import { ALGORITHM_MODULES, getModuleMeta } from './engine/core/registry';
import type { ModuleId } from './engine/core/types';
import { CykPage } from './modules/cyk/CykPage';
import { FormalGrammarPage } from './modules/formal-grammar/FormalGrammarPage';
import { HmmBigramPage } from './modules/hmm-bigram/HmmBigramPage';
import { LongestMatchingPage } from './modules/longest-matching/LongestMatchingPage';
import { NgramPage } from './modules/ngram/NgramPage';

export function App() {
  const [activeModuleId, setActiveModuleId] = useState<ModuleId>('ngram');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const activeModule = getModuleMeta(activeModuleId);
  const activeCount = ALGORITHM_MODULES.filter((m) => m.status === 'active').length;

  // Sync data-phase to <html> so body background & scrollbar track match the active phase tone
  useEffect(() => {
    document.documentElement.dataset.phase = activeModuleId;
  }, [activeModuleId]);

  const handleSelectModule = (id: ModuleId) => {
    setActiveModuleId(id);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div
      data-phase={activeModuleId}
      className="min-h-screen flex flex-col transition-colors duration-200"
      style={{ backgroundColor: 'var(--canvas)' }}
    >
      {/* Mobile Sidebar Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-[#000525]/45 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Fixed Sidebar (288px desktop, overlay drawer mobile) */}
      <aside
        aria-label="Điều hướng học phần"
        className={`fixed inset-y-0 left-0 z-50 w-[288px] flex flex-col border-r-[3px] transition-transform duration-300 lg:translate-x-0 lg:visible ${
          mobileMenuOpen ? 'translate-x-0 visible' : '-translate-x-[calc(100%+6px)] invisible'
        }`}
        style={{
          backgroundColor: 'var(--shell)',
          borderColor: 'var(--deep-navy)',
        }}
      >
        {/* Brand Block */}
        <div
          className="h-16 px-5 flex items-center justify-between border-b-[3px] shrink-0"
          style={{ borderColor: 'var(--deep-navy)' }}
        >
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-lg border-2 flex items-center justify-center shrink-0"
              style={{
                backgroundColor: 'var(--navy)',
                borderColor: 'var(--deep-navy)',
                boxShadow: '2px 2px 0 var(--accent)',
              }}
            >
              <Icon name="school" size={22} className="text-[var(--accent)]" />
            </div>
            <div className="leading-tight">
              <div className="font-extrabold text-base tracking-tight text-[var(--navy)]">
                NLP Lab
              </div>
              <div className="font-stamp text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                Xử lý Ngôn ngữ Tự nhiên
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="lg:hidden min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-lg border-2 border-[var(--ink)] bg-[var(--surface)] text-[var(--navy)] cursor-pointer"
            aria-label="Đóng thanh điều hướng"
          >
            <Icon name="close" size={20} />
          </button>
        </div>

        {/* Navigation List */}
        <nav className="flex-1 overflow-y-auto p-4 space-y-5">
          <div className="space-y-2.5">
            <div className="font-stamp text-[11px] font-bold uppercase tracking-[0.06em] px-1 text-[var(--text-muted)]">
              Các mô-đun mô phỏng (5 Phase)
            </div>

            <ul className="space-y-2.5">
              {ALGORITHM_MODULES.map((mod) => {
                const isActive = mod.id === activeModuleId;

                return (
                  <li key={mod.id}>
                    <button
                      type="button"
                      onClick={() => handleSelectModule(mod.id)}
                      aria-current={isActive ? 'page' : undefined}
                      className={`nb-nav-item nb-focus w-full text-left px-3.5 py-3 flex items-start gap-3 cursor-pointer ${
                        isActive ? 'nb-nav-item-active' : ''
                      }`}
                    >
                      <span
                        className="w-8 h-8 rounded-md border flex items-center justify-center shrink-0 mt-0.5"
                        style={{
                          backgroundColor: isActive ? mod.theme.accent : mod.theme.canvas,
                          borderColor: isActive ? 'var(--deep-navy)' : mod.theme.primary,
                          color: mod.theme.primary,
                        }}
                      >
                        <Icon name={mod.icon} size={18} />
                      </span>

                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className="font-stamp text-[10px] font-bold uppercase tracking-wider"
                            style={{
                              color: isActive ? mod.theme.accent : 'var(--text-muted)',
                            }}
                          >
                            PHASE 0{mod.phase}
                          </span>
                          {/* Distinct Phase Color Swatch Pill */}
                          <span
                            className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded border text-[9px] font-stamp font-bold uppercase"
                            style={{
                              backgroundColor: isActive ? 'rgba(255,255,255,0.12)' : 'var(--surface)',
                              borderColor: isActive ? mod.theme.accent : 'var(--border-input)',
                              color: isActive ? mod.theme.accent : 'var(--text-muted)',
                            }}
                            title={`Tone màu: ${mod.theme.label}`}
                          >
                            <span
                              className="w-2 h-2 rounded-full inline-block border border-black/20"
                              style={{ backgroundColor: mod.theme.primary }}
                            />
                            <span
                              className="w-2 h-2 rounded-full inline-block border border-black/20"
                              style={{ backgroundColor: mod.theme.accent }}
                            />
                          </span>
                        </div>

                        <div
                          className="text-sm font-extrabold leading-snug"
                          style={{ color: isActive ? 'var(--surface)' : 'var(--navy)' }}
                        >
                          {mod.shortName}
                        </div>
                        <div
                          className="text-xs truncate"
                          style={{ color: isActive ? '#E9E2D5' : 'var(--text-muted)' }}
                        >
                          {mod.chapter}
                        </div>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        </nav>

        {/* Sidebar Footer: Progress summary */}
        <div
          className="p-4 border-t-2 space-y-2 shrink-0"
          style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--paper)' }}
        >
          <div className="flex items-center justify-between text-xs font-bold">
            <span className="font-stamp uppercase tracking-wider text-[var(--text-muted)]">
              Hoàn thiện toàn bộ
            </span>
            <span className="font-stamp tabular-nums text-[var(--navy)]">
              {activeCount} / {ALGORITHM_MODULES.length} phase
            </span>
          </div>
          <div
            className="h-2 w-full rounded overflow-hidden border"
            style={{ backgroundColor: 'var(--canvas)', borderColor: 'var(--ink)' }}
          >
            <div
              className="h-full relative"
              style={{
                width: `${(activeCount / ALGORITHM_MODULES.length) * 100}%`,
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
      </aside>

      {/* Main Column (shifted 288px on lg desktop) */}
      <div className="flex-1 flex flex-col lg:pl-[288px] min-w-0">
        {/* Fixed Top Header (64px) */}
        <header
          className="sticky top-0 z-30 h-16 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 border-b-[3px]"
          style={{
            backgroundColor: 'var(--shell)',
            borderColor: 'var(--deep-navy)',
          }}
        >
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-lg border-2 border-[var(--ink)] bg-[var(--surface)] text-[var(--navy)] cursor-pointer"
              aria-label="Mở thanh điều hướng"
            >
              <Icon name="menu" size={22} />
            </button>

            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs font-stamp font-bold uppercase tracking-wider text-[var(--text-muted)]">
                <span className="hidden sm:inline">Học phần XLNNTN</span>
                <span className="hidden sm:inline">/</span>
                <span className="text-[var(--navy)]">{activeModule.code}</span>
              </div>
              <div className="text-sm sm:text-base font-extrabold text-[var(--navy)] truncate">
                {activeModule.name}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span
              className="hidden sm:inline-flex items-center gap-2 font-stamp text-xs font-bold px-3 py-1.5 rounded-lg border-2"
              style={{
                backgroundColor: 'var(--paper)',
                borderColor: 'var(--ink)',
                color: 'var(--navy)',
                boxShadow: 'var(--shadow-sm)',
              }}
            >
              <span
                className="w-2.5 h-2.5 rounded-full inline-block border border-black/25"
                style={{ backgroundColor: activeModule.theme.primary }}
              />
              <span
                className="w-2.5 h-2.5 rounded-full inline-block border border-black/25"
                style={{ backgroundColor: activeModule.theme.accent }}
              />
              <span>{activeModule.theme.label}</span>
            </span>
          </div>
        </header>

        {/* Main Learning Content Area */}
        <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-6">
          {activeModuleId === 'ngram' && <NgramPage />}
          {activeModuleId === 'longest-matching' && <LongestMatchingPage />}
          {activeModuleId === 'hmm-bigram' && <HmmBigramPage />}
          {activeModuleId === 'cyk' && <CykPage />}
          {activeModuleId === 'formal-grammar' && <FormalGrammarPage />}
        </main>
      </div>
    </div>
  );
}

export default App;
