import { useId, useMemo, useState } from 'react';
import { Icon } from '../../components/shared/Icon';
import { cellKey } from '../../engine/modules/cyk/engine';
import type { CykBackpointer, CykResult } from '../../engine/modules/cyk/engine';

type ArrowMode = 'parse-tree' | 'len2' | 'selected' | 'none';

interface DerivedArrowPair {
  targetRow: number; // 0-indexed (i - 1)
  targetCol: number; // 1-indexed (j)
  leftRow: number;   // targetRow
  leftCol: number;   // splitK (1-indexed)
  rightRow: number;  // splitK (0-indexed!)
  rightCol: number;  // targetCol
  lhs: string;
  leftSymbol: string;
  rightSymbol: string;
}

interface CykExamMatrixProps {
  result: CykResult;
  /** Optional controlled step-player props (used in #cyk-trace) */
  showFullTable?: boolean;
  visibleUpToStep?: number;
  cellToStepIndex?: Map<string, number>;
  activeCell?: { row: number; col: number } | null;
  activeSplit?: { leftRange: [number, number]; rightRange: [number, number] } | null;
  onSelectCellStep?: (stepIdx: number) => void;
}

/**
 * Exam-standard Upper-Triangular CYK Matrix (rows 0..n-1, columns 1..n with word headers)
 * with pixel-aligned horizontal (→) and vertical (↑) derivation arrows matching Slide Bài 5.
 */
