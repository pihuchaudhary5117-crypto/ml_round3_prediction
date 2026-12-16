'use client';
import {
  BarChart3, Calculator, FlaskConical, FunctionSquare, GitMerge, Layers, LineChart, Database, PencilLine,
  Plus, Rocket, Scale, SearchCheck, ShieldAlert, Split, Sprout, Table2, TrendingUp, Users, Wand2, Cpu,
} from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import type { Transition, Variants } from 'motion/react';
import { InfiniteSlider } from './core/infinite-slider';
import { TextEffect } from './core/text-effect';
import { InView } from './core/in-view';
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from './core/dialog';
import { ClsChart, HistChart, ModelChart, StandChart, TrendChart, WhatIfChart } from './charts';
import { category, chipClass, predict, type Prediction, type Results } from '@/lib/api';

const f1 = (v: number) => v.toFixed(1);
const f3 = (v: number) => v.toFixed(3);
const pct = (v: number) => `${Math.round(v * 100)}%`;

/* ---------- shared pieces ---------- */
function useReducedMotion() {
  const [r, setR] = useState(false);
  useEffect(() => setR(window.matchMedia('(prefers-reduced-motion: reduce)').matches), []);
  return r;
}

function SliderRow({ children }: { children: React.ReactNode }) {
  const [paused, setPaused] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  useEffect(() => {
    const out = (e: MouseEvent) => {
      const t = e.target as Element;
      if (ref.current && !ref.current.contains(t) && !t.closest('[role=dialog]')) setPaused(false);
    };
    document.addEventListener('click', out);
    return () => document.removeEventListener('click', out);
  }, []);
  if (reduce) return <div className="row-static">{children}</div>;
  return (
    <>
      <div className="row" ref={ref} onClickCapture={() => setPaused(true)}>
        <InfiniteSlider gap={24} speed={60} speedOnHover={20} paused={paused}>{children}</InfiniteSlider>
      </div>
      {paused && <p className="paused-note">Paused. Click outside the blocks to start the loop again.</p>}
    </>
  );
}

function Block({ children, wide, className = 'card' }: { children: React.ReactNode; wide?: boolean; className?: string }) {
  return <div data-card className={`blk ${wide ? 'wide ' : ''}${className}`}>{children}</div>;
}

function Icon({ as: I, tone }: { as: React.ElementType; tone: 'y' | 'p' | 't' }) {
  return <I className={`ico ${tone}`} aria-hidden />;
}

function Intro({ title, tag, children }: { title: string; tag?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="page-intro">
      {tag}
      <TextEffect as="h1" per="char" delay={0.1} preset="fade-in-blur" speedReveal={2.2}>{title}</TextEffect>
      {children}
    </div>
  );
}

function Limit({ children }: { children: React.ReactNode }) {
  return (
    <InView variants={{ hidden: { opacity: 0, y: 12, filter: 'blur(6px)' }, visible: { opacity: 1, y: 0, filter: 'blur(0px)' } }}
      viewOptions={{ once: true, margin: '0px 0px -40px 0px' }}>
      <div className="limit"><span className="skull" aria-hidden>💀</span><div><strong>Limitation:</strong> {children}</div></div>
    </InView>
  );
}

