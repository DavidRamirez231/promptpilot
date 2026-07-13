import { useMemo, useState } from 'react';
import { CATEGORIES } from '../lib/analyzer';
import { blendedPrice, overallCapability } from '../lib/scoring';
import { formatTokens } from '../lib/tokens';

/*
 * Price vs capability scatter + sortable table (the table doubles as the
 * accessible view of the chart). X is log-scale blended $/MTok; Y is the
 * capability score — overall, or per-category when a filter chip is active.
 * Colors identify vendors and never change with filtering.
 */

const W = 760;
const H = 420;
const PAD = { top: 24, right: 24, bottom: 44, left: 44 };
const X_MIN = 0.13;
const X_MAX = 26;
const Y_MIN = 4;
const Y_MAX = 10.4;
const X_TICKS = [0.2, 0.5, 1, 2, 5, 10, 20];
const DIRECT_LABELS = new Set(['claude-fable-5', 'gpt-5.6-sol', 'gemini-3.5-flash', 'deepseek-v4-flash']);

const xScale = (v) => PAD.left + ((Math.log(v) - Math.log(X_MIN)) / (Math.log(X_MAX) - Math.log(X_MIN))) * (W - PAD.left - PAD.right);
const yScale = (v) => H - PAD.bottom - ((v - Y_MIN) / (Y_MAX - Y_MIN)) * (H - PAD.top - PAD.bottom);