export function CykExamMatrix({
  result,
  showFullTable = true,
  visibleUpToStep = Number.MAX_SAFE_INTEGER,
  cellToStepIndex,
  activeCell,
  activeSplit,
  onSelectCellStep,
}: CykExamMatrixProps) {
  const n = result.displayTokens.length;
  const isControlled = activeCell !== undefined;
  const [arrowMode, setArrowMode] = useState<ArrowMode>(
    isControlled ? 'selected' : result.accepted ? 'parse-tree' : 'len2'
  );
  const [internalSelectedCell, setInternalSelectedCell] = useState<{
    row: number;
    col: number;
  } | null>(null);
  const selectedCell = isControlled ? activeCell : internalSelectedCell;
  const uid = useId();
  const arrowId = `${uid}-cyk-arrow`;
  const arrowActiveId = `${uid}-cyk-arrow-active`;

  // Collect derivation arrow pairs along the winning parse tree starting from (1, n)
  const parseTreeArrows = useMemo<DerivedArrowPair[]>(() => {
    if (!result.accepted || n === 0) return [];
    const pairs: DerivedArrowPair[] = [];
    const visited = new Set<string>();

    function collect(i: number, j: number, sym: string) {
      const visitKey = `${i},${j},${sym}`;
      if (visited.has(visitKey)) return;
      visited.add(visitKey);

      const cell = result.table[cellKey(i, j)];
      const bp = cell?.backpointers.find((b) => b.symbol === sym);
      if (!bp || bp.kind !== 'binary' || bp.splitK === undefined) return;

      const k = bp.splitK;
      pairs.push({
        targetRow: i - 1,
        targetCol: j,
        leftRow: i - 1,
        leftCol: k,
        rightRow: k,
        rightCol: j,
        lhs: bp.symbol,
        leftSymbol: bp.leftSymbol ?? '',
        rightSymbol: bp.rightSymbol ?? '',
      });

      collect(i, k, bp.leftSymbol ?? '');
      collect(k + 1, j, bp.rightSymbol ?? '');
    }

    collect(1, n, result.startSymbol);
    return pairs;
  }, [result, n]);

  // Collect all length-2 adjacent derivation arrows (exactly like the Slide Bài 5 screenshot!)
  const len2Arrows = useMemo<DerivedArrowPair[]>(() => {
    const pairs: DerivedArrowPair[] = [];
    for (let i = 1; i <= n - 1; i++) {
      const j = i + 1;
      const cell = result.table[cellKey(i, j)];
      const bp = cell?.backpointers.find((b) => b.kind === 'binary' && b.splitK === i);
      if (!bp) continue;
      pairs.push({
        targetRow: i - 1,
        targetCol: j,
        leftRow: i - 1,
        leftCol: i,
        rightRow: i,
        rightCol: j,
        lhs: bp.symbol,
        leftSymbol: bp.leftSymbol ?? '',
        rightSymbol: bp.rightSymbol ?? '',
      });
    }
    return pairs;
  }, [result.table, n]);

  // Backpointers for the user-clicked cell (if any)
  const selectedBackpointers = useMemo<CykBackpointer[]>(() => {
    if (!selectedCell) return [];
    const cell = result.table[cellKey(selectedCell.row + 1, selectedCell.col)];
    return cell?.backpointers ?? [];
  }, [selectedCell, result.table]);

  const selectedCellArrows = useMemo<DerivedArrowPair[]>(() => {
    if (!selectedCell) return [];

    // In controlled trace mode, always show arrows for the user-selected split k
    if (isControlled && activeSplit) {
      return [
        {
          targetRow: selectedCell.row,
          targetCol: selectedCell.col,
          leftRow: activeSplit.leftRange[0] - 1,
          leftCol: activeSplit.leftRange[1],
          rightRow: activeSplit.rightRange[0] - 1,
          rightCol: activeSplit.rightRange[1],
          lhs: '',
          leftSymbol: '',
          rightSymbol: '',
        },
      ];
    }

    const bp = selectedBackpointers.find((b) => b.kind === 'binary' && b.splitK !== undefined);
    if (!bp || bp.splitK === undefined) return [];
    const k = bp.splitK;
    return [
      {
        targetRow: selectedCell.row,
        targetCol: selectedCell.col,
        leftRow: selectedCell.row,
        leftCol: k,
        rightRow: k,
        rightCol: selectedCell.col,
        lhs: bp.symbol,
        leftSymbol: bp.leftSymbol ?? '',
        rightSymbol: bp.rightSymbol ?? '',
      },
    ];
  }, [isControlled, activeSplit, selectedCell, selectedBackpointers]);

  const displayedArrows = useMemo<DerivedArrowPair[]>(() => {
    if (arrowMode === 'none') return [];
    if (selectedCell && selectedCellArrows.length > 0) return selectedCellArrows;
    if (arrowMode === 'selected') return selectedCellArrows;
    if (arrowMode === 'len2') return len2Arrows;
    return parseTreeArrows.length > 0 ? parseTreeArrows : len2Arrows;
  }, [arrowMode, selectedCell, selectedCellArrows, len2Arrows, parseTreeArrows]);

  const highlightedSourceKeys = useMemo(() => {
    const set = new Set<string>();
    if (isControlled && activeSplit) {
      set.add(`${activeSplit.leftRange[0] - 1},${activeSplit.leftRange[1]}`);
      set.add(`${activeSplit.rightRange[0] - 1},${activeSplit.rightRange[1]}`);
      return set;
    }
    if (selectedCell && selectedCellArrows.length > 0) {
      for (const ar of selectedCellArrows) {
        set.add(`${ar.leftRow},${ar.leftCol}`);
        set.add(`${ar.rightRow},${ar.rightCol}`);
      }
    }
    return set;
  }, [isControlled, activeSplit, selectedCell, selectedCellArrows]);

  if (n === 0) return null;

  // Fixed pixel geometry so SVG arrow overlay aligns cleanly with HTML table cells
  const rowHeaderW = 48;
  const cellW = Math.max(82, Math.min(104, Math.floor(680 / Math.max(n, 1))));
  const wordHeaderH = 42;
  const colIndexH = 34;
  const cellH = 54;
  const totalW = rowHeaderW + n * cellW;
  const totalH = wordHeaderH + colIndexH + n * cellH;

  const cellCenterX = (col1Based: number) => rowHeaderW + (col1Based - 1) * cellW + cellW / 2;
  const cellCenterY = (row0Based: number) => wordHeaderH + colIndexH + row0Based * cellH + cellH / 2;

  return (
    <div className="space-y-3">
      {/* Arrow Mode Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5">
        <p className="text-xs font-semibold text-[var(--text-muted)]">
          Hàng đánh số <strong className="font-stamp text-[var(--navy)]">0 .. {n - 1}</strong>, cột
          đánh số <strong className="font-stamp text-[var(--navy)]">1 .. {n}</strong>. Ô{' '}
          <strong className="font-stamp text-[var(--navy)]">(i, j)</strong> ứng với chuỗi con{' '}
          <strong className="font-stamp text-[var(--navy)]">T[i+1, j]</strong> (nhấn vào ô để xem
          mũi tên truy vết).
        </p>

        {!isControlled && (
          <div className="inline-flex shrink-0 flex-nowrap rounded-lg border-2 border-[var(--ink)] overflow-hidden bg-[var(--surface)] self-start md:self-auto">
            {(
              [
                { id: 'parse-tree', label: 'Cây cú pháp' },
                { id: 'len2', label: 'Độ dài 2 (như slide)' },
                { id: 'none', label: 'Ẩn mũi tên' },
              ] as { id: ArrowMode; label: string }[]
            ).map((mode, mIdx) => {
              const isActive = arrowMode === mode.id && !selectedCell;
              return (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => {
                    setInternalSelectedCell(null);
                    setArrowMode(mode.id);
                  }}
                  className={`min-h-[36px] px-2.5 text-xs font-bold whitespace-nowrap cursor-pointer transition-colors ${
                    mIdx > 0 ? 'border-l-2 border-[var(--ink)]' : ''
                  }`}
                  style={{
                    backgroundColor: isActive ? 'var(--navy)' : 'var(--surface)',
                    color: isActive ? '#FFFFFF' : 'var(--navy)',
                  }}
                >
                  {mode.label}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Exact Pixel-Aligned Upper-Triangular Table + SVG Arrow Overlay */}
      <div className="overflow-x-auto rounded-xl border-2 border-[var(--ink)] bg-[var(--surface)] p-3">
        <div
          className="relative mx-auto select-none"
          style={{ width: `${totalW}px`, height: `${totalH}px` }}
        >
          {/* Underlying Grid */}
          <table
            className="border-collapse table-fixed"
            style={{ width: `${totalW}px`, height: `${totalH}px` }}
            aria-label="Bảng CYK dạng tam giác trên chuẩn bài thi"
          >
            <colgroup>
              <col style={{ width: `${rowHeaderW}px` }} />
              {result.displayTokens.map((_, idx) => (
                <col key={idx} style={{ width: `${cellW}px` }} />
              ))}
            </colgroup>

            <thead>
              {/* Row 1: Words */}
              <tr style={{ height: `${wordHeaderH}px` }}>
                <th
                  className="bg-[var(--surface)]"
                  aria-label="Góc trống"
                />
                {result.displayTokens.map((tok, idx) => (
                  <th
                    key={`w-${idx}`}
                    scope="col"
                    className="font-stamp text-sm font-extrabold text-white text-center border-2 border-[var(--surface)]"
                    style={{ backgroundColor: 'var(--navy)' }}
                  >
                    {tok}
                  </th>
                ))}
              </tr>

              {/* Row 2: Column Indices 1..n */}
              <tr style={{ height: `${colIndexH}px` }}>
                <th className="bg-[var(--surface)]" aria-label="Chỉ số cột" />
                {result.displayTokens.map((_, idx) => (
                  <th
                    key={`c-${idx}`}
                    scope="col"
                    className="font-stamp text-xs font-black text-[var(--navy)] text-center tabular-nums border-2 border-[var(--surface)]"
                    style={{ backgroundColor: 'var(--canvas)' }}
                  >
                    {idx + 1}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody>
              {Array.from({ length: n }, (_, row) => {
                const isEvenRow = row % 2 === 0;
                const rowBaseBg = isEvenRow ? 'var(--shell)' : 'var(--canvas)';

                return (
                  <tr key={`r-${row}`} style={{ height: `${cellH}px` }}>
                    {/* Left Row Header 0..n-1 */}
                    <th
                      scope="row"
                      className="font-stamp text-xs font-black text-[var(--navy)] text-center tabular-nums border-2 border-[var(--surface)]"
                      style={{ backgroundColor: 'var(--canvas)' }}
                    >
                      {row}
                    </th>

                    {/* Matrix Columns 1..n */}
                    {Array.from({ length: n }, (_, cIdx) => {
                      const col = cIdx + 1;
                      const isLowerUnused = col <= row;

                      if (isLowerUnused) {
                        return (
                          <td
                            key={`cell-${row}-${col}`}
                            className="border-2 border-[var(--surface)]"
                            style={{ backgroundColor: rowBaseBg, opacity: 0.65 }}
                          />
                        );
                      }

                      const key = cellKey(row + 1, col);
                      const cell = result.table[key];
                      const stepIdx = cellToStepIndex?.get(key) ?? 0;
                      const isVisible = showFullTable || stepIdx <= visibleUpToStep;
                      const symbols = cell?.symbols ?? [];
                      const isTopRight = row === 0 && col === n;
                      const isSelected =
                        selectedCell?.row === row && selectedCell?.col === col;
                      const isHighlightedSource = highlightedSourceKeys.has(`${row},${col}`);

                      let cellBg = rowBaseBg;
                      let textColor = 'var(--navy)';

                      if (isSelected) {
                        cellBg = 'var(--accent)';
                        textColor = 'var(--navy)';
                      } else if (isHighlightedSource) {
                        cellBg = 'var(--info-surface)';
                        textColor = 'var(--navy)';
                      } else if (isTopRight && isVisible) {
                        cellBg = result.accepted
                          ? 'var(--success-surface)'
                          : 'var(--error-surface)';
                        textColor = result.accepted ? 'var(--success)' : 'var(--danger)';
                      }

                      return (
                        <td
                          key={`cell-${row}-${col}`}
                          className="p-0 border-2 border-[var(--surface)] text-center align-middle"
                          style={{ backgroundColor: isVisible ? cellBg : 'var(--surface)' }}
                        >
                          <button
                            type="button"
                            onClick={() => {
                              if (isControlled && onSelectCellStep && cellToStepIndex) {
                                const targetStep = cellToStepIndex.get(key);
                                if (targetStep !== undefined) onSelectCellStep(targetStep);
                              } else {
                                setInternalSelectedCell((prev) =>
                                  prev?.row === row && prev?.col === col ? null : { row, col }
                                );
                              }
                            }}
                            className="w-full h-full px-1 flex items-center justify-center cursor-pointer nb-focus"
                            style={{
                              outline: isSelected
                                ? '2.5px solid var(--ink)'
                                : isTopRight && isVisible
                                  ? `2px solid ${result.accepted ? 'var(--success)' : 'var(--danger)'}`
                                  : undefined,
                              outlineOffset: '-2px',
                            }}
                            title={`Ô (${row}, ${col}) — T[${row + 1}, ${col}]: ${!isVisible ? 'chưa điền' : symbols.length > 0 ? symbols.join(', ') : '∅'}`}
                          >
                            <span
                              className="font-stamp text-xs sm:text-[13px] font-extrabold leading-tight break-words"
                              style={{ color: isVisible ? textColor : 'var(--text-quiet)' }}
                            >
                              {!isVisible ? '…' : symbols.length > 0 ? symbols.join(', ') : ''}
                            </span>
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>

          {/* Pixel-Aligned SVG Arrow Overlay (→ from left child, ↑ from right child) */}
          {displayedArrows.length > 0 && (
            <svg
              width={totalW}
              height={totalH}
              viewBox={`0 0 ${totalW} ${totalH}`}
              className="absolute inset-0 pointer-events-none"
              aria-hidden="true"
            >
              <defs>
                <marker
                  id={arrowId}
                  viewBox="0 0 10 10"
                  refX="8.5"
                  refY="5"
                  markerWidth="6.5"
                  markerHeight="6.5"
                  orient="auto"
                >
                  <path d="M 0 1.5 L 10 5 L 0 8.5 z" fill="var(--ink)" />
                </marker>
                <marker
                  id={arrowActiveId}
                  viewBox="0 0 10 10"
                  refX="8.5"
                  refY="5"
                  markerWidth="7.5"
                  markerHeight="7.5"
                  orient="auto"
                >
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--navy)" />
                </marker>
              </defs>

              {displayedArrows.map((ar, idx) => {
                const tx = cellCenterX(ar.targetCol);
                const ty = cellCenterY(ar.targetRow);
                const lx = cellCenterX(ar.leftCol);
                const rx = cellCenterX(ar.rightCol);
                const ry = cellCenterY(ar.rightRow);

                const isFocus =
                  selectedCell?.row === ar.targetRow && selectedCell?.col === ar.targetCol;
                const strokeColor = isFocus ? 'var(--navy)' : 'var(--ink)';
                const strokeW = isFocus ? 2.4 : 1.8;
                const marker = isFocus ? `url(#${arrowActiveId})` : `url(#${arrowId})`;

                // Horizontal arrow (→): from right side of left child to left side of target
                const horizSpan = ar.targetCol - ar.leftCol;
                const hStartX = lx + 20;
                const hEndX = tx - 18;
                const hY = ty + 2;

                // Vertical arrow (↑): from top side of right child up to bottom side of target
                const vertSpan = ar.rightRow - ar.targetRow;
                const vX = rx;
                const vStartY = ry - 14;
                const vEndY = ty + 14;

                // If spanning >1 cell, curve gently so arrow never cuts awkwardly through text
                const horizPath =
                  horizSpan === 1
                    ? `M ${hStartX} ${hY} L ${hEndX} ${hY}`
                    : `M ${lx + 14} ${ty - 11} Q ${(lx + tx) / 2} ${ty - 24} ${tx - 14} ${ty - 11}`;

                const vertPath =
                  vertSpan === 1
                    ? `M ${vX} ${vStartY} L ${vX} ${vEndY}`
                    : `M ${rx + 18} ${ry - 10} Q ${rx + 32} ${(ry + ty) / 2} ${tx + 18} ${ty + 10}`;

                return (
                  <g key={`${ar.targetRow}-${ar.targetCol}-${idx}`} opacity={isFocus ? 1 : 0.85}>
                    <path
                      d={horizPath}
                      fill="none"
                      stroke={strokeColor}
                      strokeWidth={strokeW}
                      markerEnd={marker}
                    />
                    <path
                      d={vertPath}
                      fill="none"
                      stroke={strokeColor}
                      strokeWidth={strokeW}
                      markerEnd={marker}
                    />
                  </g>
                );
              })}
            </svg>
          )}
        </div>
      </div>

      {/* Selected Cell Derivation Strip (only in standalone exam-matrix mode) */}
      {!isControlled && selectedCell && (
        <div className="p-3.5 rounded-xl border-2 bg-[var(--shell)] border-[var(--navy)] flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
          <div className="font-stamp font-bold text-[var(--navy)] space-y-0.5">
            <div>
              Ô ({selectedCell.row}, {selectedCell.col}) [T[{selectedCell.row + 1},{' '}
              {selectedCell.col}]]:{' '}
              {selectedBackpointers.length > 0 ? (
                selectedBackpointers.map((bp, i) => (
                  <span key={i} className="inline-block mr-3">
                    {bp.kind === 'lexical'
                      ? `${bp.symbol} → "${bp.terminal}"`
                      : `${bp.symbol} → ${bp.leftSymbol} ${bp.rightSymbol} (từ (${selectedCell.row},${bp.splitK}) → và (${bp.splitK},${selectedCell.col}) ↑)`}
                  </span>
                ))
              ) : (
                <span className="text-[var(--text-muted)]">∅ (không có luật khớp)</span>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setInternalSelectedCell(null)}
            className="inline-flex items-center gap-1 font-stamp text-xs font-bold underline text-[var(--navy)] cursor-pointer"
          >
            <Icon name="close" size={15} />
            <span>Bỏ chọn ô</span>
          </button>
        </div>
      )}
    </div>
  );
}
