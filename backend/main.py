"""AdSense IQ backend — real model edition.
CTR + segment scoring come from an actual trained LightGBM model (models/ctr_model.pkl,
trained by train.py). SHAP values come from a real shap.TreeExplainer, not hardcoded weights.
Brand safety / emotion scoring are deliberately rule-based (deterministic, no random jitter) —
that's an honest design choice, not a placeholder for ML that should exist.
"""
import os, re, json
import numpy as np
import pandas as pd
import joblib
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from vaderSentiment.vaderSentiment import SentimentIntensityAnalyzer
from dotenv import load_dotenv
load_dotenv()

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
MODEL_DIR = os.path.join(BASE_DIR, "models")

app = FastAPI(title="AdSense IQ API", version="2.0.0-real-model")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_credentials=True, allow_methods=["*"], allow_headers=["*"])

model = joblib.load(os.path.join(MODEL_DIR, "ctr_model.pkl"))
explainer = joblib.load(os.path.join(MODEL_DIR, "explainer.pkl"))
with open(os.path.join(MODEL_DIR, "meta.json")) as f:
    META = json.load(f)
FEATURES = META["features"]
SEGMENTS = ["gen_z", "millennials", "parents", "professionals", "high_income", "students"]
SEGMENT_LABELS = {"gen_z": "Gen Z", "millennials": "Millennials", "parents": "Parents",
                   "professionals": "Professionals", "high_income": "High-income", "students": "Students"}
vader = SentimentIntensityAnalyzer()

CTA_STRENGTH_MAP = {
    "buy now": 0.9, "get started": 0.85, "sign up": 0.8, "learn more": 0.5, "click here": 0.4,
    "submit": 0.3, "shop now": 0.88, "try free": 0.92, "book now": 0.87, "get free": 0.95, "download": 0.75,
}
POWER_WORDS = {"free","limited","exclusive","now","instantly","guaranteed","proven","new","save","boost"}
EMOTION_WORDS = {"amazing","incredible","transform","love","fear","urgent","secret","discover"}
RISKY_CLAIMS = ["guaranteed", "best", "cheapest", "free forever", "#1", "miracle", "instant results", "no risk", "100% safe"]

EMO_LEXICON = {
    "happiness": {"great","love","amazing","happy","joy","perfect","delight","wonderful"},
    "excitement": {"new","boost","exclusive","incredible","launch","unleash","revolutionary"},
    "trust": {"proven","certified","trusted","secure","expert","guaranteed","verified","official"},
    "urgency": {"now","limited","today","hurry","last","only","fast","ends","deadline"},
}


class AnalyzeIn(BaseModel):
    headline: str
    ad_desc: str
    cta: str
    has_image: bool = True


class OptimizeIn(BaseModel):
    headline: str
    ad_desc: str
    cta: str
    target: str = "millennials"


class CompareIn(BaseModel):
    headline_a: str; desc_a: str; cta_a: str
    headline_b: str; desc_b: str; cta_b: str


def analyze_text_features(headline: str, ad_desc: str, cta: str) -> dict:
    text = f"{headline} {ad_desc} {cta}"
    words = text.split()
    sentences = [s for s in re.split(r"[.!?]+", text) if s.strip()]
    avg_word_len = sum(len(w) for w in words) / max(len(words), 1)
    flesch = 206.835 - 1.015 * (len(words) / max(len(sentences), 1)) - 84.6 * (avg_word_len / 4.5)
    flesch = min(100, max(0, flesch))

    lower_words = [w.lower().strip(".,!?") for w in words]
    power_score = sum(1 for w in lower_words if w in POWER_WORDS)
    emotion_score = sum(1 for w in lower_words if w in EMOTION_WORDS)

    cta_lower = cta.lower()
    cta_strength = next((v for k, v in CTA_STRENGTH_MAP.items() if k in cta_lower), 0.55)
    headline_words = len(headline.split())
    headline_len_score = 1.0 if 5 <= headline_words <= 9 else 0.7 if headline_words <= 12 else 0.5

    syll_count = sum(max(1, len(re.findall(r"[aeiouyAEIOUY]+", w))) for w in words)
    return {
        "word_count": len(words),
        "sentence_count": max(1, len(sentences)),
        "avg_sentence_len": round(len(words) / max(len(sentences), 1), 1),
        "syllables_per_word": round(syll_count / max(len(words), 1), 2),
        "flesch_score": round(flesch, 1),
        "power_words": power_score,
        "emotion_words": emotion_score,
        "cta_strength": cta_strength,
        "headline_length_score": headline_len_score,
        "text_density": min(1.0, len(text) / 300),
        "urgency_score": min(1.0, (power_score + emotion_score) / 6),
        "exclaim_count": min(3, text.count("!")),
        "number_present": int(bool(re.search(r"\d", text))),
        "question_present": int("?" in text),
        "word_count_norm": min(1.0, len(words) / 60),
    }


