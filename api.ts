export type RegRow = { model: string; r2: number; mae: number; mse: number; rmse: number; prediction: number };
export type ClsRow = {
  model: string; accuracy: number; precision: number; recall: number; f1: number;
  confusion: number[][]; prediction: string; proba: Record<string, number>;
};
export type Results = {
  me: { name: string; round1: number; round2: number; average: number; prediction: number; category: string; model: string };
  regression: RegRow[];
  classification: ClsRow[];
  importance: { feature: string; value: number }[];
  real_check: { r2: number; mae: number };
  histogram: { kaggle: number[]; classmate: number[] };
  classmates_round2: number[];
  data: { kaggle_rows: number; classmate_rows: number; test_size: number; seed: number };
};
export type Prediction = {
  round1: number; round2: number;
  regression: Record<string, number>;
  classification: Record<string, { label: string; proba: Record<string, number> }>;
};

const BASE = process.env.NEXT_PUBLIC_API_BASE ?? '';

export async function getResults(): Promise<Results> {
  const r = await fetch(`${BASE}/api/results`);
  if (!r.ok) throw new Error(`The model server answered ${r.status}`);
  return r.json();
}

export async function predict(round1: number, round2: number): Promise<Prediction> {
  const r = await fetch(`${BASE}/api/predict`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ round1, round2 }),
  });
  if (!r.ok) throw new Error(`The model server answered ${r.status}`);
  return r.json();
}

export const category = (v: number) => (v >= 80 ? 'High' : v >= 60 ? 'Average' : 'Low');
export const chipClass = (c: string) => (c === 'High' ? 'high' : c === 'Average' ? 'avg' : 'low');
