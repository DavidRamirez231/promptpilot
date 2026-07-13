import { useState } from 'react';
import Analyze from './components/Analyze';
import Scoreboard from './components/Scoreboard';
import History from './components/History';
import data from './data/models.json';

const TABS = [
  { id: 'analyze', label: 'Analyze' },
  { id: 'scoreboard', label: 'Scoreboard' },
  { id: 'history', label: 'History' },
];

function Mark() {
  return (
    <svg width="30" height="30" viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="pp-orbit" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
          <stop stopColor="#a78bfa" />
          <stop offset="1" stopColor="#60a5fa" />
        </linearGradient>
      </defs>
      <ellipse cx="32" cy="32" rx="26" ry="11" transform="rotate(-18 32 32)" stroke="url(#pp-orbit)" strokeWidth="2.5" strokeLinecap="round" />
      {/* paper-plane pilot */}
      <path d="M20 38 L46 24 L36 44 L31 36 Z" fill="url(#pp-orbit)" />
      <circle cx="51.5" cy="32.4" r="3.2" fill="#f472b6" />
    </svg>
  );
}

export default function App() {
  const [tab, setTab] = useState('analyze');

  return (
    <div className="min-h-screen relative">
      <div className="starfield" aria-hidden="true" />

      <header className="relative z-10 border-b border-dark-border/70 bg-dark/70 backdrop-blur-sm sticky top-0">
        <div className="max-w-5xl mx-auto px-5 py-3.5 flex items-center gap-6">
          <div className="flex items-center gap-2.5">
            <Mark />
            <div>
              <p className="font-extrabold tracking-tight leading-none">
                Prompt<span className="text-accent">Pilot</span>
              </p>
              <p className="text-[9px] tracking-[0.25em] text-muted font-semibold mt-0.5">RIGHT MODEL · REAL COSTS</p>
            </div>
          </div>

          <nav className="flex gap-1 ml-auto">
            {TABS.map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold tracking-wide transition-colors ${
                  tab === t.id
                    ? 'bg-accent/15 text-accent border border-accent/40'
                    : 'text-muted border border-transparent hover:text-white'
                }`}
              >
                {t.label}
              </button>
            ))}
          </nav>
        </div>
      </header>

      <main className="relative z-10 max-w-5xl mx-auto px-5 pb-20">
        {tab === 'analyze' && <Analyze data={data} />}
        {tab === 'scoreboard' && <Scoreboard data={data} />}
        {tab === 'history' && <History data={data} />}
      </main>

      <footer className="relative z-10 border-t border-dark-border/70 py-5">
        <div className="max-w-5xl mx-auto px-5 flex flex-wrap gap-x-6 gap-y-1 text-[11px] text-muted">
          <span>
            Pricing verified {data.meta.asOf} from official vendor pages · costs are estimates
          </span>
          <span className="ml-auto">
            Built by{' '}
            <a href="https://github.com/DavidRamirez231" target="_blank" rel="noopener noreferrer" className="text-accent hover:underline">
              David Ramirez
            </a>{' '}
            · analysis runs 100% in your browser
          </span>
        </div>
      </footer>
    </div>
  );
}
