"""FastAPI app: trains the models on startup, serves the API and the built Next.js site."""
from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

import ml

RESULTS, STATE = ml.train_all()

app = FastAPI(title="Pihu's Round 3 Prediction")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])


class Scores(BaseModel):
    round1: float = Field(ge=0, le=100)
    round2: float = Field(ge=0, le=100)


@app.get("/api/health")
def health():
    return {"ok": True}


@app.get("/api/results")
def results():
    return RESULTS


@app.post("/api/predict")
def predict(scores: Scores):
    return ml.predict(STATE, scores.round1, scores.round2)


SITE = Path(__file__).resolve().parent.parent / "frontend" / "out"
if SITE.exists():
    app.mount("/_next", StaticFiles(directory=SITE / "_next"), name="next")

    @app.get("/{path:path}")
    def site(path: str):
        f = SITE / path
        if path and f.is_file():
            return FileResponse(f)
        return FileResponse(SITE / "index.html")
