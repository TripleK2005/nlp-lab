import { describe, expect, it } from 'vitest';
import { runHmmBigram } from './engine';
import { HMM_BIGRAM_PRESETS } from './presets';

describe('HMM Bigram POS Tagging Engine (Phase 3)', () => {
  it('solves POS-02 exam ("Lan cân đường") with exact transition and emission probabilities', () => {
    const result = runHmmBigram(HMM_BIGRAM_PRESETS[0].input);
    expect(result.validationError).toBeNull();
    expect(result.parsedCorpus).toHaveLength(5);

    // Transitions from POS-02 corpus
    expect(result.transitionMatrix.probabilities['<s>']['Np']).toBeCloseTo(3 / 5, 6);
    expect(result.transitionMatrix.probabilities['Np']['V']).toBeCloseTo(3 / 3, 6);
    expect(result.transitionMatrix.probabilities['V']['N']).toBeCloseTo(4 / 4, 6);
    expect(result.transitionMatrix.probabilities['N']['</s>']).toBeCloseTo(4 / 7, 6);
    expect(result.transitionMatrix.probabilities['Np']['N']).toBe(0);

    // Emissions from POS-02 corpus
    expect(result.emissionMatrix.probabilities['Np']['Lan']).toBeCloseTo(3 / 3, 6);
    expect(result.emissionMatrix.probabilities['V']['cân']).toBeCloseTo(2 / 4, 6);
    expect(result.emissionMatrix.probabilities['N']['đường']).toBeCloseTo(3 / 7, 6);
    expect(result.emissionMatrix.probabilities['N']['cân']).toBe(0);

    // T1 = (Np, V, N): (3/5)*(3/3) * (3/3)*(2/4) * (4/4)*(3/7) * (4/7) = 18/245
    expect(result.candidates).toHaveLength(2);
    expect(result.candidates[0].jointProbability).toBeCloseTo(18 / 245, 6);
    expect(result.candidates[1].jointProbability).toBe(0);
    expect(result.winnerCandidateId).toBe('T1');
    expect(result.viterbiBest?.tags).toEqual(['Np', 'V', 'N']);
  });

  it('computes POS-02 without closing </s> transition when disabled', () => {
    const result = runHmmBigram({
      ...HMM_BIGRAM_PRESETS[0].input,
      includeEndTransition: false,
    });
    // Without P(</s> | N): (3/5) * (1) * (1) * (1/2) * (1) * (3/7) = 9/70
    expect(result.candidates[0].jointProbability).toBeCloseTo(9 / 70, 6);
  });

  it('disambiguates "to race" as VB over NN in Slide Bài 4 example', () => {
    const result = runHmmBigram(HMM_BIGRAM_PRESETS[1].input);
    expect(result.validationError).toBeNull();
    expect(result.winnerCandidateId).toBe('T1');
    expect(result.candidates[0].jointProbability).toBeGreaterThan(
      result.candidates[1].jointProbability
    );
  });
});