export default function Scoreboard({ data }) {
  const [category, setCategory] = useState('overall');
  const [hover, setHover] = useState(null); // model id
  const [sort, setSort] = useState({ key: 'capability', dir: -1 });

  const capOf = useMemo(
    () => (m) => (category === 'overall' ? Math.round(overallCapability(m) * 10) / 10 : m.capabilities[category]),
    [category]
  );

  const points = useMemo(
    () =>
      data.models.map((m) => ({
        m,
        x: xScale(blendedPrice(m)),
        y: yScale(capOf(m)),
        price: blendedPrice(m),
        cap: capOf(m),
      })),
    [data.models, capOf]
  );

  const hovered = points.find((p) => p.m.id === hover);

  const sorted = useMemo(() => {
    const rows = data.models.map((m) => ({
      m,
      capability: capOf(m),
      price: blendedPrice(m),
    }));
    const { key, dir } = sort;
    rows.sort((a, b) => {
      const va = key === 'name' ? a.m.name : key === 'vendor' ? a.m.vendor : key === 'context' ? a.m.context_window : key === 'in' ? a.m.input_per_mtok : key === 'out' ? a.m.output_per_mtok : a[key];
      const vb = key === 'name' ? b.m.name : key === 'vendor' ? b.m.vendor : key === 'context' ? b.m.context_window : key === 'in' ? b.m.input_per_mtok : key === 'out' ? b.m.output_per_mtok : b[key];
      return (va > vb ? 1 : va < vb ? -1 : 0) * dir;
    });
    return rows;
  }, [data.models, capOf, sort]);

  const th = (key, label, align = 'left') => (
    <th
      className={`px-3 py-3 font-semibold cursor-pointer select-none hover:text-white text-${align}`}
      onClick={() => setSort((s) => ({ key, dir: s.key === key ? -s.dir : -1 }))}
    >
      {label} {sort.key === key ? (sort.dir === 1 ? '↑' : '↓') : ''}
    </th>
  );

  return (
    <div className="pt-10">
      <div className="flex items-end justify-between flex-wrap gap-3 mb-5">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Model Scoreboard</h1>
          <p className="text-muted text-sm mt-1">Capability vs blended price (3:1 input:output, log scale) — up and left is better.</p>
        </div>
      </div>

      {/* Filter row */}
      <div className="flex flex-wrap gap-1.5 mb-4">
        <button
          onClick={() => setCategory('overall')}
          className={`text-[11px] px-2.5 py-1 rounded-full font-semibold border transition-colors ${
            category === 'overall' ? 'bg-accent/15 text-accent border-accent/40' : 'text-muted border-dark-border hover:text-white'
          }`}
        >
          Overall
        </button>
        {Object.entries(CATEGORIES).map(([id, c]) => (
          <button
            key={id}
            onClick={() => setCategory(id)}
            className={`text-[11px] px-2.5 py-1 rounded-full font-semibold border transition-colors ${
              category === id ? 'bg-accent/15 text-accent border-accent/40' : 'text-muted border-dark-border hover:text-white'
            }`}
          >
            {c.label}
          </button>
        ))}
      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-x-4 gap-y-1 mb-2 text-xs text-muted">
        {Object.entries(data.vendors).map(([name, v]) => (
          <span key={name} className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: v.color }} />
            {name}
          </span>
        ))}
      </div>

      {/* Scatter */}
      <div className="relative rounded-2xl border border-dark-border bg-dark-card/60 overflow-x-auto">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full min-w-[640px]" role="img" aria-label="Scatter plot of model capability versus price. A sortable table with the same data follows.">
          {/* Grid + axes (recessive) */}
          {[4, 5, 6, 7, 8, 9, 10].map((v) => (
            <g key={v}>
              <line x1={PAD.left} x2={W - PAD.right} y1={yScale(v)} y2={yScale(v)} stroke="#1a1a3e" strokeWidth="1" />
              <text x={PAD.left - 8} y={yScale(v) + 3.5} fontSize="10" fill="#8b8fa3" textAnchor="end">
                {v}
              </text>
            </g>
          ))}
          {X_TICKS.map((v) => (
            <g key={v}>
              <line x1={xScale(v)} x2={xScale(v)} y1={PAD.top} y2={H - PAD.bottom} stroke="#1a1a3e" strokeWidth="1" strokeDasharray="2 4" />
              <text x={xScale(v)} y={H - PAD.bottom + 16} fontSize="10" fill="#8b8fa3" textAnchor="middle">
                ${v}
              </text>
            </g>
          ))}
          <text x={(W + PAD.left - PAD.right) / 2} y={H - 8} fontSize="10" fill="#8b8fa3" textAnchor="middle" letterSpacing="1.5">
            BLENDED PRICE PER 1M TOKENS (LOG)
          </text>
          <text x={14} y={(H + PAD.top - PAD.bottom) / 2} fontSize="10" fill="#8b8fa3" textAnchor="middle" letterSpacing="1.5" transform={`rotate(-90 14 ${(H + PAD.top - PAD.bottom) / 2})`}>
            CAPABILITY
          </text>

          {/* Dots */}
          {points.map((p) => (
            <g key={p.m.id}>
              <circle
                cx={p.x}
                cy={p.y}
                r={hover === p.m.id ? 8 : 5.5}
                fill={data.vendors[p.m.vendor].color}
                stroke="#030308"
                strokeWidth="2"
              />
              {(DIRECT_LABELS.has(p.m.id) || hover === p.m.id) && (
                <text x={p.x} y={p.y - 12} fontSize="10.5" fontWeight="600" fill="#ffffff" textAnchor="middle">
                  {p.m.name}
                </text>
              )}
              {/* oversized hit target */}
              <circle
                cx={p.x}
                cy={p.y}
                r="14"
                fill="transparent"
                onMouseEnter={() => setHover(p.m.id)}
                onMouseLeave={() => setHover(null)}
              />
            </g>
          ))}
        </svg>

        {/* Tooltip */}
        {hovered && (
          <div
            className="absolute pointer-events-none rounded-lg border border-dark-border bg-[#0a0a1acc] backdrop-blur-sm px-3 py-2 text-xs z-10"
            style={{
              left: `${(hovered.x / W) * 100}%`,
              top: `${(hovered.y / H) * 100}%`,
              transform: `translate(${hovered.x > W * 0.7 ? '-108%' : '12px'}, -50%)`,
            }}
          >
            <p className="font-bold text-sm">{hovered.m.name}</p>
            <p className="text-muted">{hovered.m.vendor} · {hovered.m.tier} · {hovered.m.speed}</p>
            <p className="mt-1">
              {category === 'overall' ? 'Overall' : CATEGORIES[category].label}: <b>{hovered.cap}/10</b>
            </p>
            <p>
              ${hovered.m.input_per_mtok}/M in · ${hovered.m.output_per_mtok}/M out
            </p>
            <p className="text-muted">{formatTokens(hovered.m.context_window)} context</p>
          </div>
        )}
      </div>

      {/* Table view */}
      <div className="rounded-2xl border border-dark-border bg-dark-card/60 overflow-x-auto mt-6">
        <table className="w-full text-sm min-w-[680px]">
          <thead>
            <tr className="text-[10px] tracking-[0.12em] text-muted">
              {th('name', 'MODEL')}
              {th('vendor', 'VENDOR')}
              {th('capability', category === 'overall' ? 'OVERALL' : CATEGORIES[category].label.toUpperCase(), 'right')}
              {th('context', 'CONTEXT', 'right')}
              {th('in', 'IN $/M', 'right')}
              {th('out', 'OUT $/M', 'right')}
              <th className="px-3 py-3 font-semibold text-left">SPEED</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map(({ m, capability }) => (
              <tr key={m.id} className="border-t border-dark-border/50 hover:bg-dark-border/20">
                <td className="px-3 py-2.5">
                  <span className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: data.vendors[m.vendor].color }} />
                    <span className="font-medium">{m.name}</span>
                  </span>
                </td>
                <td className="px-3 py-2.5 text-muted">{m.vendor}</td>
                <td className="px-3 py-2.5 text-right font-semibold">{capability}</td>
                <td className="px-3 py-2.5 text-right text-muted">{formatTokens(m.context_window)}</td>
                <td className="px-3 py-2.5 text-right text-muted">${m.input_per_mtok}</td>
                <td className="px-3 py-2.5 text-right text-muted">${m.output_per_mtok}</td>
                <td className="px-3 py-2.5 text-muted">{m.speed}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="text-[11px] text-muted mt-3">
        Capability scores are editorial (0–10), informed by vendor positioning and launch benchmarks as of {data.meta.asOf}. Blended price weighs input:output 3:1.
      </p>
    </div>
  );
}