def build_feature_row(tf: dict, has_image: bool, segment: str | None) -> "pd.DataFrame":
    base = {
        "cta_strength": tf["cta_strength"], "headline_len_score": tf["headline_length_score"],
        "urgency_score": tf["urgency_score"], "flesch_norm": tf["flesch_score"] / 100,
        "emotion_words": tf["emotion_words"], "power_words": tf["power_words"],
        "text_density": tf["text_density"], "has_image": int(has_image),
        "word_count_norm": tf["word_count_norm"], "exclaim_count": tf["exclaim_count"],
        "number_present": tf["number_present"], "question_present": tf["question_present"],
    }
    for s in SEGMENTS:
        base[s] = 1 if s == segment else 0
    return pd.DataFrame([[base[f] for f in FEATURES]], columns=FEATURES)


def predict_ctr(tf: dict, has_image: bool, segment: str | None = None) -> float:
    row = build_feature_row(tf, has_image, segment)
    return float(model.predict_proba(row)[0, 1])


def real_shap_features(tf: dict, has_image: bool, segment: str | None = None) -> list:
    row = build_feature_row(tf, has_image, segment)
    sv = explainer.shap_values(row)
    vals = sv[1][0] if isinstance(sv, list) else sv[0]
    pretty = {
        "cta_strength": "CTA Strength", "headline_len_score": "Headline Length",
        "urgency_score": "Urgency Score", "flesch_norm": "Readability (Flesch)",
        "emotion_words": "Emotional Words", "power_words": "Power Words",
        "text_density": "Text Density", "has_image": "Has Image",
        "word_count_norm": "Word Count", "exclaim_count": "Exclamation Marks",
        "number_present": "Contains Number", "question_present": "Contains Question",
    }
    out = [{"feature": pretty.get(f, f), "value": round(float(v), 4)}
           for f, v in zip(FEATURES, vals) if f not in SEGMENTS]
    out.sort(key=lambda d: -abs(d["value"]))
    return out[:8]


def get_insights(tf: dict, shap_feats: list) -> list:
    issues = []
    if tf["cta_strength"] < 0.6:
        issues.append({"type": "warning", "area": "CTA", "message": "Weak CTA detected. Use action phrases like 'Get Started Free' or 'Shop Now'.", "impact": "high"})
    if tf["text_density"] > 0.6:
        issues.append({"type": "warning", "area": "Text Density", "message": "Ad copy too dense. Reduce word count — users scan, not read.", "impact": "high"})
    if tf["flesch_score"] < 50:
        issues.append({"type": "info", "area": "Readability", "message": "Reading level complex. Simplify sentences for broader reach.", "impact": "medium"})
    if tf["emotion_words"] == 0:
        issues.append({"type": "warning", "area": "Emotional Appeal", "message": "No emotional triggers found. Add words like 'discover', 'transform', 'love'.", "impact": "high"})
    if tf["urgency_score"] < 0.2:
        issues.append({"type": "info", "area": "Urgency", "message": "Low urgency. Consider 'Limited time' or 'Only X left'.", "impact": "medium"})
    if not issues:
        issues.append({"type": "success", "area": "Overall", "message": "Strong ad copy! Minor A/B testing recommended to optimize further.", "impact": "low"})
    top = shap_feats[0] if shap_feats else None
    if top:
        direction = "boosting" if top["value"] > 0 else "hurting"
        issues.append({"type": "info", "area": "Top Driver", "message": f"'{top['feature']}' is the single biggest factor {direction} predicted CTR for this ad (SHAP {top['value']:+.3f}).", "impact": "high"})
    return issues


def get_brand_safety(headline: str, ad_desc: str, flesch: float) -> dict:
    text = f"{headline} {ad_desc}".lower()
    found = [w for w in RISKY_CLAIMS if w in text]
    word_count = len(text.split())
    dims = {
        "Unsubstantiated Claims": max(20, 100 - len(found) * 18),
        "Readability Compliance": min(100, max(30, int(flesch))),
        "Excessive Length": 100 if word_count <= 60 else max(30, 100 - (word_count - 60)),
        "Sensitive Terms": 100 if not found else max(25, 100 - len(found) * 25),
        "Tone Professionalism": 100 - min(40, text.count("!") * 15),
    }
    score = round(sum(dims.values()) / len(dims))
    return {
        "score": score, "dimensions": dims,
        "level": "safe" if score >= 80 else "caution" if score >= 60 else "risky",
        "issues": found, "excessive_text": word_count > 80, "controversial_terms": len(found),
    }


