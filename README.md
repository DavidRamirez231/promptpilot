# PromptPilot ✈️

**Paste a prompt → get the best-fit AI model for the task, with real API cost estimates.**

Live: https://davidramirez231.github.io/promptpilot/

## What it does

- **Analyze** — client-side prompt analysis (nothing leaves your browser): detects the task type
  (coding, research, studying, writing, math, summarization, extraction, brainstorming), estimates
  complexity and token counts, then ranks 17 current models with plain-English reasons and the
  estimated cost of *your exact prompt* on each one.
- **Priorities** — Best quality / Balanced / Cheapest toggle changes how capability, price, and
  speed are weighted.
- **Scoreboard** — capability-vs-price scatter (log scale) and a sortable spec table for every
  model, filterable by task category.
- **History** — every analysis saved to localStorage with 👍/👎 feedback, pick-accuracy stats,
  and estimated spend. Fully local, clearable.

## Models covered

OpenAI (GPT-5.6 Sol/Terra/Luna, GPT-5.4 nano) · Anthropic (Claude Fable 5, Opus 4.8, Sonnet 5,
Haiku 4.5) · Google (Gemini 3.5 Flash, 3.1 Flash-Lite, 2.5 Flash-Lite) · xAI (Grok 4.5, 4.3) ·
DeepSeek (V4 Pro, V4 Flash) · Mistral (Medium 3.5, Small 4)

Prices verified against official vendor pricing pages (see `src/data/models.json` → `meta.sources`).
Capability scores are editorial judgments informed by vendor positioning and launch benchmarks.
To update pricing, edit `src/data/models.json` — everything else derives from it.

## Stack

React 19 · Vite · Tailwind CSS 4 · no chart library (hand-rolled SVG) · no backend, no API keys.

## Develop

```bash
npm install
npm run dev
```

Deploys automatically to GitHub Pages on push to `main`.

---

Built by [David Ramirez](https://github.com/DavidRamirez231).
