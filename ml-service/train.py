import os
import json
import numpy as np
import pandas as pd
import joblib

from sklearn.pipeline import Pipeline
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.svm import LinearSVC
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import cross_val_score, StratifiedKFold
from sklearn.metrics import classification_report, confusion_matrix
from sklearn.calibration import CalibratedClassifierCV

# ── Paths ──────────────────────────────────────────────────────────────────
BASE_DIR   = os.path.dirname(os.path.abspath(__file__))
DATA_PATH  = os.path.join(BASE_DIR, "training_data.csv")
MODEL_DIR  = os.path.join(BASE_DIR, "models")
os.makedirs(MODEL_DIR, exist_ok=True)

# ── Load dataset ────────────────────────────────────────────────────────────
print("📂  Loading training data …")
df = pd.read_csv(DATA_PATH)
print(f"    {len(df)} samples loaded")
print(f"    Category distribution:\n{df['category'].value_counts().to_string()}")
print(f"\n    Priority distribution:\n{df['priority'].value_counts().to_string()}\n")

X = df["description"].astype(str).tolist()
y_cat  = df["category"].tolist()
y_pri  = df["priority"].tolist()


# ── Helper: build pipeline ──────────────────────────────────────────────────
def build_pipeline():
    """
    TF-IDF (1- and 2-grams, sublinear_tf) → CalibratedClassifierCV(LinearSVC)

    CalibratedClassifierCV wraps LinearSVC so we can call predict_proba()
    and return confidence scores alongside the predicted label.
    """
    tfidf = TfidfVectorizer(
        analyzer      = "word",
        ngram_range   = (1, 2),      # unigrams + bigrams
        sublinear_tf  = True,        # apply 1 + log(tf) scaling
        min_df        = 1,           # keep every token (small dataset)
        max_features  = 8_000,       # vocabulary cap
        strip_accents = "unicode",
        lowercase     = True,
    )
    # CalibratedClassifierCV gives us probability estimates via Platt scaling
    base_clf = LinearSVC(max_iter=2000, C=1.0)
    clf      = CalibratedClassifierCV(base_clf, cv=3)
    return Pipeline([("tfidf", tfidf), ("clf", clf)])


# ── Helper: evaluate with stratified k-fold ─────────────────────────────────
def evaluate(pipeline, X, y, label):
    cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)
    scores = cross_val_score(pipeline, X, y, cv=cv, scoring="f1_macro")
    print(f"  {label}")
    print(f"    5-fold macro F1 : {scores.mean():.3f} ± {scores.std():.3f}")
    print(f"    Per-fold scores : {np.round(scores, 3)}\n")


# ── Train Category Classifier ───────────────────────────────────────────────
print("━" * 60)
print("🏷️   Training CATEGORY classifier …")
cat_pipeline = build_pipeline()
evaluate(cat_pipeline, X, y_cat, "Category (CV results)")
cat_pipeline.fit(X, y_cat)

# Full-dataset classification report
y_cat_pred = cat_pipeline.predict(X)
print("  Full-dataset classification report (train set):")
print(classification_report(y_cat, y_cat_pred, zero_division=0))

# Save
cat_path = os.path.join(MODEL_DIR, "category_model.pkl")
joblib.dump(cat_pipeline, cat_path)
print(f"  ✅ Saved → {cat_path}\n")


# ── Train Priority Classifier ───────────────────────────────────────────────
print("━" * 60)
print("🚦  Training PRIORITY classifier …")
pri_pipeline = build_pipeline()
evaluate(pri_pipeline, X, y_pri, "Priority (CV results)")
pri_pipeline.fit(X, y_pri)

y_pri_pred = pri_pipeline.predict(X)
print("  Full-dataset classification report (train set):")
print(classification_report(y_pri, y_pri_pred, zero_division=0))

pri_path = os.path.join(MODEL_DIR, "priority_model.pkl")
joblib.dump(pri_pipeline, pri_path)
print(f"  ✅ Saved → {pri_path}\n")


# ── Save label metadata ─────────────────────────────────────────────────────
meta = {
    "category_classes" : cat_pipeline.classes_.tolist(),
    "priority_classes" : pri_pipeline.classes_.tolist(),
    "n_train_samples"  : len(X),
    "vectorizer_config": {
        "ngram_range" : [1, 2],
        "max_features": 8000,
        "sublinear_tf": True,
    }
}
meta_path = os.path.join(MODEL_DIR, "metadata.json")
with open(meta_path, "w") as f:
    json.dump(meta, f, indent=2)
print(f"  📄 Metadata saved → {meta_path}")

print("\n━" * 60)
print("🎉  Training complete!  Both models are ready.")
print("    Run  `python app.py`  to start the prediction API.\n")
