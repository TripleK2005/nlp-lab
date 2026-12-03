import { describe, expect, it } from 'vitest';
import { runLongestMatching } from './engine';
import { LONGEST_MATCHING_PRESETS } from './presets';

describe('Longest Matching & Word Graph Engine (Phase 2)', () => {
  it('matches the 3 reference notebook pages for "sinh viên học xử lý dữ liệu" exactly', () => {
    const result = runLongestMatching(LONGEST_MATCHING_PRESETS[0].input);
    expect(result.validationError).toBeNull();
    expect(result.syllables).toHaveLength(7);

    // Step 1: s=0, e=7..3 -> 'sinh viên học' (5 trials)
    // Step 2: s=3, e=7..5 -> 'xử lý' (3 trials)
    // Step 3: s=5, e=7 -> 'dữ liệu' (1 trial)
    expect(result.steps).toHaveLength(3);
    expect(result.steps[0].detail.s).toBe(0);
    expect(result.steps[0].detail.e).toBe(3);
    expect(result.steps[0].detail.trials).toHaveLength(5);
    expect(result.steps[1].detail.s).toBe(3);
    expect(result.steps[1].detail.e).toBe(5);
    expect(result.steps[1].detail.trials).toHaveLength(3);
    expect(result.steps[2].detail.s).toBe(5);
    expect(result.steps[2].detail.e).toBe(7);
    expect(result.steps[2].detail.trials).toHaveLength(1);

    expect(result.bracketSentence).toBe('[sinh viên học], [xử lý], [dữ liệu]');

    // Graph E has exact 11 directed edges from longestmatching2.jpg
    expect(result.graph.vertexCount).toBe(8);
    expect(result.graph.edges).toHaveLength(11);
    expect(result.graph.lmVertices).toEqual([0, 3, 5, 7]);

    // Total paths from v0 -> v7: 3 * 2 * 2 = 12
    expect(result.graph.totalPathCount).toBe(12);
    expect(result.graph.enumeratedPaths).toHaveLength(12);
    expect(result.graph.minWordCount).toBe(3);
    expect(result.graph.enumeratedPaths.some((p) => p.isLmPath && p.isShortestPath)).toBe(true);
  });

  it('segments "Thời khóa biểu đang được cập nhật" accurately', () => {
    const result = runLongestMatching(LONGEST_MATCHING_PRESETS[1].input);
    expect(result.validationError).toBeNull();
    expect(result.segmentedWords).toEqual(['thời_khóa_biểu', 'đang', 'được', 'cập_nhật']);
    expect(result.bracketSentence).toBe('[thời khóa biểu], [đang], [được], [cập nhật]');
  });

  it('demonstrates LTR vs RTL ambiguity on "Học sinh học sinh học"', () => {
    const ltr = runLongestMatching({
      ...LONGEST_MATCHING_PRESETS[2].input,
      direction: 'ltr',
    });
    expect(ltr.segmentedWords).toEqual(['học_sinh', 'học_sinh', 'học']);

    const rtl = runLongestMatching({
      ...LONGEST_MATCHING_PRESETS[2].input,
      direction: 'rtl',
    });
    expect(rtl.segmentedWords).toEqual(['học', 'sinh_học', 'sinh_học']);
  });
});
