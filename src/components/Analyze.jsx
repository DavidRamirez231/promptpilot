import { useMemo, useState } from 'react';
import { analyzePrompt } from '../lib/analyzer';
import { rankModels, PRIORITIES } from '../lib/scoring';
import { formatUSD, formatTokens } from '../lib/tokens';
import { addEntry, setFeedback } from '../lib/store';

const SAMPLES = [
  { label: 'Debug code', text: 'My React useEffect keeps firing in an infinite loop when I fetch data. Here is the component:\n```jsx\nuseEffect(() => { fetch(url).then(r => r.json()).then(setData); }, [data]);\n```\nFix it and explain why.' },
  { label: 'Research', text: 'Research the current state of the EV charging market in California: major players, growth trends, and what opportunities exist for small businesses. Cite sources.' },
  { label: 'Study help', text: 'Explain how neural network backpropagation works in simple terms, step by step, like I am a beginner studying for an exam.' },
  { label: 'Write email', text: 'Write a short, friendly follow-up email to a client who has not responded to my proposal in two weeks. Professional but warm tone.' },
];

function VendorDot({ data, vendor }) {
  return <span className="inline-block w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: data.vendors[vendor]?.color ?? '#8b8fa3' }} />;
}

function ComplexityDots({ level }) {
  return (
    <span className="inline-flex gap-1 items-center" title={`Complexity ${level}/5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <span key={i} className={`w-1.5 h-1.5 rounded-full ${i <= level ? 'bg-accent' : 'bg-dark-border'}`} />
      ))}
    </span>
  );
}

export default function Analyze({ data }) {
  const [prompt, setPrompt] = useState('');
  const [priority, setPriority] = useState('balanced');
  const [result, setResult] = useState(null); // { profile, ranked, entryId }
  const [feedback, setFb] = useState(null);

  const canAnalyze = prompt.trim().length >= 12;

  const analyze = () => {
    if (!canAnalyze) return;
    const profile = analyzePrompt(prompt);
    const ranked = rankModels(data.models, profile, priority);
    const entry = addEntry({
      prompt,
      profile,
      priority,
      topPick: ranked[0]?.model.name,
      topCost: ranked[0]?.cost ?? 0,
    });
    setResult({ profile, ranked, entryId: entry.id });
    setFb(null);
  };

  const giveFeedback = (val) => {
    if (!result) return;
    setFeedback(result.entryId, val);
    setFb((f) => (f === val ? null : val));
  };

  const top = result?.ranked[0];
  const runners = useMemo(() => result?.ranked.slice(1, 4) ?? [], [result]);

  return (
    <div className="pt-10">
      <div className="text-center mb-8">
        <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight">
          Which model should run <span className="text-accent">your prompt?</span>
        </h1>
        <p className="text-muted text-sm mt-2">
          Paste a prompt. Get the best-fit AI model and what it actually costs — nothing leaves your browser.
        </p>
      </div>

      <div className="rounded-2xl border border-dark-border bg-dark-card/80 p-4">
        <textarea
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="Paste or type your prompt here…"
          rows={6}
          className="w-full bg-transparent outline-none resize-y text-sm leading-relaxed placeholder:text-muted/60"
        />
        <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-dark-border/60">
          <div className="flex gap-1.5">
            {SAMPLES.map((s) => (
              <button
                key={s.label}
                onClick={() => setPrompt(s.text)}
                className="text-[11px] px-2.5 py-1 rounded-full border border-dark-border text-muted hover:text-white hover:border-accent/40 transition-colors"
              >
                {s.label}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-1 ml-auto">
            {Object.entries(PRIORITIES).map(([id, p]) => (
              <button
                key={id}
                onClick={() => setPriority(id)}
                className={`text-[11px] px-2.5 py-1 rounded-full font-semibold transition-colors ${
                  priority === id ? 'bg-accent/15 text-accent border border-accent/40' : 'text-muted border border-dark-border hover:text-white'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
          <button
            onClick={analyze}
            disabled={!canAnalyze}
            className="px-5 py-2 rounded-full bg-accent text-[#0b0620] text-sm font-bold tracking-wide disabled:opacity-30 hover:brightness-110 transition-all"
          >
            Analyze →
          </button>
        </div>
      </div>

      {result && (
        <div className="fade-in mt-8 space-y-6">
          {/* Task profile */}
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm rounded-xl border border-dark-border bg-dark-card/60 px-4 py-3">
            <span className="font-semibold">
              {result.profile.categoryIcon} {result.profile.categoryLabel}
            </span>
            <span className="flex items-center gap-2 text-muted text-xs">
              complexity <ComplexityDots level={result.profile.complexity} />
            </span>
            <span className="text-muted text-xs">
              ~{formatTokens(result.profile.inputTokens)} tokens in · ~{formatTokens(result.profile.estOutputTokens)} out (est.)
            </span>
            <span className="flex flex-wrap gap-1.5 ml-auto">
              {result.profile.signals.map((s) => (
                <span key={s} className="text-[10px] px-2 py-0.5 rounded-full bg-dark-border/50 text-muted">
                  {s}
                </span>
              ))}
            </span>
          </div>

          {/* Top pick */}
          {top && (
            <div className="rounded-2xl border border-accent/40 bg-dark-card/80 p-5 relative overflow-hidden">
              <div className="absolute top-0 left-0 text-[10px] font-bold tracking-[0.2em] bg-accent/15 text-accent px-3 py-1 rounded-br-xl">
                BEST MATCH
              </div>
              <div className="flex flex-wrap gap-6 items-start pt-4">
                <div className="min-w-[220px]">
                  <div className="flex items-center gap-2">
                    <VendorDot data={data} vendor={top.model.vendor} />
                    <h2 className="text-2xl font-extrabold">{top.model.name}</h2>
                  </div>
                  <p className="text-muted text-xs mt-0.5">
                    {top.model.vendor} · {top.model.tier} · {Math.round(top.model.context_window / 1000)}K context
                  </p>
                  <ul className="mt-3 space-y-1">
                    {top.reasons.map((r) => (
                      <li key={r} className="text-sm text-white/90 flex gap-2">
                        <span className="text-accent">✓</span> {r}
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="ml-auto text-right">
                  <p className="text-[10px] tracking-[0.15em] text-muted font-semibold">THIS PROMPT</p>
                  <p className="text-3xl font-extrabold text-accent">{formatUSD(top.cost)}</p>
                  <p className="text-[11px] text-muted mt-1">
                    {formatUSD(top.cost * 100)} per 100 runs · ${top.model.input_per_mtok}/M in · ${top.model.output_per_mtok}/M out
                  </p>
                  <div className="flex gap-2 justify-end mt-3">
                    <span className="text-[11px] text-muted self-center">Right pick?</span>
                    <button
                      onClick={() => giveFeedback('up')}
                      className={`px-2.5 py-1 rounded-full border text-sm transition-colors ${feedback === 'up' ? 'border-accent-green bg-accent-green/15' : 'border-dark-border hover:border-accent-green/50'}`}
                      aria-label="Good recommendation"
                    >
                      👍
                    </button>
                    <button
                      onClick={() => giveFeedback('down')}
                      className={`px-2.5 py-1 rounded-full border text-sm transition-colors ${feedback === 'down' ? 'border-accent-pink bg-accent-pink/15' : 'border-dark-border hover:border-accent-pink/50'}`}
                      aria-label="Bad recommendation"
                    >
                      👎
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Runners-up */}
          <div className="grid md:grid-cols-3 gap-3">
            {runners.map((r, i) => (
              <div key={r.model.id} className="rounded-xl border border-dark-border bg-dark-card/60 p-4">
                <p className="text-[10px] tracking-[0.15em] text-muted font-semibold">#{i + 2}</p>
                <div className="flex items-center gap-2 mt-1">
                  <VendorDot data={data} vendor={r.model.vendor} />
                  <p className="font-bold text-sm">{r.model.name}</p>
                </div>
                <p className="text-xs text-muted mt-2 leading-relaxed">{r.reasons.slice(0, 2).join(' · ')}</p>
                <p className="text-sm font-bold mt-2">{formatUSD(r.cost)}</p>
              </div>
            ))}
          </div>

          {/* Full cost table */}
          <div className="rounded-2xl border border-dark-border bg-dark-card/60 overflow-x-auto">
            <table className="w-full text-sm min-w-[640px]">
              <thead>
                <tr className="text-[10px] tracking-[0.12em] text-muted text-left">
                  <th className="px-4 py-3 font-semibold">MODEL</th>
                  <th className="px-3 py-3 font-semibold">FIT FOR TASK</th>
                  <th className="px-3 py-3 font-semibold text-right">THIS PROMPT</th>
                  <th className="px-3 py-3 font-semibold text-right">PER 100 RUNS</th>
                  <th className="px-3 py-3 font-semibold text-right">IN $/M</th>
                  <th className="px-4 py-3 font-semibold text-right">OUT $/M</th>
                </tr>
              </thead>
              <tbody>
                {[...result.ranked]
                  .sort((a, b) => a.cost - b.cost)
                  .map((r) => (
                    <tr key={r.model.id} className="border-t border-dark-border/50 hover:bg-dark-border/20">
                      <td className="px-4 py-2.5">
                        <span className="flex items-center gap-2">
                          <VendorDot data={data} vendor={r.model.vendor} />
                          <span className={r.model.id === top?.model.id ? 'font-bold text-accent' : 'font-medium'}>{r.model.name}</span>
                        </span>
                      </td>
                      <td className="px-3 py-2.5">
                        <span className="inline-block h-1.5 rounded-full bg-dark-border w-24 align-middle relative overflow-hidden">
                          <span
                            className="absolute inset-y-0 left-0 rounded-full"
                            style={{ width: `${r.capability * 10}%`, backgroundColor: data.vendors[r.model.vendor]?.color }}
                          />
                        </span>
                        <span className="text-[11px] text-muted ml-2 align-middle">{r.capability}/10</span>
                      </td>
                      <td className="px-3 py-2.5 text-right font-semibold">{formatUSD(r.cost)}</td>
                      <td className="px-3 py-2.5 text-right text-muted">{formatUSD(r.cost * 100)}</td>
                      <td className="px-3 py-2.5 text-right text-muted">${r.model.input_per_mtok}</td>
                      <td className="px-4 py-2.5 text-right text-muted">${r.model.output_per_mtok}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
