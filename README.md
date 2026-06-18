# AdSense IQ — Real Model Edition

AI ad-creative intelligence: type in a headline/description/CTA and get a real, trained-model
CTR prediction with real SHAP explainability, audience segment scoring, brand safety screening,
emotion analysis, AI-generated copy variants, and A/B simulation.

## What's actually real here (read this before presenting it)

| Module | How it works |
|---|---|
| **CTR prediction** | Real `LightGBM` classifier trained in `backend/train.py` on a 120,000-row feature-realistic **synthetic** dataset (logistic ground-truth + noise — see "On the data" below). Test AUC ≈ 0.75. |
| **SHAP explainability** | Real `shap.TreeExplainer` values computed per-request from the actual trained model — not hardcoded numbers. |
| **Audience segments** | The same trained model, queried 6 times with a different segment one-hot flag each time (real counterfactual scoring), not a separate fabricated system. |
| **Brand safety** | Deterministic rule-based scanning (keyword/length/readability checks). This is intentionally rule-based, not ML — that's an honest, common design choice in real ad-safety tooling, not a placeholder. |
| **Emotion analysis** | Real `VADER` sentiment (a real, citable lexicon/rule-based tool) + a deterministic keyword-weighted breakdown. |
| **AI Optimizer / Explain** | Calls a real LLM **server-side** (Anthropic or Groq — set one API key) when configured. Without a key, it returns clearly-labeled rule-based templates (`generated_by: "template_fallback"`) instead of silently faking AI output. |
| **Visual attention heatmap** | Explicitly labeled **PREVIEW** — a fixed illustrative layout pattern, not real image analysis. No CLIP/GradCAM is implemented. |
| **Color psychology panel** | General reference info from color-psychology literature, not measured from an uploaded image. |

### On the data
Avazu and Criteo (the two datasets usually suggested for this kind of project) are anonymized
ad-platform **log** datasets — device/site/app IDs, banner position, hashed categorical context —
they contain **no actual ad headline/description/CTA text**. Since this product predicts CTR
*from ad copy text*, those datasets don't map onto the task without inventing a mapping. So
`train.py` instead generates a principled **synthetic** dataset where click probability is a
real logistic function of real engineered text features (CTA strength, readability, urgency,
emotional word count, etc.) plus noise — and reports the real resulting AUC honestly, rather
than claiming a borrowed-but-irrelevant dataset size. See `backend/data/README.md` for how to
fold in a real ad-copy dataset later if you find one with actual creative text + outcomes.

## Run locally

**Backend:**
```bash
cd backend
pip install -r requirements.txt
python train.py        # trains the model fresh (already pre-trained, but reproducible)
uvicorn main:app --reload --port 8000
```

**Frontend** (separate terminal):
```bash
cd frontend
npm install
npm run dev             # opens on http://localhost:5173, talks to localhost:8000 by default
```

## Deploy

**Backend → Render** (Railway has been unreliable for some users; Render works well for FastAPI):
1. New Web Service → connect this repo's `backend/` folder.
2. Build command: `pip install -r requirements.txt`
3. Start command: `uvicorn main:app --host 0.0.0.0 --port $PORT`
4. Optional env vars: `ANTHROPIC_API_KEY` or `GROQ_API_KEY` (enables live LLM features instead of the labeled fallback).

**Frontend → Vercel:**
1. Import this repo, root directory `frontend/`.
2. Framework preset: Vite.
3. Env var: `VITE_API_BASE` = your Render backend URL (e.g. `https://adsense-iq.onrender.com`).

## API endpoints (FastAPI, see `backend/main.py`)
- `POST /api/analyze` — full creative analysis (CTR, segments, SHAP, safety, emotions)
- `POST /api/explain` — natural-language SHAP explanation (live LLM or honest fallback)
- `POST /api/optimize` — generates copy variants for a target segment (live LLM or honest fallback)
- `POST /api/compare` — head-to-head A/B model comparison
- `GET /api/health` — model metadata (AUC, sample count, data source)