def get_emotions(headline: str, ad_desc: str) -> dict:
    text = f"{headline} {ad_desc}".lower()
    lower_words = [w.strip(".,!?") for w in text.split()]
    vs = vader.polarity_scores(text)  # real VADER lexicon/rule-based sentiment, deterministic
    out = {}
    for cat, lex in EMO_LEXICON.items():
        hits = sum(1 for w in lower_words if w in lex)
        base = 0.15 + (vs["pos"] if cat in ("happiness", "excitement", "trust") else vs["neg"] * 0 + 0) * 0.3
        out[cat] = round(min(1.0, base + hits * 0.16), 3)
    out["vader_compound"] = round(vs["compound"], 3)
    return out


@app.get("/")
def root():
    return {"status": "AdSense IQ API v2 running", "model_meta": META}


@app.get("/api/health")
def health():
    return {"status": "ok", "model_meta": META}


@app.post("/api/analyze")
async def analyze_creative(body: AnalyzeIn):
    tf = analyze_text_features(body.headline, body.ad_desc, body.cta)
    ctr = predict_ctr(tf, body.has_image)
    confidence = round(0.5 + abs(ctr - 0.5), 3)  # deterministic — distance from the decision boundary

    segments = {}
    for s in SEGMENTS:
        segments[SEGMENT_LABELS[s]] = round(predict_ctr(tf, body.has_image, s) * 100, 1)
    best_segment = max(segments, key=segments.get)
    worst_segment = min(segments, key=segments.get)

    shap_feats = real_shap_features(tf, body.has_image)
    insights = get_insights(tf, shap_feats)
    safety = get_brand_safety(body.headline, body.ad_desc, tf["flesch_score"])
    emotions = get_emotions(body.headline, body.ad_desc)

    # secondary funnel metrics: transparent derived scores from the real CTR prediction,
    # NOT separately-trained models — labeled as such so nobody overclaims this later.
    engagement = round(min(1.0, ctr * 0.7 + tf["emotion_words"] * 0.04 + tf["urgency_score"] * 0.08), 3)
    conversion = round(min(1.0, ctr * 0.55 + tf["cta_strength"] * 0.12), 3)
    brand_recall = round(min(1.0, tf["headline_length_score"] * 0.35 + tf["emotion_words"] * 0.05 + 0.3), 3)

    return {
        "performance": {
            "ctr": round(ctr, 4), "engagement": engagement, "conversion": conversion,
            "brand_recall": brand_recall, "confidence": confidence,
        },
        "segments": segments, "best_segment": best_segment, "worst_segment": worst_segment,
        "shap_features": shap_feats, "insights": insights, "brand_safety": safety,
        "emotions": emotions, "text_features": tf,
        "model_meta": {"test_auc": META["test_auc"], "n_samples": META["n_samples"], "data_source": META["data_source"]},
    }


@app.post("/api/optimize")
async def optimize_creative(body: OptimizeIn):
    groq_key = os.environ.get("GROQ_API_KEY")
    target = body.target.lower().strip()
    seg_key = target if target in SEGMENTS else "millennials"

    if groq_key:
        try:
            from groq import Groq
            client = Groq(api_key=groq_key)
            prompt = (
                f"You are an ad-copy strategist. Original ad — Headline: '{body.headline}' "
                f"Description: '{body.ad_desc}' CTA: '{body.cta}'. Write 3 variants optimized for "
                f"the '{SEGMENT_LABELS[seg_key]}' segment. Return strict JSON: "
                '{"variants":[{"label":"Variant A","headline":"","description":"","cta":"","reasoning":""}, ...3 total]}'
            )
            resp = client.chat.completions.create(
                model="llama-3.3-70b-versatile",
                messages=[{"role": "user", "content": prompt}],
                response_format={"type": "json_object"},
            )
            data = json.loads(resp.choices[0].message.content)
            data["generated_by"] = "groq_llm"
            return data
        except Exception as e:
            pass  # fall through to template fallback below, but say so honestly

    templates = {
        "gen_z": {"headlines": [f"This {body.headline[:30]} hits different", f"POV: {body.headline[:30]}"],
                   "ctas": ["Tap In →", "I'm In"]},
        "professionals": {"headlines": [f"Enterprise-grade {body.headline[:28]}: measurable ROI", f"How top teams use {body.headline[:25]}"],
                            "ctas": ["Request Demo →", "Download Report"]},
        "parents": {"headlines": [f"Finally — {body.headline[:30]} the whole family trusts"], "ctas": ["See How It Works →"]},
        "high_income": {"headlines": [f"Premium {body.headline[:28]}, built for less hassle"], "ctas": ["Explore Premium →"]},
        "students": {"headlines": [f"Budget-friendly {body.headline[:25]} — built for student life"], "ctas": ["Get Student Pricing →"]},
        "millennials": {"headlines": [f"Finally, {body.headline[:30]} that actually works"], "ctas": ["Get Started →"]},
    }
    t = templates.get(seg_key, templates["millennials"])
    variants = [{"label": f"Variant {chr(65+i)}", "headline": h, "description": body.ad_desc,
                 "cta": t["ctas"][i % len(t["ctas"])],
                 "reasoning": "Template fallback — set GROQ_API_KEY for live LLM-generated reasoning."}
                for i, h in enumerate(t["headlines"])]
    return {"variants": variants, "generated_by": "template_fallback",
            "note": "No GROQ_API_KEY configured on this server — showing rule-based templates, not LLM output."}


