/*
 * localStorage-backed history + feedback. Everything stays on-device —
 * prompts are truncated to a preview so the store stays small.
 */

const KEY = 'promptpilot_history_v1';
const MAX_ENTRIES = 200;

export function loadHistory() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) ?? [];
  } catch {
    return [];
  }
}

function save(entries) {
  localStorage.setItem(KEY, JSON.stringify(entries.slice(0, MAX_ENTRIES)));
}

export function addEntry({ prompt, profile, priority, topPick, topCost }) {
  const entries = loadHistory();
  const entry = {
    id: `${Date.now()}-${entries.length}`,
    ts: Date.now(),
    promptPreview: prompt.length > 180 ? `${prompt.slice(0, 180)}…` : prompt,
    category: profile.category,
    categoryLabel: profile.categoryLabel,
    complexity: profile.complexity,
    inputTokens: profile.inputTokens,
    estOutputTokens: profile.estOutputTokens,
    priority,
    topPick,
    topCost,
    feedback: null,
  };
  entries.unshift(entry);
  save(entries);
  return entry;
}

export function setFeedback(id, feedback) {
  const entries = loadHistory();
  const e = entries.find((x) => x.id === id);
  if (e) e.feedback = e.feedback === feedback ? null : feedback;
  save(entries);
  return entries;
}

export function clearHistory() {
  localStorage.removeItem(KEY);
}

export function historyStats(entries) {
  const rated = entries.filter((e) => e.feedback);
  const ups = rated.filter((e) => e.feedback === 'up').length;
  const totalCost = entries.reduce((sum, e) => sum + (e.topCost ?? 0), 0);
  const byModel = {};
  for (const e of entries) {
    if (!e.topPick) continue;
    byModel[e.topPick] = (byModel[e.topPick] ?? 0) + 1;
  }
  return {
    count: entries.length,
    rated: rated.length,
    accuracy: rated.length ? Math.round((ups / rated.length) * 100) : null,
    totalCost,
    byModel: Object.entries(byModel).sort((a, b) => b[1] - a[1]),
  };
}
