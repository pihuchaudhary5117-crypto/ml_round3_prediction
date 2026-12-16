'use client';
import {
  BarElement, CategoryScale, Chart as ChartJS, Legend, LinearScale, LineElement, PointElement, Tooltip,
  type ChartOptions,
} from 'chart.js';
import { Bar, Line } from 'react-chartjs-2';
import { useTheme } from './theme';

ChartJS.register(CategoryScale, LinearScale, BarElement, LineElement, PointElement, Tooltip, Legend);
ChartJS.defaults.font.family = "'Schibsted Grotesk', system-ui, sans-serif";

function useColors() {
  const { theme } = useTheme();
  if (typeof window === 'undefined') return null;
  const s = getComputedStyle(document.documentElement);
  const v = (n: string) => s.getPropertyValue(n).trim();
  return {
    theme, ink: v('--ink'), graphite: v('--graphite'), line: v('--line'), teal: v('--teal'),
    tealSoft: v('--teal-soft'), pink: v('--pink'), yellow: v('--yellow'), card: v('--card'),
  };
}

function opts(c: NonNullable<ReturnType<typeof useColors>>, extra: Partial<ChartOptions<'bar' | 'line'>> = {}, y: object = {}) {
  return {
    responsive: true, maintainAspectRatio: false, animation: false as const,
    plugins: { legend: { display: false }, tooltip: { backgroundColor: c.ink, titleColor: c.card, bodyColor: c.card } },
    scales: {
      x: { grid: { display: false }, ticks: { color: c.graphite, maxRotation: 0 }, border: { color: c.line } },
      y: { grid: { color: c.line }, ticks: { color: c.graphite }, border: { display: false }, ...y },
    },
    ...extra,
  };
}

const BANDS = ['0–9', '10–19', '20–29', '30–39', '40–49', '50–59', '60–69', '70–79', '80–89', '90–100'];

export function HistChart({ data, source }: { data: number[]; source: 'kaggle' | 'classmate' }) {
  const c = useColors(); if (!c) return null;
  return <Bar key={c.theme} data={{ labels: BANDS, datasets: [{ data, backgroundColor: source === 'kaggle' ? c.teal : c.pink, borderRadius: 4 }] }}
    options={opts(c, {}, { ticks: { color: c.graphite, precision: 0 }, title: { display: true, text: 'Students', color: c.graphite } }) as ChartOptions<'bar'>}
    aria-label="Histogram of Round 3 scores" role="img" />;
}

export function TrendChart({ r1, r2, r3 }: { r1: number; r2: number; r3: number }) {
  const c = useColors(); if (!c) return null;
  return <Line key={c.theme} data={{
    labels: ['Round 1', 'Round 2', 'Round 3 (predicted)'],
    datasets: [
      { data: [r1, r2, null], borderColor: c.ink, backgroundColor: c.ink, pointRadius: 6, borderWidth: 2.5 },
      { data: [null, r2, r3], borderColor: c.ink, borderDash: [6, 6], borderWidth: 2.5, pointRadius: [0, 0, 9], pointBackgroundColor: c.pink, pointBorderColor: c.ink, pointBorderWidth: 2 },
    ],
  }} options={opts(c, {}, { min: 40, max: 100 }) as ChartOptions<'line'>} aria-label={`Round 1 ${r1}, Round 2 ${r2}, predicted Round 3 ${r3.toFixed(1)}`} role="img" />;
}

export function StandChart({ classmates, me }: { classmates: number[]; me: number }) {
  const c = useColors(); if (!c) return null;
  return <Bar key={c.theme} data={{
    labels: [...classmates.map((_, i) => `S${i + 1}`), 'Me'],
    datasets: [{ data: [...classmates, me], backgroundColor: [...classmates.map(() => c.line), c.pink], borderRadius: 4 }],
  }} options={opts(c, {}, { min: 0, max: 100 }) as ChartOptions<'bar'>} aria-label="Round 2 scores of anonymous classmates and me" role="img" />;
}

export function ModelChart({ models, values, metric }: { models: string[]; values: number[]; metric: 'r2' | 'mae' | 'rmse' }) {
  const c = useColors(); if (!c) return null;
  const range = metric === 'r2' ? { min: 0.8, max: 0.95 } : { min: 0 };
  return <Bar key={c.theme + metric} data={{ labels: models, datasets: [{ data: values, backgroundColor: models.map((_, i) => (i === 0 ? c.pink : c.teal)), borderRadius: 4 }] }}
    options={{ ...opts(c), indexAxis: 'y', scales: {
      x: { grid: { color: c.line }, ticks: { color: c.graphite }, border: { display: false }, ...range },
      y: { grid: { display: false }, ticks: { color: c.graphite }, border: { color: c.line } },
    } } as ChartOptions<'bar'>} aria-label="Model comparison chart" role="img" />;
}

export function ClsChart({ rows }: { rows: { model: string; accuracy: number; precision: number; recall: number; f1: number }[] }) {
  const c = useColors(); if (!c) return null;
  const colors = [c.pink, c.teal];
  return <Bar key={c.theme} data={{
    labels: ['Accuracy', 'Precision', 'Recall', 'F1'],
    datasets: rows.map((r, i) => ({ label: r.model, data: [r.accuracy, r.precision, r.recall, r.f1], backgroundColor: colors[i % 2], borderRadius: 4 })),
  }} options={{ ...opts(c, {}, { min: 0.8, max: 0.9 }), plugins: { legend: { display: true, labels: { color: c.graphite, boxWidth: 12 } } } } as ChartOptions<'bar'>}
    aria-label="Classifier metrics chart" role="img" />;
}

export function WhatIfChart({ ml, whatIf, growth }: { ml: number; whatIf: number; growth: number }) {
  const c = useColors(); if (!c) return null;
  return <Bar key={c.theme} data={{
    labels: ['ML prediction', 'My what-if score', 'Growth projection'],
    datasets: [{ data: [ml, whatIf, growth], backgroundColor: [c.pink, c.teal, c.yellow], borderRadius: 6 }],
  }} options={opts(c, {}, { min: 0, max: 100 }) as ChartOptions<'bar'>} aria-label="ML prediction, what-if score and growth projection" role="img" />;
}
