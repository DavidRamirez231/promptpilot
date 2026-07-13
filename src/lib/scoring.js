import { runCost } from './tokens';

/*
 * Ranks models for an analyzed prompt. Three ingredients:
 *   quality — the model's capability score for the detected category,
 *             stretched by task complexity (hard tasks punish weak models)
 *   price   — log-normalized cost of THIS prompt across the field
 *   speed   — fast/medium/slow class
 * Weights depend on the user's priority toggle.
 */

export const PRIORITIES = {
  quality: { label: 'Best quality', weights: { quality: 0.75, price: 0.1, speed: 0.15 } },
  balanced: { label: 'Balanced', weights: { quality: 0.5, price: 0.35, speed: 0.15 } },
  cheapest: { label: 'Cheapest', weights: { quality: 0.25, price: 0.6, speed: 0.15 } },
};

const SPEED_SCORE = { fast: 1, medium: 0.6, slow: 0.25 };

export function rankModels(models, profile, priority = 'balanced') {
  const { weights } = PRIORITIES[priority];
  const totalTokens = profile.inputTokens + profile.estOutputTokens;

  const usable = models.filter((m) => m.context_window >= Math.min(totalTokens * 1.2, 900_000));

  const costs = usable.map((m) => runCost(m, profile.inputTokens, profile.estOutputTokens));
  const logMin = Math.log(Math.min(...costs));
  const logMax = Math.log(Math.max(...costs));
  const span = Math.max(logMax - logMin, 1e-6);

  const scored = usable.map((m, i) => {
    const capability = m.capabilities[profile.category] ?? 5;

    // Complexity 1–5 shifts how much raw capability matters:
    // easy tasks flatten the field, hard tasks stretch it
    const stretch = 0.55 + profile.complexity * 0.14; // 0.69 … 1.25
    const quality = Math.min(1, Math.pow(capability / 10, stretch));

    const price = 1 - (Math.log(costs[i]) - logMin) / span; // cheapest → 1
    const speed = SPEED_SCORE[m.speed] ?? 0.5;

    const total = quality * weights.quality + price * weights.price + speed * weights.speed;

    return {
      model: m,
      cost: costs[i],
      quality,
      capability,
      price,
      speed,
      total,
      reasons: buildReasons(m, profile, capability, costs[i], costs),
    };
  });

  scored.sort((a, b) => b.total - a.total);
  return scored;
}

function buildReasons(model, profile, capability, cost, allCosts) {
  const reasons = [];
  const catLabel = profile.categoryLabel.toLowerCase();

  if (capability >= 9) reasons.push(`top-tier at ${catLabel}`);
  else if (capability >= 8) reasons.push(`very strong at ${catLabel}`);
  else if (capability >= 7) reasons.push(`solid at ${catLabel}`);
  else if (capability <= 5) reasons.push(`weaker fit for ${catLabel}`);

  const cheapest = Math.min(...allCosts);
  const ratio = cost / cheapest;
  if (ratio <= 1.01) reasons.push('cheapest option for this prompt');
  else if (ratio < 3) reasons.push('competitively priced');
  else if (ratio > 25) reasons.push(`~${Math.round(ratio)}× the cheapest option`);

  if (model.speed === 'fast') reasons.push('fast responses');
  if (model.speed === 'slow') reasons.push('slower, deliberate answers');

  if (profile.needsLongContext && model.context_window >= 400_000) {
    reasons.push(`handles your long input (${Math.round(model.context_window / 1000)}K context)`);
  }
  if (profile.complexity >= 4 && (model.strengths || []).some((s) => /reason/i.test(s))) {
    reasons.push('built for deep reasoning');
  }

  return reasons.slice(0, 4);
}

/** Blended per-MTok price used for the scoreboard scatter (3:1 in:out mix). */
export function blendedPrice(model) {
  return (3 * model.input_per_mtok + model.output_per_mtok) / 4;
}

/** Average capability across all categories — scoreboard Y axis. */
export function overallCapability(model) {
  const vals = Object.values(model.capabilities);
  return vals.reduce((a, b) => a + b, 0) / vals.length;
}
