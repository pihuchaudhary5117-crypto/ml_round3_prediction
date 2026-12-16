"""Training pipeline for Pihu's Round 3 prediction.

Data
- Kaggle "Students Performance in Exams": math -> round1, reading -> round2, writing -> round3.
- 12 classmates (anonymous). Their round 3 is simulated with a trend:
  R3 = R2 + 0.5 * (R2 - R1) + noise(sd 5), clipped to 0..100.
Pihu (R1 = 60, R2 = 80) is never in the training data; she is only the input.
"""
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier, RandomForestRegressor
from sklearn.linear_model import HuberRegressor, LinearRegression, LogisticRegression
from sklearn.metrics import (accuracy_score, confusion_matrix, f1_score, mean_absolute_error,
                             mean_squared_error, precision_score, r2_score, recall_score)
from sklearn.model_selection import train_test_split
from sklearn.neighbors import KNeighborsRegressor
from sklearn.preprocessing import StandardScaler
from sklearn.tree import DecisionTreeRegressor
from xgboost import XGBRegressor

DATA = Path(__file__).parent / "data"
SEED = 25
ME = {"name": "Pihu Chaudhary", "round1": 60, "round2": 80}
NUM = ["round1", "round2", "growth"]
LABELS = ["High", "Average", "Low"]


def category(score: float) -> str:
    return "High" if score >= 80 else "Average" if score >= 60 else "Low"


def load_data() -> pd.DataFrame:
    k = pd.read_csv(DATA / "kaggle_scores.csv")
    k["source"] = "kaggle"
    c = pd.read_csv(DATA / "classmates_anonymous.csv").drop(columns="student")
    rng = np.random.default_rng(SEED)
    c["round3"] = (c.round2 + 0.5 * (c.round2 - c.round1) + rng.normal(0, 5, len(c))).clip(0, 100)
    c["source"] = "classmate"
    df = pd.concat([c, k], ignore_index=True)
    df["round3"] = df["round3"].astype(float)
    df["growth"] = df.round2 - df.round1
    return df


def _encode(X: pd.DataFrame, cols=None, scaler=None):
    enc = pd.get_dummies(X, dtype=int)
    if cols is not None:
        enc = enc.reindex(columns=cols, fill_value=0)
    enc = enc.astype(float)
    if scaler is None:
        scaler = StandardScaler().fit(X[NUM])
    enc[NUM] = scaler.transform(X[NUM])
    return enc, scaler


def _me_frame(r1=ME["round1"], r2=ME["round2"]):
    return pd.DataFrame({"round1": [r1], "round2": [r2], "growth": [r2 - r1], "source": ["classmate"]})


