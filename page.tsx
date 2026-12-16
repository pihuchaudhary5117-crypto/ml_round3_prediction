'use client';
import { BookOpen, GraduationCap, Layers, SlidersHorizontal, SunMoon, TrendingUp } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Dock, DockIcon, DockItem, DockLabel } from '@/components/core/dock';
import { Spotlight } from '@/components/core/spotlight';
import { CardCursor } from '@/components/card-cursor';
import { ThemeProvider, useTheme } from '@/components/theme';
import { PageClassification, PageMethod, PageRegression, PageSkills, PageWhatIf } from '@/components/pages';
import { chipClass, getResults, type Results } from '@/lib/api';

const PAGES = [
  { id: 'method', title: 'How I built this', icon: BookOpen },
  { id: 'score', title: 'My predicted score', icon: TrendingUp },
  { id: 'category', title: 'My category', icon: Layers },
  { id: 'what-if', title: 'What if', icon: SlidersHorizontal },
  { id: 'learned', title: 'What I learned', icon: GraduationCap },
] as const;
type PageId = (typeof PAGES)[number]['id'];

function App() {
  const { toggle } = useTheme();
  const [page, setPage] = useState<PageId>('method');
  const [r, setR] = useState<Results | null>(null);
  const [err, setErr] = useState('');

  useEffect(() => {
    const fromHash = () => {
      const h = location.hash.slice(1) as PageId;
      if (PAGES.some((p) => p.id === h)) setPage(h);
    };
    fromHash();
    addEventListener('hashchange', fromHash);
    return () => removeEventListener('hashchange', fromHash);
  }, []);

  useEffect(() => {
    getResults().then(setR).catch((e) => setErr(e.message));
  }, []);

  const go = (id: PageId) => {
    history.replaceState(null, '', `#${id}`);
    setPage(id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="shell">
      <Spotlight className="bg-spot from-[#00838A]/50 via-[#00838A]/30 to-[#BFE0DE]/30 blur-2xl dark:from-[#2FB3B5]/40 dark:via-[#2FB3B5]/20 dark:to-transparent" size={460} springOptions={{ bounce: 0, duration: 0.35 }} />
      <div className="content">
        <header className="top">
          <div className="who">Pihu Chaudhary<small>Round 3 ML Score Prediction</small></div>
          {r && (
            <div className="stats">
              <div className="stat">Round 1 <b className="num">{r.me.round1}</b></div>
              <div className="stat">Round 2 <b className="num">{r.me.round2}</b></div>
              <div className="stat">Current average <b className="num">{r.me.average}</b></div>
              <div className="stat pred">Predicted Round 3 <b className="num">{r.me.prediction.toFixed(1)}</b>{' '}
                <span className={`chip ${chipClass(r.me.category)}`} style={{ padding: '1px 8px', fontSize: '.75rem', marginLeft: 4 }}>{r.me.category}</span>
              </div>
            </div>
          )}
        </header>
        <main className="wrap" key={page}>
          {err && <p className="loading" role="alert">Couldn&apos;t load the model results. {err}. Refresh the page to try again.</p>}
          {!r && !err && <p className="loading">Training the models on the server…</p>}
          {r && page === 'method' && <PageMethod r={r} />}
          {r && page === 'score' && <PageRegression r={r} />}
          {r && page === 'category' && <PageClassification r={r} />}
          {r && page === 'what-if' && <PageWhatIf r={r} />}
          {r && page === 'learned' && <PageSkills r={r} />}
        </main>
      </div>
      <nav className="dock-wrap" aria-label="Pages">
        <Dock className="items-end pb-3 border border-[var(--line)] bg-[var(--dock)] shadow-lg backdrop-blur-md dark:bg-[var(--dock)]" magnification={72} distance={140} spring={{ mass: 0.1, stiffness: 170, damping: 15 }}
          panelHeight={64}>
          {PAGES.map((p) => (
            <DockItem key={p.id} label={p.title} onClick={() => go(p.id)}
              className={`dock-item aspect-square rounded-full ${page === p.id ? 'active' : ''}`}>
              <DockLabel className="dock-label">{p.title}</DockLabel>
              <DockIcon><p.icon className="h-full w-full" /></DockIcon>
            </DockItem>
          ))}
          <DockItem label="Switch light or dark theme" onClick={toggle} className="dock-item aspect-square rounded-full">
            <DockLabel className="dock-label">Theme</DockLabel>
            <DockIcon><SunMoon className="h-full w-full" /></DockIcon>
          </DockItem>
        </Dock>
      </nav>
      <CardCursor />
    </div>
  );
}

export default function Home() {
  return (
    <ThemeProvider>
      <App />
    </ThemeProvider>
  );
}
