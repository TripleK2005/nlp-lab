export const START_TOKEN = '<s>';
export const END_TOKEN = '</s>';

export interface TokenizerOptions {
  lowercase: boolean;
  stripPunctuation: boolean;
}

/**
 * Tokenizes a single line of text into clean word tokens.
 * Strips explicit <s> and </s> tags if user typed them manually so boundary
 * insertion remains deterministic and never duplicates tags.
 */
export function tokenizeLine(line: string, options: TokenizerOptions): string[] {
  let text = line.trim();
  if (!text) return [];

  // Remove user-typed boundary markers so boundary toggle controls them cleanly
  text = text.replace(/<\/?s>/gi, ' ');

  if (options.lowercase) {
    text = text.toLowerCase();
  }

  if (options.stripPunctuation) {
    // Keep Unicode letters (including Vietnamese diacritics), numbers, apostrophes, hyphens, underscores
    text = text.replace(/[^\p{L}\p{N}'’_-]+/gu, ' ');
  }

  return text
    .trim()
    .split(/\s+/)
    .filter((token) => token.length > 0);
}

/**
 * Parses a multi-line corpus string into an array of tokenized sentences.
 */
export function parseCorpus(rawCorpus: string, options: TokenizerOptions): string[][] {
  return rawCorpus
    .split(/\r?\n/)
    .map((line) => tokenizeLine(line, options))
    .filter((tokens) => tokens.length > 0);
}

/**
 * Wraps a tokenized sentence with start/end boundary tokens according to n-gram order.
 * - Unigram (n=1): no boundary tokens added (probabilities over actual words).
 * - Bigram (n=2):  <s> w1 w2 ... wm </s>
 * - Trigram (n=3): <s> <s> w1 w2 ... wm </s>
 */
export function applyBoundaryTokens(
  tokens: string[],
  n: 1 | 2 | 3,
  addBoundaryTokens: boolean
): string[] {
  if (!addBoundaryTokens || n === 1) {
    return [...tokens];
  }
  const startPads = Array.from({ length: n - 1 }, () => START_TOKEN);
  return [...startPads, ...tokens, END_TOKEN];
}

/**
 * Escapes arbitrary tokens for safe rendering inside KaTeX \text{...}.
 */
export function escapeLatexToken(token: string): string {
  if (token === START_TOKEN) return '\\langle\\text{s}\\rangle';
  if (token === END_TOKEN) return '\\langle\\text{/s}\\rangle';

  const escaped = token
    .replace(/\\/g, '\\textbackslash ')
    .replace(/([#$%&_{}])/g, '\\$1')
    .replace(/\^/g, '\\textasciicircum ')
    .replace(/~/g, '\\textasciitilde ');

  return `\\text{${escaped}}`;
}
