import { describe, expect, it } from 'vitest';
import { runFormalGrammar } from './engine';
import { FORMAL_GRAMMAR_PRESETS } from './presets';

describe('Formal Grammar & Chomsky Engine (Phase 5)', () => {
  it('solves Exam Câu 1a: infers exact exponents n>=1, m>=2, k>=3 and finds derivation', () => {
    const result = runFormalGrammar(FORMAL_GRAMMAR_PRESETS[0].input);
    expect(result.validationError).toBeNull();
    expect(result.terminals).toEqual(['a', 'b', 'c']);
    expect(result.nonTerminals).toEqual(['I', 'B', 'D']);
    expect(result.chomsky.group).toBe(2); // VPPNC due to bbD and ccc
    expect(result.inferredLanguage.isExactClosedForm).toBe(true);
    expect(result.inferredLanguage.formulaLatex).toContain('n \\ge 1');
    expect(result.inferredLanguage.formulaLatex).toContain('m \\ge 2');
    expect(result.inferredLanguage.formulaLatex).toContain('k \\ge 3');

    // Shortest word in L(G) must be a^1 b^2 c^3 = abbccc
    expect(result.generatedSamples[0].word).toBe('abbccc');

    // Derivation for targetString "aabbbcccc"
    expect(result.targetDerivation.found).toBe(true);
    expect(result.targetDerivation.steps[0].detail.currentString).toBe('I');
    expect(result.targetDerivation.steps.at(-1)?.detail.currentString).toBe('aabbbcccc');
  });

  it('verifies Exam Câu 1b reference grammar passes all positive and negative tests', () => {
    const result = runFormalGrammar(FORMAL_GRAMMAR_PRESETS[1].input);
    expect(result.validationError).toBeNull();
    expect(result.challengeVerification).not.toBeNull();
    expect(result.challengeVerification?.allPassed).toBe(true);
    expect(result.challengeVerification?.passedCount).toBe(
      result.challengeVerification?.totalCount
    );
  });

  it('detects flawed grammar in build mode (e.g. allowing n=0 with A -> ^)', () => {
    const flawed = runFormalGrammar({
      mode: 'build',
      rulesText: 'I -> AC\nA -> aAb | ^\nC -> cC | c',
      startSymbol: 'I',
      targetString: 'abc',
      buildChallengeId: 'an-bn-cm',
    });
    expect(flawed.challengeVerification?.allPassed).toBe(false);
    // "c" or "bc" shouldn't pass; specifically "c" is not in negativeTests, wait: "ab" is negative, "ac" is negative
    // With A -> ^, I -> AC -> c is accepted, and if C -> cC | c, "c" is accepted (not in neg list), let's check "aaabbb" or custom:
    const flawed2 = runFormalGrammar({
      mode: 'build',
      rulesText: 'I -> AC\nA -> aA | bA | a\nC -> cC | c',
      startSymbol: 'I',
      targetString: 'abc',
      buildChallengeId: 'an-bn-cm',
    });
    expect(flawed2.challengeVerification?.allPassed).toBe(false);
  });

  it('classifies Type 3 Regular Grammar accurately', () => {
    const reg = runFormalGrammar({
      mode: 'analyze',
      rulesText: 'I -> aI | aB\nB -> bB | b',
      startSymbol: 'I',
      targetString: 'aabbb',
      buildChallengeId: 'an-bm',
    });
    expect(reg.validationError).toBeNull();
    expect(reg.chomsky.group).toBe(3);
    expect(reg.inferredLanguage.isExactClosedForm).toBe(true);
    expect(reg.targetDerivation.found).toBe(true);
  });

  it('infers Slide Example 5 ({a^n b^n | n >= 1}) and finds derivation for aaabbb', () => {
    const res = runFormalGrammar(FORMAL_GRAMMAR_PRESETS[2].input);
    expect(res.validationError).toBeNull();
    expect(res.chomsky.group).toBe(2);
    expect(res.inferredLanguage.isExactClosedForm).toBe(true);
    expect(res.targetDerivation.found).toBe(true);
    expect(res.targetDerivation.chainText).toBe('D = { I, aIb, aaIbb, aaabbb }');
  });
});