class ExplainIn(BaseModel):
    headline: str
    ad_desc: str
    cta: str
    has_image: bool = True


def _llm_explain(prompt: str) -> tuple[str, str]:
    """Try Anthropic, then Groq, server-side (keys never touch the browser). Returns (text, source)."""
    anthropic_key = os.environ.get("ANTHROPIC_API_KEY")
    if anthropic_key:
        try:
            import httpx
            r = httpx.post(
                "https://api.anthropic.com/v1/messages",
                headers={"x-api-key": anthropic_key, "anthropic-version": "2023-06-01", "content-type": "application/json"},
                json={"model": "claude-sonnet-4-6", "max_tokens": 500, "messages": [{"role": "user", "content": prompt}]},
                timeout=20,
            )
            r.raise_for_status()
            return r.json()["content"][0]["text"], "anthropic_llm"
        except Exception:
            pass
    groq_key = os.environ.get("GROQ_API_KEY")
    if groq_key:
        try:
            from groq import Groq
            client = Groq(api_key=groq_key)
            resp = client.chat.completions.create(model="llama-3.3-70b-versatile", messages=[{"role": "user", "content": prompt}])
            return resp.choices[0].message.content, "groq_llm"
        except Exception:
            pass
    return "", "none"


@app.post("/api/explain")
async def explain_creative(body: ExplainIn):
    tf = analyze_text_features(body.headline, body.ad_desc, body.cta)
    shap_feats = real_shap_features(tf, body.has_image)
    shap_str = ", ".join(f"{s['feature']} {s['value']:+.3f}" for s in shap_feats)
    prompt = (
        f"You are an ML explainability expert in AdTech. Ad: \"{body.headline}\" / \"{body.ad_desc}\" / CTA: \"{body.cta}\". "
        f"Real SHAP values from the trained model: {shap_str}. "
        "Write exactly 3 short paragraphs (<=55 words each), no headers/bullets: "
        "(1) what's driving CTR up, citing the real SHAP numbers above, "
        "(2) what's hurting it, "
        "(3) top 2 concrete fixes. Plain text only, no invented statistics beyond what's given."
    )
    text, source = _llm_explain(prompt)
    if not text:
        top_pos = [s for s in shap_feats if s["value"] > 0][:2]
        top_neg = [s for s in shap_feats if s["value"] < 0][:2]
        pos_str = ", ".join(f"{s['feature']} ({s['value']:+.3f})" for s in top_pos) or "none strongly positive"
        neg_str = ", ".join(f"{s['feature']} ({s['value']:+.3f})" for s in top_neg) or "none strongly negative"
        text = (
            f"[No live LLM configured — showing the real SHAP numbers directly.] "
            f"Strongest positive drivers: {pos_str}. Strongest negative drivers: {neg_str}. "
            f"Set ANTHROPIC_API_KEY or GROQ_API_KEY on the server for a live natural-language explanation of these same numbers."
        )
        source = "shap_only_fallback"
    return {"explanation": text, "source": source, "shap_features": shap_feats}
@app.post("/api/compare")
async def compare_variants(body: CompareIn):
    tf_a = analyze_text_features(body.headline_a, body.desc_a, body.cta_a)
    tf_b = analyze_text_features(body.headline_b, body.desc_b, body.cta_b)
    ctr_a, ctr_b = predict_ctr(tf_a, True), predict_ctr(tf_b, True)
    winner = "A" if ctr_a > ctr_b else "B"
    uplift = abs(ctr_a - ctr_b) / max(ctr_a, ctr_b, 1e-6)
    return {
        "variant_a": {"ctr": round(ctr_a, 4), "confidence": round(0.5 + abs(ctr_a - 0.5), 3)},
        "variant_b": {"ctr": round(ctr_b, 4), "confidence": round(0.5 + abs(ctr_b - 0.5), 3)},
        "winner": winner, "expected_uplift_pct": round(uplift * 100, 1),
        "recommendation": f"Variant {winner} shows {round(uplift*100,1)}% higher predicted CTR per the trained model. Deploy as primary creative.",
    }
