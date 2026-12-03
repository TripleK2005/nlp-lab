import { describe, expect, it } from 'vitest';
import { runNgramSimulation } from './engine';
import { NGRAM_PRESETS } from './presets';

describe('N-gram Engine (Unigram, Bigram, Trigram)', () => {
  it('matches Slide Bài 2 (page 7) Sam Bigram probabilities exactly', () => {
    const samPreset = NGRAM_PRESETS[0].input;
    const result = runNgramSimulation(samPreset);

    expect(result.validationError).toBeNull();
    expect(result.corpusStats.sentenceCount).toBe(3);
    expect(result.corpusStats.rawTokenCount).toBe(14);

    const { probabilities, counts } = result.tables.bigramMatrix;

    // Exact values from Bai 2.pdf page 7
    expect(counts['<s>']['I']).toBe(2);
    expect(probabilities['<s>']['I']).toBeCloseTo(2 / 3, 6);
    expect(probabilities['<s>']['Sam']).toBeCloseTo(1 / 3, 6);
    expect(probabilities['I']['am']).toBeCloseTo(2 / 3, 6);
    expect(probabilities['Sam']['</s>']).toBeCloseTo(1 / 2, 6);
    expect(probabilities['am']['Sam']).toBeCloseTo(1 / 2, 6);
    expect(probabilities['I']['do']).toBeCloseTo(1 / 3, 6);

    // P(<s> I am Sam </s>) = (2/3) * (2/3) * (1/2) * (1/2) = 1/9
    expect(result.steps).toHaveLength(4);
    expect(result.summary.sentenceProbability).toBeCloseTo(1 / 9, 6);
    expect(result.summary.log10Probability).toBeCloseTo(Math.log10(1 / 9), 6);
    expect(result.summary.hasZeroProbability).toBe(false);
  });

  it('computes Unigram probabilities whose distribution sums to 1', () => {
    const result = runNgramSimulation({
      ...NGRAM_PRESETS[0].input,
      n: 1,
      querySentence: 'I am Sam',
    });

    expect(result.validationError).toBeNull();
    // Sam corpus has 14 raw tokens: I (3), am (2), Sam (2)
    const sumProb = result.tables.unigramRows.reduce((acc, row) => acc + row.probability, 0);
    expect(sumProb).toBeCloseTo(1, 10);

    // P(I am Sam) = (3/14) * (2/14) * (2/14)
    expect(result.steps).toHaveLength(3);
    expect(result.summary.sentenceProbability).toBeCloseTo((3 / 14) * (2 / 14) * (2 / 14), 10);
  });

  it('computes Trigram probabilities with <s> <s> boundaries accurately', () => {
    const result = runNgramSimulation(NGRAM_PRESETS[2].input);

    expect(result.validationError).toBeNull();
    expect(result.queryTokens.slice(0, 2)).toEqual(['<s>', '<s>']);
    expect(result.queryTokens.at(-1)).toBe('</s>');

    // Step 1: P(I | <s>, <s>) = 4/5
    expect(result.steps[0].detail.numerator).toBe(4);
    expect(result.steps[0].detail.denominator).toBe(5);
    expect(result.steps[0].detail.probability).toBeCloseTo(4 / 5, 6);

    // Step 2: P(want | <s>, I) = 4/4 = 1
    expect(result.steps[1].detail.probability).toBeCloseTo(1, 6);

    // Step 5: P(Chinese | to, eat) = 2/5
    expect(result.steps[4].detail.numerator).toBe(2);
    expect(result.steps[4].detail.denominator).toBe(5);
    expect(result.steps[4].detail.probability).toBeCloseTo(2 / 5, 6);

    // Step 6: P(food | eat, Chinese) = 2/2 = 1
    expect(result.steps[5].detail.probability).toBeCloseTo(1, 6);

    // Step 7: P(</s> | Chinese, food) = 2/2 = 1
    expect(result.steps[6].detail.probability).toBeCloseTo(1, 6);

    expect(result.summary.sentenceProbability).toBeCloseTo((4 / 5) * (2 / 5), 6);
  });

  it('handles zero probability cleanly when an n-gram or context is unseen', () => {
    const result = runNgramSimulation({
      ...NGRAM_PRESETS[1].input,
      querySentence: 'trời đẹp nay hôm',
      n: 2,
    });

    expect(result.validationError).toBeNull();
    expect(result.summary.hasZeroProbability).toBe(true);
    expect(result.summary.sentenceProbability).toBe(0);
    expect(result.summary.log10Probability).toBeNull();
    expect(result.summary.zeroStepCount).toBeGreaterThan(0);
  });

  it('does not duplicate <s> or </s> when user types them manually in corpus/query', () => {
    const result = runNgramSimulation({
      corpusText: '<s> I am Sam </s>\n<s> Sam I am </s>',
      querySentence: '<s> I am Sam </s>',
      n: 2,
      lowercase: false,
      stripPunctuation: true,
      addBoundaryTokens: true,
    });

    expect(result.queryTokens).toEqual(['<s>', 'I', 'am', 'Sam', '</s>']);
    expect(result.steps).toHaveLength(4);
  });

  it('returns clear validation error when corpus or query is empty', () => {
    const emptyCorpus = runNgramSimulation({
      ...NGRAM_PRESETS[0].input,
      corpusText: '   ',
    });
    expect(emptyCorpus.validationError).not.toBeNull();

    const emptyQuery = runNgramSimulation({
      ...NGRAM_PRESETS[0].input,
      querySentence: '',
    });
    expect(emptyQuery.validationError).not.toBeNull();
  });
});