def train_all():
    df = load_data()
    X = df[["round1", "round2", "growth", "source"]]

    # ---------- regression: 75/25 split ----------
    y = df["round3"]
    Xtr, Xte, ytr, yte = train_test_split(X, y, test_size=0.25, random_state=SEED)
    Xtr_e, scaler = _encode(Xtr)
    Xte_e, _ = _encode(Xte, Xtr_e.columns, scaler)
    me_e, _ = _encode(_me_frame(), Xtr_e.columns, scaler)

    regressors = {
        "Huber": HuberRegressor(max_iter=2000),
        "Linear": LinearRegression(),
        "KNN": KNeighborsRegressor(),
        "XGBoost": XGBRegressor(objective="reg:squarederror", random_state=SEED),
        "Random Forest": RandomForestRegressor(random_state=SEED),
        "Decision Tree": DecisionTreeRegressor(random_state=SEED),
    }
    reg_rows = []
    for name, m in regressors.items():
        m.fit(Xtr_e, ytr)
        p = m.predict(Xte_e)
        mse = mean_squared_error(yte, p)
        reg_rows.append({"model": name, "r2": r2_score(yte, p), "mae": mean_absolute_error(yte, p),
                         "mse": mse, "rmse": float(np.sqrt(mse)),
                         "prediction": float(np.clip(m.predict(me_e)[0], 0, 100))})
    fi = dict(zip(Xtr_e.columns, regressors["Random Forest"].feature_importances_))
    importance = [
        {"feature": "Round 2", "value": fi["round2"]},
        {"feature": "Round 1", "value": fi["round1"]},
        {"feature": "Growth", "value": fi["growth"]},
        {"feature": "Data source", "value": sum(v for k, v in fi.items() if k.startswith("source"))},
    ]

    # ---------- classification: High / Average / Low ----------
    yc = df["round3"].map(category)
    Xtr, Xte, ytr, yte = train_test_split(X, yc, test_size=0.25, random_state=SEED, stratify=yc)
    Xtr_e, cscaler = _encode(Xtr)
    Xte_e, _ = _encode(Xte, Xtr_e.columns, cscaler)
    me_c, _ = _encode(_me_frame(), Xtr_e.columns, cscaler)
    classifiers = {
        "Logistic Regression": LogisticRegression(max_iter=1000),
        "Random Forest": RandomForestClassifier(random_state=SEED),
    }
    cls_rows = []
    for name, m in classifiers.items():
        m.fit(Xtr_e, ytr)
        p = m.predict(Xte_e)
        proba = dict(zip(m.classes_, m.predict_proba(me_c)[0]))
        cls_rows.append({
            "model": name,
            "accuracy": accuracy_score(yte, p),
            "precision": precision_score(yte, p, average="weighted"),
            "recall": recall_score(yte, p, average="weighted"),
            "f1": f1_score(yte, p, average="weighted"),
            "confusion": confusion_matrix(yte, p, labels=LABELS).tolist(),
            "prediction": m.predict(me_c)[0],
            "proba": {k: float(proba.get(k, 0.0)) for k in LABELS},
        })

    # ---------- real-world check: train on Kaggle only, test on classmates ----------
    k, c = df[df.source == "kaggle"], df[df.source == "classmate"]
    check = HuberRegressor(max_iter=2000).fit(k[NUM], k["round3"])
    cp = check.predict(c[NUM])
    real_check = {"r2": r2_score(c["round3"], cp), "mae": mean_absolute_error(c["round3"], cp)}

    bins = list(range(0, 101, 10))
    hist = {s: np.histogram(df[df.source == s]["round3"], bins=bins)[0].tolist() for s in ["kaggle", "classmate"]}

    best_reg = next(r for r in reg_rows if r["model"] == "Huber")
    results = {
        "me": {**ME, "average": (ME["round1"] + ME["round2"]) / 2,
               "prediction": best_reg["prediction"], "category": category(best_reg["prediction"]),
               "model": "Huber"},
        "regression": reg_rows,
        "classification": cls_rows,
        "importance": importance,
        "real_check": real_check,
        "histogram": hist,
        "classmates_round2": sorted(c["round2"].astype(int).tolist(), reverse=True),
        "data": {"kaggle_rows": int(len(k)), "classmate_rows": int(len(c)), "test_size": 0.25, "seed": SEED},
    }
    state = {"regressors": regressors, "classifiers": classifiers, "scaler": scaler, "cscaler": cscaler,
             "reg_cols": list(_encode(X)[0].columns)}
    return results, state


def predict(state, r1: float, r2: float):
    """Run every trained model on a new (round1, round2) pair."""
    me = _me_frame(r1, r2)
    out = {"round1": r1, "round2": r2, "regression": {}, "classification": {}}
    for name, m in state["regressors"].items():
        e, _ = _encode(me, m.feature_names_in_ if hasattr(m, "feature_names_in_") else state["reg_cols"], state["scaler"])
        out["regression"][name] = float(np.clip(m.predict(e)[0], 0, 100))
    for name, m in state["classifiers"].items():
        e, _ = _encode(me, m.feature_names_in_, state["cscaler"])
        out["classification"][name] = {"label": m.predict(e)[0],
                                       "proba": dict(zip(m.classes_, map(float, m.predict_proba(e)[0])))}
    return out


if __name__ == "__main__":
    import json
    res, _ = train_all()
    print(json.dumps({k: res[k] for k in ["me", "regression", "real_check"]}, indent=1, default=float))
    for c in res["classification"]:
        print(c["model"], round(c["accuracy"], 3), c["prediction"], c["proba"], c["confusion"])
