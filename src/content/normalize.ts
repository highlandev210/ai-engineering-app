/** Fold case, width, non-breaking spaces, dashes and curly quotes, so searches match what people type. */
export const normalize = (s: string): string =>
  s.toLowerCase().normalize('NFKC').replace(/ /g, ' ').replace(/[‐-―]/g, '-').replace(/[‘’]/g, "'").replace(/[“”]/g, '"');
