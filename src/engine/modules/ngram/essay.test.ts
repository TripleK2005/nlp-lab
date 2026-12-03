import { describe, expect, it } from 'vitest';
import { runNgramSimulation } from './engine';
import { buildNgramEssaySolution } from './essay';
import { NGRAM_PRESETS } from './presets';

describe('N-gram Essay Solution Generator', () => {
  it('generates both clean exam writeup and exact sentence citations for Sam Bigram preset', () => {
    const sim = runNgramSimulation(NGRAM_PRESETS[0].input);
    const essay = buildNgramEssaySolution(sim);

    expect(essay).not.toBeNull();
    if (!essay) return;

    // Clean essay checks
    expect(essay.clean.preparedCorpusLines).toHaveLength(3);
    expect(essay.clean.preparedQueryText).toBe('<s> I am Sam </s>');
    expect(essay.clean.stepFormulasLatex).toHaveLength(4);
    expect(essay.clean.plainTextEssay).toContain('P(I | <s>) = 2/3');
    expect(essay.clean.plainTextEssay).toContain('P(am | I) = 2/3');
    expect(essay.clean.plainTextEssay).toContain('P(Sam | am) = 1/2');
    expect(essay.clean.plainTextEssay).toContain('P(</s> | Sam) = 1/2');

    // Guided step 2: P(am | I) -> C(I, am) = 2 (Sentence 1 & 2), C(I) = 3 (Sentence 1, 2, 3)
    const step2 = essay.guided.guidedSteps[1];
    expect(step2.numeratorCount).toBe(2);
    expect(step2.numeratorCitations.map((c) => c.sentenceNumber)).toEqual([1, 2]);
    expect(step2.denominatorCount).toBe(3);
    expect(step2.denominatorCitations.map((c) => c.sentenceNumber)).toEqual([1, 2, 3]);
    expect(step2.isZero).toBe(false);
  });

  it('tracks trigram <s> <s> boundary citations accurately', () => {
    const sim = runNgramSimulation(NGRAM_PRESETS[2].input);
    const essay = buildNgramEssaySolution(sim);

    expect(essay).not.toBeNull();
    if (!essay) return;

    // Step 1: P(I | <s>, <s>) = 4/5 -> numerator in sentences 1,2,3,4; denominator in all 5
    const step1 = essay.guided.guidedSteps[0];
    expect(step1.numeratorCount).toBe(4);
    expect(step1.numeratorCitations.map((c) => c.sentenceNumber)).toEqual([1, 2, 3, 4]);
    expect(step1.denominatorCount).toBe(5);
    expect(step1.denominatorCitations).toHaveLength(5);
  });

  it('flags zero-probability steps in guided walkthrough and conclusion', () => {
    const sim = runNgramSimulation({
      ...NGRAM_PRESETS[1].input,
      querySentence: 'trời đẹp nay hôm',
      n: 2,
    });
    const essay = buildNgramEssaySolution(sim);

    expect(essay).not.toBeNull();
    if (!essay) return;

    expect(essay.clean.conclusionText).toContain('P(W) = 0');
    expect(essay.guided.guidedSteps.some((s) => s.isZero)).toBe(true);
  });

  it('returns null cleanly when simulation has validation errors', () => {
    const sim = runNgramSimulation({
      ...NGRAM_PRESETS[0].input,
      corpusText: '',
    });
    expect(buildNgramEssaySolution(sim)).toBeNull();
  });
});