/* ---------- page 1 ---------- */
export function PageMethod({ r }: { r: Results }) {
  const [step, setStep] = useState(0);
  const [src, setSrc] = useState<'kaggle' | 'classmate'>('kaggle');
  const huber = r.regression.find((x) => x.model === 'Huber')!;
  const linear = r.regression.find((x) => x.model === 'Linear')!;
  const lr = r.classification.find((x) => x.model === 'Logistic Regression')!;
  const steps: [string, string][] = [
    ['Data', `I used two sources: ${r.data.kaggle_rows.toLocaleString()} students from the Kaggle "Students Performance in Exams" dataset, and the Round 1 and 2 scores of my class. I treated Kaggle's math, reading and writing scores as Rounds 1, 2 and 3.`],
    ['Cleaning', "I left my own row out, because I'm the one being predicted, so my scores are only the input. I also removed 5 classmates who scored −50. That mark means they didn't attempt the round, and it says nothing about how good they are."],
    ['Round 3 for classmates', "My classmates haven't taken Round 3 yet. Using the average of R1 and R2 didn't make sense: someone who went from 100 to 0 isn't going to score 50 next. So I used a trend: R3 = R2 + 0.5 × (R2 − R1) + a little random noise. These values are simulated."],
    ['Features', `I added a growth feature, Round 2 minus Round 1, to capture how much a student improved. Mine is +${r.me.round2 - r.me.round1}. The model sees Round 1, Round 2, growth, and whether a row comes from Kaggle or my class.`],
    ['Train and test split', 'I split the data 75% for training and 25% for testing. I scaled the numbers using only the training part, so nothing from the test set leaked into the model.'],
    ['Models', `For the score I tried six regression models. Huber and Linear Regression scored almost the same (R² ${f3(huber.r2)} and ${f3(linear.r2)}), and I picked Huber because extreme scores pull it around less. For the category I trained Logistic Regression and Random Forest; Logistic Regression was slightly better (${pct(lr.accuracy)} accuracy).`],
    ['Prediction', `I gave the trained models my own scores: Round 1 = ${r.me.round1}, Round 2 = ${r.me.round2}, growth = +${r.me.round2 - r.me.round1}. Huber predicted ${f1(r.me.prediction)}, and both classifiers said ${lr.prediction}.`],
  ];
  return (
    <section aria-labelledby="t1">
      <Intro title="How I predicted my own Round 3" />
      <SliderRow>
        <Block wide>
          <div className="stepper" role="tablist" aria-label="Steps">
            {steps.map(([t], i) => (
              <button key={t} className="step" role="tab" aria-selected={i === step} onClick={() => setStep(i)}><i>{i + 1}</i>{t}</button>
            ))}
          </div>
          <div className="step-panel" role="tabpanel"><h3>{steps[step][0]}</h3><p>{steps[step][1]}</p></div>
        </Block>
        <Block>
          <h2><Icon as={BarChart3} tone="y" />The data I trained on</h2>
          <div className="seg" role="group" aria-label="Data source">
            <button aria-pressed={src === 'kaggle'} onClick={() => setSrc('kaggle')}>Kaggle ({r.data.kaggle_rows.toLocaleString()})</button>
            <button aria-pressed={src === 'classmate'} onClick={() => setSrc('classmate')}>My classmates ({r.data.classmate_rows})</button>
          </div>
          <div className="chart-box"><HistChart data={r.histogram[src]} source={src} /></div>
          <p className="muted" style={{ fontSize: '.88rem', marginTop: 10 }}>Round 3 scores, grouped in bands of 10 marks.</p>
        </Block>
        <Block>
          <h2><Icon as={FunctionSquare} tone="p" />How I made classmates&apos; Round 3</h2>
          <p>Nobody in my class has taken Round 3 yet, so I simulated it. Half of each student&apos;s change from Round 1 to Round 2 carries forward:</p>
          <div className="formula">R3 = R2 + 0.5 × (R2 − R1) + small noise</div>
          <div className="ex-row"><span>Student A: 50, then 100</span><b className="num">R3 ≈ 100</b></div>
          <div className="ex-row"><span>Student B: 90, then 50</span><b className="num">R3 ≈ 27</b></div>
          <div className="ex-row"><span>Student C: 80, then 80</span><b className="num">R3 ≈ 80</b></div>
        </Block>
      </SliderRow>
      <Limit>Most of my training data comes from Kaggle, which is a different kind of test, and my classmates&apos; Round 3 scores are simulated, not real.</Limit>
    </section>
  );
}

