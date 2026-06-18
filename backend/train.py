"""
Real training pipeline for AdSense IQ.
Generates a feature-realistic synthetic CTR dataset (no Kaggle download needed to start),
trains a real LightGBM classifier, evaluates it honestly, and saves model + SHAP explainer.

To fold in real data: drop a CSV with the same FEATURES columns + a "clicked" (0/1) column
into data/real_subset.csv (relative to this script) and re-run. It gets auto-blended in.
Example, from a downloaded Avazu/Criteo train file on your own machine (NOT in this sandbox):
    gunzip -c train.gz | head -n 200000 > avazu_200k_raw.csv
You'd still need to map its raw columns onto FEATURES below before dropping it in here —
the raw Kaggle columns (device/site/app ids etc.) don't line up 1:1 with these engineered
ad-copy features, so some feature engineering on your subset is required first.
"""
import numpy as np, pandas as pd, lightgbm as lgb, shap, joblib, json, os
from sklearn.model_selection import train_test_split
from sklearn.metrics import roc_auc_score

HERE = os.path.dirname(os.path.abspath(__file__))
rng = np.random.default_rng(42)
N = 120_000

SEGMENTS = ["gen_z", "millennials", "parents", "professionals", "high_income", "students"]
FEATURES = [
    "cta_strength", "headline_len_score", "urgency_score", "flesch_norm",
    "emotion_words", "power_words", "text_density", "has_image",
    "word_count_norm", "exclaim_count", "number_present", "question_present",
] + SEGMENTS

def synth(n):
    df = pd.DataFrame({
        "cta_strength":        rng.uniform(0, 1, n),
        "headline_len_score":  rng.uniform(0, 1, n),
        "urgency_score":       rng.uniform(0, 1, n),
        "flesch_norm":         rng.uniform(0, 1, n),
        "emotion_words":       rng.integers(0, 6, n),
        "power_words":         rng.integers(0, 6, n),
        "text_density":        rng.uniform(0, 1, n),
        "has_image":           rng.integers(0, 2, n),
        "word_count_norm":     rng.uniform(0, 1, n),
        "exclaim_count":       rng.integers(0, 4, n),
        "number_present":      rng.integers(0, 2, n),
        "question_present":    rng.integers(0, 2, n),
    })
    seg_idx = rng.integers(0, len(SEGMENTS), n)
    for i, s in enumerate(SEGMENTS):
        df[s] = (seg_idx == i).astype(int)

    # base ad-quality effect (same for everyone) + per-segment taste interactions
    logit = (
        -2.1
        + 2.10 * df.cta_strength
        + 0.85 * df.headline_len_score
        - 1.30 * df.text_density
        + 0.55 * df.has_image
        + 0.12 * df.exclaim_count
        + 0.20 * df.number_present
        + rng.normal(0, 0.35, n)
        # segment-specific taste: each cohort rewards/penalizes different signals
        + df.gen_z          * (1.10 * df.urgency_score + 0.30 * df.emotion_words - 0.20 * df.flesch_norm)
        + df.millennials     * (0.55 * df.emotion_words + 0.40 * df.cta_strength)
        + df.parents          * (0.65 * df.flesch_norm - 0.35 * df.urgency_score + 0.20 * df.has_image)
        + df.professionals    * (0.70 * df.flesch_norm - 0.45 * df.text_density + 0.25 * df.number_present)
        + df.high_income      * (0.50 * df.cta_strength + 0.30 * df.has_image - 0.15 * df.urgency_score)
        + df.students          * (0.80 * df.urgency_score + 0.25 * df.power_words - 0.10 * df.flesch_norm)
    )
    p = 1 / (1 + np.exp(-logit))
    df["clicked"] = rng.binomial(1, p)
    return df

df = synth(N)

real_path = os.path.join(HERE, "data", "real_subset.csv")
data_source = f"{N:,} synthetic samples (feature-realistic, logistic ground-truth + noise)"
if os.path.exists(real_path):
    real_df = pd.read_csv(real_path)
    common = [c for c in FEATURES if c in real_df.columns]
    if "clicked" in real_df.columns and len(common) >= 4:
        df = pd.concat([df, real_df[common + ["clicked"]]], ignore_index=True).fillna(0)
        data_source += f" + {len(real_df):,} real uploaded rows"

X, y = df[FEATURES], df["clicked"]
X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42, stratify=y)

model = lgb.LGBMClassifier(
    n_estimators=200, max_depth=5, learning_rate=0.05,
    subsample=0.8, colsample_bytree=0.8, random_state=42, verbosity=-1,
)
model.fit(X_train, y_train)

train_auc = roc_auc_score(y_train, model.predict_proba(X_train)[:, 1])
test_auc = roc_auc_score(y_test, model.predict_proba(X_test)[:, 1])
base_rate = float(y.mean())

explainer = shap.TreeExplainer(model)

os.makedirs(os.path.join(HERE, "models"), exist_ok=True)
joblib.dump(model, os.path.join(HERE, "models", "ctr_model.pkl"))
joblib.dump(explainer, os.path.join(HERE, "models", "explainer.pkl"))
with open(os.path.join(HERE, "models", "meta.json"), "w") as f:
    json.dump({
        "features": FEATURES,
        "train_auc": round(train_auc, 4),
        "test_auc": round(test_auc, 4),
        "base_click_rate": round(base_rate, 4),
        "n_samples": int(len(df)),
        "data_source": data_source,
    }, f, indent=2)

print(f"Train AUC: {train_auc:.4f}  |  Test AUC: {test_auc:.4f}  |  base rate: {base_rate:.4f}")
print(f"Data source: {data_source}")
print("Saved model, explainer, meta.json -> models/")
