import { useMemo, useState } from 'react';
import { Icon } from './Icon';
import { formatProbability } from '../../engine/modules/ngram/engine';
import type {
  BigramMatrixData,
  NgramOrder,
  TrigramTableRow,
  UnigramTableRow,
} from '../../engine/modules/ngram/engine';

interface MatrixTableProps {
  activeOrder: NgramOrder;
  unigramRows: UnigramTableRow[];
  bigramMatrix: BigramMatrixData;
  trigramRows: TrigramTableRow[];
  activeHighlight?: {
    context: string[];
    target: string;
  } | null;
}

export function MatrixTable({
  activeOrder,
  unigramRows,
  bigramMatrix,
  trigramRows,
  activeHighlight,
}: MatrixTableProps) {
  const [selectedTab, setSelectedTab] = useState<NgramOrder | null>(null);
  const [bigramDisplayMode, setBigramDisplayMode] = useState<'prob' | 'count'>('prob');
  const [trigramFilter, setTrigramFilter] = useState('');

  const viewOrder: NgramOrder = selectedTab ?? activeOrder;

  const filteredTrigrams = useMemo(() => {
    const q = trigramFilter.trim().toLowerCase();
    if (!q) return trigramRows;
    return trigramRows.filter(
      (row) =>
        row.contextKey.toLowerCase().includes(q) || row.target.toLowerCase().includes(q)
    );
  }, [trigramRows, trigramFilter]);

  return (
    <section className="nb-card p-5 sm:p-6 space-y-5" aria-labelledby="tables-heading">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span
              className="font-stamp text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 rounded border"
              style={{
                backgroundColor: 'var(--accent)',
                color: 'var(--navy)',
                borderColor: 'var(--ink)',
              }}
            >
              TRA CỨU MÔ HÌNH
            </span>
            {selectedTab !== null && selectedTab !== activeOrder && (
              <button
                type="button"
                onClick={() => setSelectedTab(null)}
                className="text-xs font-bold underline cursor-pointer"
                style={{ color: 'var(--navy)' }}
              >
                Đồng bộ theo bậc đang chọn ({activeOrder}-gram)
              </button>
            )}
          </div>
          <h2 id="tables-heading" className="text-xl font-extrabold" style={{ color: 'var(--navy)' }}>
            Bảng tần suất &amp; Ma trận xác suất
          </h2>
        </div>

        {/* Tab Switcher */}
        <div className="inline-flex flex-wrap gap-2" role="tablist" aria-label="Chọn bảng xem">
          {([1, 2, 3] as NgramOrder[]).map((order) => {
            const label = order === 1 ? 'Unigram' : order === 2 ? 'Bigram' : 'Trigram';
            const isSelected = viewOrder === order;
            return (
              <button
                key={order}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setSelectedTab(order)}
                className="nb-focus min-h-[44px] px-4 rounded-lg text-sm font-bold border-2 cursor-pointer transition-all"
                style={{
                  backgroundColor: isSelected ? 'var(--navy)' : 'var(--surface)',
                  color: isSelected ? 'var(--surface)' : 'var(--navy)',
                  borderColor: isSelected ? 'var(--deep-navy)' : 'var(--ink)',
                  boxShadow: isSelected ? '2px 2px 0 #FDB712' : '2px 2px 0 #000525',
                }}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {/* UNIGRAM TABLE */}
      {viewOrder === 1 && (
        <div className="space-y-3">
          {unigramRows.length === 0 ? (
            <EmptyTableNotice />
          ) : (
            <>
              {/* Desktop Table */}
              <div
                className="hidden md:block overflow-x-auto rounded-xl border-2"
                style={{ borderColor: 'var(--ink)', backgroundColor: 'var(--surface)' }}
              >
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr
                      className="border-b-2"
                      style={{
                        backgroundColor: 'var(--canvas)',
                        borderColor: 'var(--ink)',
                      }}
                    >
                      <th className="py-3 px-4 font-stamp text-xs font-bold uppercase tracking-wider text-[#0D1B4E]">
                        Từ (w)
                      </th>
                      <th className="py-3 px-4 font-stamp text-xs font-bold uppercase tracking-wider text-[#0D1B4E]">
                        Số lần xuất hiện C(w)
                      </th>
                      <th className="py-3 px-4 font-stamp text-xs font-bold uppercase tracking-wider text-[#0D1B4E]">
                        Phân số C(w)/N
                      </th>
                      <th className="py-3 px-4 font-stamp text-xs font-bold uppercase tracking-wider text-[#0D1B4E]">
                        Xác suất P(w)
                      </th>
                      <th className="py-3 px-4 font-stamp text-xs font-bold uppercase tracking-wider text-[#0D1B4E] w-48">
                        Tỷ trọng
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {unigramRows.map((row, idx) => {
                      const isHit =
                        activeOrder === 1 && activeHighlight?.target === row.token;
                      return (
                        <tr
                          key={row.token}
                          className="min-h-[48px] border-b transition-colors"
                          style={{
                            borderColor: 'var(--border-subtle)',
                            backgroundColor: isHit
                              ? 'var(--warning-cream)'
                              : idx % 2 === 1
                                ? '#FCF9F2'
                                : 'var(--surface)',
                          }}
                        >
                          <td className="py-3 px-4 font-bold text-sm" style={{ color: 'var(--navy)' }}>
                            <span className="inline-flex items-center gap-2">
                              {row.token}
                              {isHit && (
                                <span
                                  className="font-stamp text-[10px] px-1.5 py-0.5 rounded border font-bold"
                                  style={{
                                    backgroundColor: 'var(--accent)',
                                    color: 'var(--navy)',
                                    borderColor: 'var(--ink)',
                                  }}
                                >
                                  ĐANG XÉT
                                </span>
                              )}
                            </span>
                          </td>
                          <td className="py-3 px-4 font-stamp font-bold tabular-nums text-sm">
                            {row.count}
                          </td>
                          <td className="py-3 px-4 font-stamp tabular-nums text-sm text-[#45464F]">
                            {row.count} / {row.total}
                          </td>
                          <td
                            className="py-3 px-4 font-stamp font-bold tabular-nums text-sm"
                            style={{ color: 'var(--navy)' }}
                          >
                            {formatProbability(row.probability)}
                          </td>
                          <td className="py-3 px-4">
                            <div
                              className="h-2 w-full rounded overflow-hidden border border-[#111827]"
                              style={{ backgroundColor: 'var(--canvas)' }}
                            >
                              <div
                                className="h-full"
                                style={{
                                  width: `${Math.max(row.probability * 100, 2)}%`,
                                  backgroundColor: isHit ? 'var(--accent)' : 'var(--navy)',
                                }}
                              />
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Mobile Record Cards (no horizontal overflow) */}
              <div className="grid grid-cols-1 gap-3 md:hidden">
                {unigramRows.map((row) => {
                  const isHit = activeOrder === 1 && activeHighlight?.target === row.token;
                  return (
                    <div
                      key={row.token}
                      className="p-3.5 rounded-xl border-2 flex items-center justify-between gap-3"
                      style={{
                        borderColor: 'var(--ink)',
                        backgroundColor: isHit ? 'var(--warning-cream)' : 'var(--surface)',
                      }}
                    >
                      <div>
                        <div className="font-bold text-base" style={{ color: 'var(--navy)' }}>
                          {row.token}
                        </div>
                        <div className="font-stamp text-xs text-[#45464F] tabular-nums">
                          C(w) = {row.count} / {row.total}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-stamp text-xs uppercase text-[#45464F]">P(w)</div>
                        <div
                          className="font-stamp text-lg font-bold tabular-nums"
                          style={{ color: 'var(--navy)' }}
                        >
                          {formatProbability(row.probability)}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      )}

      {/* BIGRAM 2D MATRIX */}
      {viewOrder === 2 && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
              Hàng biểu diễn từ đứng trước <strong className="text-[#0D1B4E]">w&#7522;&#8331;&#8321;</strong>, cột
              biểu diễn từ tiếp theo <strong className="text-[#0D1B4E]">w&#7522;</strong>.
            </p>
            <div className="inline-flex rounded-lg border-2 border-[#111827] overflow-hidden bg-white">
              <button
                type="button"
                onClick={() => setBigramDisplayMode('prob')}
                className="min-h-[40px] px-3.5 text-xs font-bold cursor-pointer transition-colors"
                style={{
                  backgroundColor:
                    bigramDisplayMode === 'prob' ? 'var(--accent)' : 'var(--surface)',
                  color: 'var(--navy)',
                }}
              >
                Xác suất P(w&#7522; | w&#7522;&#8331;&#8321;)
              </button>
              <button
                type="button"
                onClick={() => setBigramDisplayMode('count')}
                className="min-h-[40px] px-3.5 text-xs font-bold border-l-2 border-[#111827] cursor-pointer transition-colors"
                style={{
                  backgroundColor:
                    bigramDisplayMode === 'count' ? 'var(--accent)' : 'var(--surface)',
                  color: 'var(--navy)',
                }}
              >
                Tần suất C(w&#7522;&#8331;&#8321;, w&#7522;)
              </button>
            </div>
          </div>

          {bigramMatrix.rows.length === 0 ? (
            <EmptyTableNotice />
          ) : (
            <div
              className="overflow-x-auto rounded-xl border-2 max-w-full"
              style={{ borderColor: 'var(--ink)', backgroundColor: 'var(--surface)' }}
            >
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr
                    className="border-b-2"
                    style={{ backgroundColor: 'var(--canvas)', borderColor: 'var(--ink)' }}
                  >
                    <th
                      className="py-3 px-3.5 font-stamp text-xs font-bold uppercase tracking-wider text-[#0D1B4E] sticky left-0 z-10 border-r-2 border-[#111827]"
                      style={{ backgroundColor: 'var(--canvas)' }}
                    >
                      w&#7522;&#8331;&#8321; \ w&#7522;
                    </th>
                    {bigramMatrix.cols.map((col) => (
                      <th
                        key={col}
                        className="py-3 px-3 font-stamp text-xs font-bold text-[#0D1B4E] text-center whitespace-nowrap"
                      >
                        {col}
                      </th>
                    ))}
                    <th className="py-3 px-3 font-stamp text-xs font-bold uppercase text-[#0D1B4E] text-right border-l-2 border-[#111827] whitespace-nowrap">
                      C(w&#7522;&#8331;&#8321;)
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {bigramMatrix.rows.map((row) => (
                    <tr
                      key={row}
                      className="border-b"
                      style={{ borderColor: 'var(--border-subtle)' }}
                    >
                      <th
                        scope="row"
                        className="py-2.5 px-3.5 font-stamp text-xs font-bold text-[#0D1B4E] sticky left-0 z-10 border-r-2 border-[#111827] whitespace-nowrap"
                        style={{ backgroundColor: 'var(--shell)' }}
                      >
                        {row}
                      </th>
                      {bigramMatrix.cols.map((col) => {
                        const count = bigramMatrix.counts[row]?.[col] ?? 0;
                        const prob = bigramMatrix.probabilities[row]?.[col] ?? 0;
                        const isActiveCell =
                          activeOrder === 2 &&
                          activeHighlight?.context[0] === row &&
                          activeHighlight?.target === col;

                        const cellBg = isActiveCell
                          ? 'var(--accent)'
                          : count > 0
                            ? `rgba(13, 27, 78, ${Math.min(0.06 + prob * 0.22, 0.28)})`
                            : 'var(--surface)';

                        return (
                          <td
                            key={col}
                            className="py-2.5 px-3 text-center font-stamp text-xs tabular-nums whitespace-nowrap transition-colors"
                            style={{
                              backgroundColor: cellBg,
                              color: isActiveCell
                                ? 'var(--navy)'
                                : count > 0
                                  ? 'var(--navy)'
                                  : 'var(--text-quiet)',
                              fontWeight: isActiveCell || count > 0 ? 700 : 500,
                              outline: isActiveCell ? '2px solid #0D1B4E' : undefined,
                            }}
                            title={`P(${col} | ${row}) = ${count}/${bigramMatrix.rowTotals[row]} = ${formatProbability(prob)}`}
                          >
                            {bigramDisplayMode === 'count'
                              ? count
                              : count === 0
                                ? '0'
                                : formatProbability(prob, 2)}
                          </td>
                        );
                      })}
                      <td
                        className="py-2.5 px-3 text-right font-stamp text-xs font-bold tabular-nums border-l-2 border-[#111827]"
                        style={{ backgroundColor: 'var(--paper)', color: 'var(--navy)' }}
                      >
                        {bigramMatrix.rowTotals[row]}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TRIGRAM TABLE */}
      {viewOrder === 3 && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
              Danh sách các bộ ba xuất hiện trong ngữ liệu (tổng{' '}
              <strong className="font-stamp text-[#0D1B4E] tabular-nums">
                {trigramRows.length}
              </strong>{' '}
              trigram phân biệt).
            </p>
            <div className="relative sm:w-72">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[#45464F]">
                <Icon name="search" size={18} />
              </span>
              <input
                type="text"
                value={trigramFilter}
                onChange={(e) => setTrigramFilter(e.target.value)}
                placeholder="Lọc theo ngữ cảnh hoặc từ..."
                aria-label="Lọc bảng Trigram"
                className="nb-input !pl-9 !py-2"
              />
            </div>
          </div>

          {filteredTrigrams.length === 0 ? (
            <EmptyTableNotice
              message={
                trigramFilter.trim()
                  ? `Không tìm thấy trigram nào khớp với "${trigramFilter}". Hãy thử từ khóa khác.`
                  : undefined
              }
            />
          ) : (
            <>
              {/* Desktop Table */}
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
                      <th className="py-3 px-4 font-stamp text-xs font-bold uppercase tracking-wider text-[#0D1B4E]">
                        Ngữ cảnh (w&#7522;&#8331;&#8322;, w&#7522;&#8331;&#8321;)
                      </th>
                      <th className="py-3 px-4 font-stamp text-xs font-bold uppercase tracking-wider text-[#0D1B4E]">
                        Từ tiếp theo (w&#7522;)
                      </th>
                      <th className="py-3 px-4 font-stamp text-xs font-bold uppercase tracking-wider text-[#0D1B4E]">
                        C(w&#7522;&#8331;&#8322;, w&#7522;&#8331;&#8321;, w&#7522;)
                      </th>
                      <th className="py-3 px-4 font-stamp text-xs font-bold uppercase tracking-wider text-[#0D1B4E]">
                        C(w&#7522;&#8331;&#8322;, w&#7522;&#8331;&#8321;)
                      </th>
                      <th className="py-3 px-4 font-stamp text-xs font-bold uppercase tracking-wider text-[#0D1B4E]">
                        P(w&#7522; | w&#7522;&#8331;&#8322;, w&#7522;&#8331;&#8321;)
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredTrigrams.map((row, idx) => {
                      const isHit =
                        activeOrder === 3 &&
                        activeHighlight?.context[0] === row.context[0] &&
                        activeHighlight?.context[1] === row.context[1] &&
                        activeHighlight?.target === row.target;

                      return (
                        <tr
                          key={`${row.contextKey}__${row.target}`}
                          className="min-h-[48px] border-b"
                          style={{
                            borderColor: 'var(--border-subtle)',
                            backgroundColor: isHit
                              ? 'var(--warning-cream)'
                              : idx % 2 === 1
                                ? '#FCF9F2'
                                : 'var(--surface)',
                          }}
                        >
                          <td className="py-3 px-4 font-stamp text-sm font-bold text-[#0D1B4E]">
                            ({row.context[0]}, {row.context[1]})
                          </td>
                          <td className="py-3 px-4 font-bold text-sm">
                            <span className="inline-flex items-center gap-2">
                              {row.target}
                              {isHit && (
                                <span
                                  className="font-stamp text-[10px] px-1.5 py-0.5 rounded border font-bold"
                                  style={{
                                    backgroundColor: 'var(--accent)',
                                    color: 'var(--navy)',
                                    borderColor: 'var(--ink)',
                                  }}
                                >
                                  ĐANG XÉT
                                </span>
                              )}
                            </span>
                          </td>
                          <td className="py-3 px-4 font-stamp font-bold tabular-nums text-sm">
                            {row.count}
                          </td>
                          <td className="py-3 px-4 font-stamp tabular-nums text-sm text-[#45464F]">
                            {row.contextCount}
                          </td>
                          <td className="py-3 px-4 font-stamp font-bold tabular-nums text-sm text-[#0D1B4E]">
                            {row.count}/{row.contextCount} = {formatProbability(row.probability)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Mobile Record Cards */}
              <div className="grid grid-cols-1 gap-3 md:hidden">
                {filteredTrigrams.map((row) => {
                  const isHit =
                    activeOrder === 3 &&
                    activeHighlight?.context[0] === row.context[0] &&
                    activeHighlight?.context[1] === row.context[1] &&
                    activeHighlight?.target === row.target;

                  return (
                    <div
                      key={`${row.contextKey}__${row.target}`}
                      className="p-3.5 rounded-xl border-2 space-y-1.5"
                      style={{
                        borderColor: 'var(--ink)',
                        backgroundColor: isHit ? 'var(--warning-cream)' : 'var(--surface)',
                      }}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-stamp text-xs font-bold text-[#45464F]">
                          ({row.context[0]}, {row.context[1]}) →
                        </span>
                        <span className="font-bold text-base text-[#0D1B4E]">{row.target}</span>
                      </div>
                      <div className="flex items-center justify-between text-xs font-stamp tabular-nums">
                        <span className="text-[#45464F]">
                          Tần suất: {row.count} / {row.contextCount}
                        </span>
                        <span className="font-bold text-sm text-[#0D1B4E]">
                          P = {formatProbability(row.probability)}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      )}
    </section>
  );
}

function EmptyTableNotice({ message }: { message?: string }) {
  return (
    <div
      className="p-6 rounded-xl border-2 border-dashed text-center space-y-2"
      style={{ borderColor: 'var(--border-input)', backgroundColor: 'var(--shell)' }}
    >
      <div className="inline-flex items-center justify-center w-10 h-10 rounded-lg border-2 border-[#111827] bg-[#FFFDF7] text-[#0D1B4E]">
        <Icon name="table_chart" size={22} />
      </div>
      <h3 className="font-bold text-sm text-[#0D1B4E]">Chưa có dữ liệu bảng</h3>
      <p className="text-sm text-[#45464F] max-w-md mx-auto">
        {message ?? 'Hãy nhập ít nhất một câu vào ngữ liệu huấn luyện để hệ thống lập bảng đếm và tính xác suất.'}
      </p>
    </div>
  );
}
