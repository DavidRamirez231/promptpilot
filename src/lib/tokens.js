/*
 * Token + cost estimation. Real tokenizers differ per vendor; for routing
 * decisions a good approximation is enough. English averages ~4 chars or
 * ~0.75 words per token — we blend both and round up.
 */

export function estimateTokens(text) {
  if (!text) return 0;
  const chars = text.length;
  const words = (text.trim().match(/\S+/g) || []).length;
  // Code and dense text tokenize heavier per char; detect crude density
  const symbolRatio = (text.match(/[{}()[\];=<>+\-*/\\|&^%$#@~`]/g) || []).length / Math.max(chars, 1);
  const charsPerTok = symbolRatio > 0.04 ? 3.2 : 3.9;
  return Math.ceil(Math.max(chars / charsPerTok, words * 1.32));
}

/** Cost in USD for a single run of inTokens + outTokens on a model. */
export function runCost(model, inTokens, outTokens) {
  return (inTokens * model.input_per_mtok + outTokens * model.output_per_mtok) / 1_000_000;
}

export function formatUSD(v) {
  if (v === 0) return '$0';
  if (v < 0.0001) return `$${v.toExponential(1)}`;
  if (v < 0.01) return `$${v.toFixed(4)}`;
  if (v < 1) return `$${v.toFixed(3)}`;
  return `$${v.toFixed(2)}`;
}

export function formatTokens(n) {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${Math.round(n / 1_000)}K`;
  return String(n);
}