/* ---------- page 2 ---------- */
function AskModel({ r }: { r: Results }) {
  const id = useId();
  const [r1, setR1] = useState(String(r.me.round1));
  const [r2, setR2] = useState(String(r.me.round2));
  const [res, setRes] = useState<Prediction | null>(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const run = async () => {
    const a = Number(r1), b = Number(r2);
    if (r1 === '' || r2 === '' || a < 0 || a > 100 || b < 0 || b > 100) { setErr('Enter two scores between 0 and 100.'); return; }
    setErr(''); setBusy(true);
    try { setRes(await predict(a, b)); } catch (e) { setErr(`Couldn't reach the model. ${(e as Error).message}`); }
    finally { setBusy(false); }
  };
  return (
    <>
      <h2><Icon as={Cpu} tone="t" />Run the trained models</h2>
      <p className="muted">Send any two scores to the live models on the server.</p>
      <div className="row2">
        <label className="field" htmlFor={`${id}a`}>Round 1<input id={`${id}a`} type="number" min={0} max={100} value={r1} onChange={(e) => setR1(e.target.value)} /></label>
        <label className="field" htmlFor={`${id}b`}>Round 2<input id={`${id}b`} type="number" min={0} max={100} value={r2} onChange={(e) => setR2(e.target.value)} /></label>
        <button className="btn pink" onClick={run} disabled={busy}>{busy ? 'Predicting…' : 'Predict'}</button>
      </div>
      {err && <p role="alert" style={{ color: 'var(--pink)' }}>{err}</p>}
      {res && (
        <div className="pred-list" aria-live="polite">
          {Object.entries(res.regression).map(([m, v]) => <div key={m}>{m}<b className="num">{f1(v)}</b></div>)}
          {Object.entries(res.classification).map(([m, v]) => <div key={m}>{m}<b>{v.label}</b></div>)}
        </div>
      )}
    </>
  );
}

export function PageRegression({ r }: { r: Results }) {
  const [metric, setMetric] = useState<'r2' | 'mae' | 'rmse'>('r2');
  const huber = r.regression.find((x) => x.model === 'Huber')!;
  const rows = [huber, ...r.regression.filter((x) => x.model !== 'Huber')];
  const tones: ('y' | 'p' | 't')[] = ['y', 'p', 't'];
  return (
    <section aria-labelledby="t2">
      <Intro title="My predicted score"><p>I trained six regression models to predict my Round 3 score.</p></Intro>
      <SliderRow>
        <Block wide className="spot">
          <div className="hero-row">
            <div>
              <div className="muted" style={{ fontWeight: 600 }}>My official Round 3 prediction</div>
              <div className="big"><span className="hl">
                <TextEffect per="char" preset="fade-in-blur" delay={0.2} as="span">{f1(r.me.prediction)}</TextEffect>
              </span></div>
            </div>
            <div className="hero-meta">
              <span>Model: <b>Huber Regression</b></span>
              <span>Test R²: <b className="num">{f3(huber.r2)}</b>, MAE: <b className="num">{huber.mae.toFixed(2)} marks</b></span>
              <span>Category: <span className={`chip ${chipClass(r.me.category)}`}>{r.me.category}</span></span>
            </div>
          </div>
        </Block>
        <Block>
          <h2><Icon as={TrendingUp} tone={tones[0]} />My score trend</h2>
          <div className="chart-box"><TrendChart r1={r.me.round1} r2={r.me.round2} r3={r.me.prediction} /></div>
        </Block>
        <Block>
          <h2><Icon as={Users} tone={tones[1]} />Where I stand in Round 2</h2>
          <div className="chart-box"><StandChart classmates={r.classmates_round2} me={r.me.round2} /></div>
          <p className="muted" style={{ fontSize: '.85rem', marginTop: 8 }}>Classmates are anonymous. Students who didn&apos;t attempt Round 2 are left out.</p>
        </Block>
        <Block wide>
          <h2><Icon as={Table2} tone={tones[2]} />Model comparison</h2>
          <div className="two">
            <div className="scroll">
              <table aria-label="Regression model comparison">
                <thead><tr><th>Model</th><th>R²</th><th>MAE</th><th>MSE</th><th>RMSE</th><th>My R3</th></tr></thead>
                <tbody>
                  {rows.map((m) => (
                    <tr key={m.model} className={m.model === 'Huber' ? 'best' : ''}>
                      <td>{m.model}{m.model === 'Huber' && <span className="tag">picked</span>}</td>
                      <td>{f3(m.r2)}</td><td>{m.mae.toFixed(2)}</td><td>{m.mse.toFixed(1)}</td><td>{m.rmse.toFixed(2)}</td><td>{f1(m.prediction)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div>
              <div className="seg" role="group" aria-label="Metric">
                <button aria-pressed={metric === 'r2'} onClick={() => setMetric('r2')}>R² (higher is better)</button>
                <button aria-pressed={metric === 'mae'} onClick={() => setMetric('mae')}>MAE</button>
                <button aria-pressed={metric === 'rmse'} onClick={() => setMetric('rmse')}>RMSE</button>
              </div>
              <div className="chart-box" style={{ height: 230 }}><ModelChart models={rows.map((m) => m.model)} values={rows.map((m) => m[metric])} metric={metric} /></div>
            </div>
          </div>
        </Block>
        <Block>
          <h2><Icon as={Scale} tone={tones[0]} />What the model relied on</h2>
          <p className="muted">Feature importance from Random Forest: the model leaned almost entirely on Round 2.</p>
          {r.importance.map((f, i) => (
            <div className="fi-row" key={f.feature}>
              <span>{f.feature}</span>
              <div className="fi-bar"><span style={{ width: `${Math.max(f.value * 100, 0.5)}%`, background: ['var(--pink)', 'var(--yellow)', 'var(--teal)', 'var(--graphite)'][i] }} /></div>
              <b className="num">{(f.value * 100).toFixed(1)}%</b>
            </div>
          ))}
        </Block>
        <Block><AskModel r={r} /></Block>
      </SliderRow>
      <Limit>A high test score shows the model learned the pattern in this data. It doesn&apos;t guarantee my real Round 3 score.</Limit>
    </section>
  );
}

/* ---------- page 3 ---------- */
function Confusion({ m }: { m: number[][] }) {
  const labels = ['High', 'Average', 'Low'];
  const max = Math.max(...m.flat());
  return (
    <div className="cm" role="table" aria-label="Confusion matrix, rows actual, columns predicted">
      <div className="h" />
      {labels.map((l) => <div className="h" key={l}>{l}</div>)}
      {m.map((row, i) => (
        <div key={i} style={{ display: 'contents' }}>
          <div className="h">{labels[i]}</div>
          {row.map((v, j) => {
            const a = v / max, diag = i === j;
            return <div key={j} className="c" style={{
              background: `color-mix(in srgb, ${diag ? 'var(--teal)' : 'var(--pink)'} ${Math.round(diag ? 14 + a * 70 : 6 + a * 50)}%, var(--card))`,
              color: a > 0.55 ? '#fff' : 'var(--ink)',
            }}>{v}</div>;
          })}
        </div>
      ))}
    </div>
  );
}

export function PageClassification({ r }: { r: Results }) {
  const best = [...r.classification].sort((a, b) => b.accuracy - a.accuracy)[0];
  const pred = r.me.prediction;
  return (
    <section aria-labelledby="t3">
      <Intro title="My performance category"><p>Instead of an exact number, two classifiers predict which band I&apos;ll land in.</p></Intro>
      <SliderRow>
        <Block wide className="spot">
          <div className="hero-row">
            <div>
              <div className="muted" style={{ fontWeight: 600 }}>Predicted category</div>
              <div className="big" style={{ color: 'var(--high)' }}>{best.prediction}</div>
            </div>
            <div style={{ minWidth: 'min(100%, 360px)' }}>
              {r.classification.map((c) => (
                <div className="prob" key={c.model}>
                  <div style={{ fontSize: '.9rem', marginBottom: 4 }}>{c.model}</div>
                  <div className="bar">
                    <span style={{ width: pct(c.proba.High), background: 'var(--high)' }}>High {pct(c.proba.High)}</span>
                    <span style={{ width: pct(c.proba.Average), background: 'var(--avg)', color: '#1E2B2C' }}>Avg {pct(c.proba.Average)}</span>
                    <span style={{ width: pct(c.proba.Low), background: 'var(--low)' }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="scale" aria-label={`Category scale with my predicted score at ${f1(pred)}`}>
            <div className="band" style={{ left: 0, width: '60%', background: 'var(--low)', borderRadius: '8px 0 0 8px' }} />
            <div className="band" style={{ left: '60%', width: '20%', background: 'var(--avg)' }} />
            <div className="band" style={{ left: '80%', width: '20%', background: 'var(--high)', borderRadius: '0 8px 8px 0' }} />
            <span className="lbl" style={{ left: '30%' }}>Low, below 60</span>
            <span className="lbl" style={{ left: '70%' }}>Average, 60–79</span>
            <span className="lbl" style={{ left: '90%' }}>High, 80+</span>
            <div className="me" style={{ left: `${Math.min(99, pred)}%` }}><span>Me: {f1(pred)}</span></div>
          </div>
        </Block>
        <Block wide>
          <h2><Icon as={Table2} tone="y" />Classifier comparison</h2>
          <div className="two">
            <div className="scroll">
              <table aria-label="Classification model comparison">
                <thead><tr><th>Model</th><th>Accuracy</th><th>Precision</th><th>Recall</th><th>F1</th></tr></thead>
                <tbody>
                  {r.classification.map((c) => (
                    <tr key={c.model} className={c.model === best.model ? 'best' : ''}>
                      <td>{c.model}{c.model === best.model && <span className="tag">best</span>}</td>
                      <td>{f3(c.accuracy)}</td><td>{f3(c.precision)}</td><td>{f3(c.recall)}</td><td>{f3(c.f1)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="chart-box" style={{ height: 220 }}><ClsChart rows={r.classification} /></div>
          </div>
        </Block>
        {r.classification.map((c, i) => (
          <Block key={c.model}>
            <h2><Icon as={Layers} tone={i ? 't' : 'p'} />{c.model}</h2>
            <Confusion m={c.confusion} />
            <p className="cm-cap">{i === 0 ? 'Rows are the actual category, columns are what the model predicted.' : 'On the test set, neither model mixed up High and Low.'}</p>
          </Block>
        ))}
      </SliderRow>
      <Limit>My prediction sits just above the 80 cutoff, so a small change in my actual score could move me to Average.</Limit>
    </section>
  );
}

/* ---------- page 4 ---------- */
const dialogVariants: Variants = {
  initial: { scale: 0.9, filter: 'blur(10px)', y: '100%' },
  animate: { scale: 1, filter: 'blur(0px)', y: 0 },
};
const dialogTransition: Transition = { type: 'spring', bounce: 0, duration: 0.4 };

type Scenario = { r3: number; r4: number | null; r5: number | null };
const avgOf = (r1: number, r2: number, s: Scenario) => {
  const xs = [r1, r2, s.r3, s.r4, s.r5].filter((x): x is number => x !== null);
  return xs.reduce((a, b) => a + b, 0) / xs.length;
};
const clamp = (v: string) => (v === '' ? null : Math.max(-50, Math.min(100, Number(v))));

function TryScore({ r, scen, setScen }: { r: Results; scen: Scenario; setScen: (s: Scenario) => void }) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [v3, setV3] = useState(String(scen.r3));
  const [v4, setV4] = useState('');
  const [v5, setV5] = useState('');
  const draft: Scenario = { r3: clamp(v3) ?? 0, r4: clamp(v4), r5: clamp(v5) };
  const a = avgOf(r.me.round1, r.me.round2, scen);
  const da = avgOf(r.me.round1, r.me.round2, draft);
  return (
    <>
      <h2><Icon as={PencilLine} tone="y" />Try my own scores</h2>
      <p className="muted">Rounds 4 and 5 are optional.</p>
      <Dialog variants={dialogVariants} transition={dialogTransition} open={open} onOpenChange={setOpen}>
        <DialogTrigger className="btn"><Plus size={18} aria-hidden />Try a score</DialogTrigger>
        <DialogContent className="w-[min(440px,calc(100vw-32px))] rounded-2xl border-[var(--line)] bg-[var(--card)] p-6 text-[var(--ink)]">
          <div style={{ background: 'var(--card)', color: 'var(--ink)' }}>
            <DialogHeader>
              <DialogTitle className="text-xl font-semibold">Try a score</DialogTitle>
              <DialogDescription className="muted">Round 1 ({r.me.round1}) and Round 2 ({r.me.round2}) are already counted.</DialogDescription>
            </DialogHeader>
            <div className="row3">
              <label className="field" htmlFor={`${id}3`}>Round 3<input id={`${id}3`} type="number" min={-50} max={100} value={v3} onChange={(e) => setV3(e.target.value)} /></label>
              <label className="field" htmlFor={`${id}4`}>Round 4<input id={`${id}4`} type="number" min={-50} max={100} placeholder="optional" value={v4} onChange={(e) => setV4(e.target.value)} /></label>
              <label className="field" htmlFor={`${id}5`}>Round 5<input id={`${id}5`} type="number" min={-50} max={100} placeholder="optional" value={v5} onChange={(e) => setV5(e.target.value)} /></label>
            </div>
            <p className="muted" style={{ fontSize: '.9rem' }}>Average {f1(da)}, {category(da)} category</p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 18 }}>
              <button className="btn ghost" onClick={() => setOpen(false)}>Cancel</button>
              <button className="btn" disabled={v3 === ''} onClick={() => { setScen(draft); setOpen(false); }}>Show result</button>
            </div>
          </div>
          <DialogClose />
        </DialogContent>
      </Dialog>
      <div style={{ marginTop: 22 }}>
        <div className="muted" style={{ fontSize: '.9rem' }}>
          Scenario: Round 3 = {scen.r3}{scen.r4 !== null && `, Round 4 = ${scen.r4}`}{scen.r5 !== null && `, Round 5 = ${scen.r5}`}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginTop: 6 }}>
          <span className="result-num num">{f1(a)}</span>
          <span className={`chip ${chipClass(category(a))}`}>{category(a)}</span>
        </div>
        <div className="muted" style={{ fontSize: '.9rem', marginTop: 6 }}>New average across the rounds entered</div>
      </div>
    </>
  );
}

export function PageWhatIf({ r }: { r: Results }) {
  const id = useId();
  const [scen, setScen] = useState<Scenario>({ r3: 90, r4: null, r5: null });
  const [rate, setRate] = useState(0.5);
  const growth = r.me.round2 - r.me.round1;
  const projected = Math.min(100, r.me.round2 + growth * rate);
  return (
    <section aria-labelledby="t4">
      <Intro title="What if…" tag={<span className="label-tag" style={{ marginBottom: 14 }}><Calculator size={16} aria-hidden />Plain maths, not machine learning</span>}>
        <p>Type in scores I might get and see what happens to my average and category. Nothing on this page comes from a model.</p>
      </Intro>
      <SliderRow>
        <Block><TryScore r={r} scen={scen} setScen={setScen} /></Block>
        <Block>
          <h2><Icon as={Sprout} tone="p" />If my skills keep growing</h2>
          <p className="muted">I went from {r.me.round1} to {r.me.round2}, which is +{growth}. How much of that growth carries into Round 3?</p>
          <label htmlFor={`${id}r`} style={{ fontSize: '.9rem', display: 'flex', justifyContent: 'space-between' }}><span>Growth rate</span><b className="num">{rate.toFixed(2)}</b></label>
          <input id={`${id}r`} type="range" min={0} max={1} step={0.05} value={rate} onChange={(e) => setRate(Number(e.target.value))} />
          <div className="muted" style={{ display: 'flex', justifyContent: 'space-between', fontSize: '.8rem' }}><span>No growth</span><span>Same as before</span></div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginTop: 16 }}>
            <span className="result-num num">{Number.isInteger(projected) ? projected : f1(projected)}</span>
            <span className={`chip ${chipClass(category(projected))}`}>{category(projected)}</span>
          </div>
          <div className="muted" style={{ fontSize: '.9rem', marginTop: 6 }}>Projected Round 3</div>
        </Block>
        <Block>
          <h2><Icon as={LineChart} tone="t" />ML prediction, what-if score and growth projection</h2>
          <div className="chart-box"><WhatIfChart ml={r.me.prediction} whatIf={scen.r3} growth={projected} /></div>
        </Block>
      </SliderRow>
      <Limit>These scenarios come from the numbers I type in and use no model.</Limit>
    </section>
  );
}

/* ---------- page 5 ---------- */
export function PageSkills({ r }: { r: Results }) {
  const skills: [React.ElementType, string, string][] = [
    [Database, 'Cleaning real data', 'Spotted that −50 meant "not attempted" and removed those rows instead of treating them as scores.'],
    [GitMerge, 'Combining datasets', 'Mapped Kaggle subjects onto rounds so two very different sources could train one model.'],
    [Wand2, 'Feature engineering', 'Built a growth feature from Round 1 and 2 to capture improvement.'],
    [ShieldAlert, 'Avoiding data leakage', 'Saw that using the R1/R2 average as Round 3 would let the model cheat, and replaced it.'],
    [FlaskConical, 'Simulating missing scores', "Simulated classmates' Round 3 with a trend formula and labelled it as simulated on the site."],
    [Split, 'Train and test splits', 'Split 75/25 and fitted the scaler on training data only.'],
    [TrendingUp, 'Regression', 'Compared six models with R², MAE, MSE and RMSE, and picked Huber.'],
    [Layers, 'Classification', 'Trained two classifiers and read accuracy, precision, recall, F1 and confusion matrices.'],
    [SearchCheck, 'Questioning good results', `Trained a model on Kaggle only and tested it on my classmates: the error rose to ${r.real_check.mae.toFixed(1)} marks, about ${Math.round(r.real_check.mae / r.regression[0].mae)} times the test-set error.`],
    [Rocket, 'Deploying a model', 'Put trained models behind a FastAPI server and a live Next.js website.'],
  ];
  const card = ([I, t, d]: [React.ElementType, string, string]) => (
    <div className="skill" data-card key={t}><I size={22} aria-hidden /><h3>{t}</h3><p>{d}</p></div>
  );
  const reduce = useReducedMotion();
  const A = skills.filter((_, i) => i % 2 === 0), B = skills.filter((_, i) => i % 2 === 1);
  return (
    <section aria-labelledby="t5">
      <Intro title="What I learned building this"><p>Each card is something I did in this project. Hover to slow it down.</p></Intro>
      {reduce ? (
        <div style={{ display: 'grid', gap: 16 }}>{skills.map(card)}</div>
      ) : (
        <div className="skills-wrap">
          <InfiniteSlider direction="vertical" speed={30} speedOnHover={8} gap={16}>{A.map(card)}</InfiniteSlider>
          <InfiniteSlider direction="vertical" reverse speed={30} speedOnHover={8} gap={16}>{B.map(card)}</InfiniteSlider>
        </div>
      )}
      <Limit>This is my own description of what I practised in this project, not a formal assessment.</Limit>
    </section>
  );
}
