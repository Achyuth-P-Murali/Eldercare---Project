import os
import json
import time
import logging
import numpy as np
import joblib
from flask import Flask, request, jsonify

# ── Logging ──────────────────────────────────────────────────────────────────
logging.basicConfig(
    level   = logging.INFO,
    format  = "%(asctime)s  %(levelname)-8s  %(message)s",
    datefmt = "%H:%M:%S",
)
log = logging.getLogger(__name__)

# ── Paths ────────────────────────────────────────────────────────────────────
BASE_DIR   = os.path.dirname(os.path.abspath(__file__))
MODEL_DIR  = os.path.join(BASE_DIR, "models")
CAT_PATH   = os.path.join(MODEL_DIR, "category_model.pkl")
PRI_PATH   = os.path.join(MODEL_DIR, "priority_model.pkl")
META_PATH  = os.path.join(MODEL_DIR, "metadata.json")

# ── Load models at startup ────────────────────────────────────────────────────
log.info("Loading models …")
cat_model = joblib.load(CAT_PATH)
pri_model = joblib.load(PRI_PATH)
log.info("  ✅  category_model loaded")
log.info("  ✅  priority_model loaded")

with open(META_PATH) as f:
    metadata = json.load(f)
log.info("  📄  metadata loaded")

# ── Flask app ─────────────────────────────────────────────────────────────────
app = Flask(__name__)

# Simple CORS – allow any origin (tighten in production)
@app.after_request
def add_cors(response):
    response.headers["Access-Control-Allow-Origin"]  = "*"
    response.headers["Access-Control-Allow-Headers"] = "Content-Type, Authorization"
    response.headers["Access-Control-Allow-Methods"] = "GET, POST, OPTIONS"
    return response

@app.route("/", methods=["OPTIONS"])
@app.route("/<path:p>", methods=["OPTIONS"])
def options_handler(p=""):
    return jsonify({}), 200


# ── Helpers ───────────────────────────────────────────────────────────────────
def get_text(data):
    """Extract and validate 'text' field from JSON body."""
    text = data.get("text", "").strip()
    if not text:
        title       = data.get("title", "").strip()
        description = data.get("description", "").strip()
        text        = f"{title} {description}".strip()
    if not text:
        raise ValueError("Request body must contain 'text' or 'title'+'description'.")
    return text


def predict_with_confidence(model, text):
    """
    Returns (predicted_label, confidence_score, all_class_probabilities).
    Uses predict_proba() available because the LinearSVC was wrapped in
    CalibratedClassifierCV during training.
    """
    proba      = model.predict_proba([text])[0]          # shape (n_classes,)
    classes    = model.classes_                           # label array
    best_idx   = int(np.argmax(proba))
    label      = classes[best_idx]
    confidence = round(float(proba[best_idx]) * 100, 1)  # percentage

    all_scores = {
        cls: round(float(p) * 100, 1)
        for cls, p in zip(classes, proba)
    }
    return label, confidence, all_scores


# ── Routes ────────────────────────────────────────────────────────────────────

@app.route("/health", methods=["GET"])
def health():
    """Liveness probe for Node.js to check before calling /predict."""
    return jsonify({
        "status"        : "ok",
        "models_loaded" : True,
        "n_train"       : metadata["n_train_samples"],
        "categories"    : metadata["category_classes"],
        "priorities"    : metadata["priority_classes"],
    })


@app.route("/model-info", methods=["GET"])
def model_info():
    """Return metadata and vectorizer configuration."""
    return jsonify({
        "metadata"         : metadata,
        "category_model"   : str(cat_model),
        "priority_model"   : str(pri_model),
    })


@app.route("/predict", methods=["POST"])
def predict():
    """
    Full prediction – returns both category and priority.

    Request body (JSON):
        { "text": "I need urgent medicine from the pharmacy" }
      or
        { "title": "Medicine needed", "description": "I need urgent ..." }

    Response (JSON):
        {
          "category"            : "Medical",
          "category_confidence" : 91.3,
          "category_scores"     : { "Medical": 91.3, "Grocery": 2.1, ... },
          "priority"            : "High",
          "priority_confidence" : 87.6,
          "priority_scores"     : { "High": 87.6, "Medium": 8.9, "Low": 3.5 },
          "inference_ms"        : 4.2
        }
    """
    t0 = time.perf_counter()
    data = request.get_json(silent=True) or {}

    try:
        text = get_text(data)
    except ValueError as e:
        return jsonify({"error": str(e)}), 400

    log.info(f'  /predict  text={text[:60]!r}')

    cat_label, cat_conf, cat_scores = predict_with_confidence(cat_model, text)
    pri_label, pri_conf, pri_scores = predict_with_confidence(pri_model, text)

    elapsed_ms = round((time.perf_counter() - t0) * 1000, 2)

    return jsonify({
        "category"            : cat_label,
        "category_confidence" : cat_conf,
        "category_scores"     : cat_scores,
        "priority"            : pri_label,
        "priority_confidence" : pri_conf,
        "priority_scores"     : pri_scores,
        "inference_ms"        : elapsed_ms,
    })


@app.route("/predict/category", methods=["POST"])
def predict_category():
    """Category-only prediction."""
    data = request.get_json(silent=True) or {}
    try:
        text = get_text(data)
    except ValueError as e:
        return jsonify({"error": str(e)}), 400

    label, confidence, scores = predict_with_confidence(cat_model, text)
    return jsonify({
        "category"   : label,
        "confidence" : confidence,
        "scores"     : scores,
    })


@app.route("/predict/priority", methods=["POST"])
def predict_priority():
    """Priority-only prediction."""
    data = request.get_json(silent=True) or {}
    try:
        text = get_text(data)
    except ValueError as e:
        return jsonify({"error": str(e)}), 400

    label, confidence, scores = predict_with_confidence(pri_model, text)
    return jsonify({
        "priority"   : label,
        "confidence" : confidence,
        "scores"     : scores,
    })


@app.route("/predict/batch", methods=["POST"])
def predict_batch():
    """
    Batch prediction – process multiple texts in one call.

    Request body:
        { "items": [ { "id": "abc", "text": "..." }, ... ] }

    Response:
        { "results": [ { "id": "abc", "category": ..., "priority": ... }, ... ] }
    """
    data  = request.get_json(silent=True) or {}
    items = data.get("items", [])
    if not items:
        return jsonify({"error": "No items provided."}), 400

    results = []
    for item in items:
        try:
            text              = get_text(item)
            cat_lbl, cat_c, _ = predict_with_confidence(cat_model, text)
            pri_lbl, pri_c, _ = predict_with_confidence(pri_model, text)
            results.append({
                "id"                  : item.get("id"),
                "category"            : cat_lbl,
                "category_confidence" : cat_c,
                "priority"            : pri_lbl,
                "priority_confidence" : pri_c,
            })
        except ValueError as e:
            results.append({"id": item.get("id"), "error": str(e)})

    return jsonify({"results": results})


# ── Entry-point ───────────────────────────────────────────────────────────────
if __name__ == "__main__":
    port = int(os.environ.get("ML_PORT", 8000))
    log.info(f"🚀  ElderCare ML service starting on port {port}")
    app.run(host="0.0.0.0", port=port, debug=False)
