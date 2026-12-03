import { describe, expect, it } from 'vitest';
import { cellKey, runCykParser } from './engine';
import { CYK_PRESETS } from './presets';

describe('CYK Bottom-Up Parser Engine (Phase 4)', () => {
  it('parses "She eats a fish with a fork" matching the Slide Bài 5 upper-triangular table', () => {
    const result = runCykParser(CYK_PRESETS[0].input);
    expect(result.validationError).toBeNull();
    expect(result.displayTokens).toEqual(['She', 'eats', 'a', 'fish', 'with', 'a', 'fork']);
    expect(result.accepted).toBe(true);
    // Diagonal (0,1) = NP, (1,2) = VP, V
    expect(result.table[cellKey(1, 1)].symbols).toEqual(['NP']);
    expect(result.table[cellKey(2, 2)].symbols).toContain('V');
    expect(result.table[cellKey(2, 2)].symbols).toContain('VP');
    // Length 2: (0,2) = S, (2,4) = NP, (5,7) = NP
    expect(result.table[cellKey(1, 2)].symbols).toEqual(['S']);
    expect(result.table[cellKey(3, 4)].symbols).toEqual(['NP']);
    expect(result.table[cellKey(6, 7)].symbols).toEqual(['NP']);
    // Top-right corner (0,7) = T[1,7] contains S
    expect(result.table[cellKey(1, 7)].symbols).toContain('S');
    expect(result.parseTree?.label).toBe('S');
  });

  it('accepts "aaabbb" matching Slide Bài 5 (pages 33-40) cell by cell', () => {
    const result = runCykParser(CYK_PRESETS[1].input);
    expect(result.validationError).toBeNull();
    expect(result.tokens).toEqual(['a', 'a', 'a', 'b', 'b', 'b']);
    expect(result.accepted).toBe(true);
    expect(result.table[cellKey(3, 4)].symbols).toEqual(['S', 'T']);
    expect(result.table[cellKey(2, 4)].symbols).toEqual(['X']);
    expect(result.table[cellKey(2, 5)].symbols).toEqual(['S', 'T']);
    expect(result.table[cellKey(1, 5)].symbols).toEqual(['X']);
    expect(result.table[cellKey(1, 6)].symbols).toEqual(['S', 'T']);
    expect(result.parseTree).not.toBeNull();
    expect(result.parseTree?.label).toBe('S');
  });

  it('rejects "aaabb" with T[1, 5] = {X} matching Slide Bài 5 (page 32)', () => {
    const result = runCykParser(CYK_PRESETS[2].input);
    expect(result.validationError).toBeNull();
    expect(result.accepted).toBe(false);
    expect(result.topCellSymbols).toEqual(['X']);
    expect(result.parseTree).toBeNull();
  });

  it('parses Vietnamese sentence "Bò vàng gặm cỏ non" and constructs parse tree', () => {
    const result = runCykParser(CYK_PRESETS[3].input);
    expect(result.validationError).toBeNull();
    expect(result.accepted).toBe(true);
    expect(result.table[cellKey(1, 2)].symbols).toEqual(['NP']);
    expect(result.table[cellKey(4, 5)].symbols).toEqual(['NP']);
    expect(result.table[cellKey(3, 5)].symbols).toEqual(['VP']);
    expect(result.table[cellKey(1, 5)].symbols).toEqual(['S']);
    expect(result.parseTree?.children.map((c) => c.label)).toEqual(['NP', 'VP']);
  });

  it('reports clear CNF validation error for non-CNF production rules', () => {
    const result = runCykParser({
      grammarText: 'S -> A B C\nA -> a\nB -> b\nC -> c',
      sentence: 'a b c',
      startSymbol: 'S',
      caseSensitiveTerminals: true,
    });
    expect(result.validationError).not.toBeNull();
  });
});
