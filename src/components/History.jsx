import { useMemo, useState } from 'react';
import { loadHistory, setFeedback, clearHistory, historyStats } from '../lib/store';
import { formatUSD } from '../lib/tokens';
import { CATEGORIES } from '../lib/analyzer';

function StatTile({ label, value, sub }) {
  return (
    <div className="rounded-xl border border-dark-border bg-dark-card/60 px-4 py-3.5">
      <p className="text-[10px] tracking-[0.15em] text-muted font-semibold">{label}</p>
      <p className="text-2xl font-extrabold mt-1">{value}</p>
      {sub && <p className="text-[11px] text-muted mt-0.5">{sub}</p>}
    </div>
  );
}

export default function History({ data }) {
  const [entries, setEntries] = useState(loadHistory);
  const stats = useMemo(() => historyStats(entries), [entries]);

  const vendorColorOf = (modelName) => {
    const m = data.models.find((x) => x.name === modelName);
    return m ? data.vendors[m.vendor].color : '#8b8fa3';
  };

  const maxCount = Math.max(1, ...stats.byModel.map(([, c]) => c));

  return (
    <div className="pt-10">
      <div className="flex items-end justify-between flex-wrap gap-3 mb-5">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Your History</h1>
          <p className="text-muted text-sm mt-1">Stored only in this browser — nothing is uploaded anywhere.</p>
        </div>
        {entries.length > 0 && (
          <button
            onClick={() => {
              clearHistory();
              setEntries([]);
            }}
            className="text-[11px] px-3 py-1.5 rounded-full border border-dark-border text-muted hover:text-accent-pink hover:border-accent-pink/50 transition-colors"
          >
            Clear history
          </button>
        )}
      </div>

      {entries.length === 0 ? (
        <div className="rounded-2xl border border-dark-border bg-dark-card/60 p-10 text-center text-muted text-sm">
          No analyses yet — paste a prompt in the Analyze tab and your picks will show up here.
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
            <StatTile label="ANALYSES" value={stats.count} />
            <StatTile
              label="PICK ACCURACY"
              value={stats.accuracy === null ? '—' : `${stats.accuracy}%`}
              sub={stats.rated ? `${stats.rated} rated` : 'rate picks with 👍/👎'}
            />
            <StatTile label="EST. SPEND (ALL RUNS)" value={formatUSD(stats.totalCost)} sub="if each analyzed prompt ran once" />
            <StatTile label="TOP PICK" value={stats.byModel[0]?.[0] ?? '—'} sub={stats.byModel[0] ? `${stats.byModel[0][1]}× recommended` : ''} />
          </div>

          {/* Picks by model — horizontal bars */}
          {stats.byModel.length > 1 && (
            <div className="rounded-2xl border border-dark-border bg-dark-card/60 p-4 mb-6">
              <p className="text-[10px] tracking-[0.15em] text-muted font-semibold mb-3">RECOMMENDATIONS BY MODEL</p>
              <div className="space-y-2">
                {stats.byModel.map(([name, count]) => (
                  <div key={name} className="flex items-center gap-3 text-xs">
                    <span className="w-36 shrink-0 text-right text-muted truncate">{name}</span>
                    <span className="flex-1 h-3 relative">
                      <span
                        className="absolute inset-y-0 left-0 rounded-r-[4px]"
                        style={{ width: `${(count / maxCount) * 100}%`, backgroundColor: vendorColorOf(name) }}
                      />
                    </span>
                    <span className="w-8 text-white/90 font-semibold">{count}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Entries */}
          <div className="space-y-2">
            {entries.map((e) => (
              <div key={e.id} className="rounded-xl border border-dark-border bg-dark-card/60 px-4 py-3 flex flex-wrap items-center gap-x-4 gap-y-2">
                <div className="min-w-0 flex-1">
                  <p className="text-sm truncate text-white/90">{e.promptPreview}</p>
                  <p className="text-[11px] text-muted mt-0.5">
                    {CATEGORIES[e.category]?.icon} {e.categoryLabel} · complexity {e.complexity}/5 ·{' '}
                    {new Date(e.ts).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-bold flex items-center gap-2 justify-end">
                    <span className="w-2 h-2 rounded-full" style={{ backgroundColor: vendorColorOf(e.topPick) }} />
                    {e.topPick}
                  </p>
                  <p className="text-[11px] text-muted">{formatUSD(e.topCost)} / run</p>
                </div>
                <div className="flex gap-1.5">
                  <button
                    onClick={() => setEntries(setFeedback(e.id, 'up'))}
                    className={`px-2 py-1 rounded-full border text-xs transition-colors ${e.feedback === 'up' ? 'border-accent-green bg-accent-green/15' : 'border-dark-border hover:border-accent-green/50'}`}
                    aria-label="Good pick"
                  >
                    👍
                  </button>
                  <button
                    onClick={() => setEntries(setFeedback(e.id, 'down'))}
                    className={`px-2 py-1 rounded-full border text-xs transition-colors ${e.feedback === 'down' ? 'border-accent-pink bg-accent-pink/15' : 'border-dark-border hover:border-accent-pink/50'}`}
                    aria-label="Wrong pick"
                  >
                    👎
                  </button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
