"""SPACEPRO motion dashboard with portable, standard-library model inference."""
import hashlib
import json
import math
from pathlib import Path

from flask import Flask, jsonify, request, send_from_directory
from portable_model import PortableOrbitModel

ROOT = Path(__file__).resolve().parent
PUBLIC = ROOT / "public"
MODEL = ROOT / "models" / "orbit_model_portable.json"
CARD = json.loads((ROOT / "models" / "model_card.json").read_text(encoding="utf-8"))
EXPECTED_SHA = "3572ab140e96a74850031adf90e2d4c4a6d7e7a637bcf1968f15cfd7eb6f85b1"
SOURCE_SHA = "453ffad7dcc61c78a18dd3ecac791ada183279c2daf151d5bc1fdc51ff9c51d6"
app = Flask(__name__, static_folder=None)
app.config["MAX_CONTENT_LENGTH"] = 16 * 1024
bundle = None
try:
    if hashlib.sha256(MODEL.read_bytes()).hexdigest() != EXPECTED_SHA:
        raise RuntimeError("Portable model checksum differs; verify the exported JSON.")
    loaded = PortableOrbitModel(MODEL)
    if loaded.data["source_sha256"] != SOURCE_SHA:
        raise RuntimeError("Portable model source does not match the original artifact.")
    if loaded.cats + loaded.nums != CARD["inputs"] or loaded.classes != CARD["classes"]:
        raise RuntimeError("Portable model inputs/classes do not match model card.")
    bundle = loaded
except Exception:
    app.logger.exception("SPACEPRO portable predictor unavailable. Verify the exported JSON.")

LIMITS = {
    "Launch Mass (kg.)": (0.01, 1000000, False),
    "Launch Year": (1957, 2100, True),
    "Expected Lifetime": (0, 1000, False),
    "Batch Size": (1, 1000000, True),
    "Operator Size": (1, 1000000, True),
    "Name Stem Count": (1, 1000000, True),
}

@app.get("/")
def home():
    return send_from_directory(PUBLIC, "index.html")

@app.get("/<name>")
def asset(name):
    if name not in {"styles.css", "app.js", "data.js"}:
        return "", 404
    return send_from_directory(PUBLIC, name)

@app.get("/figures/<name>")
def figure(name):
    if name not in {"m05_tuning_effect.png", "m06_confusion_matrix.png", "m09_shap.png"}:
        return "", 404
    return send_from_directory(PUBLIC / "figures", name)

@app.get("/api/health")
def health():
    return jsonify(ready=bundle is not None, model=CARD["model"], engine="portable-python"), (200 if bundle is not None else 503)

@app.errorhandler(413)
def too_large(_):
    return jsonify(error="Mission input is too large."), 413

@app.post("/api/predict")
def predict():
    if bundle is None:
        return jsonify(error="Prediction model is unavailable. Check the server setup."), 503
    data = request.get_json(silent=True)
    if not isinstance(data, dict) or set(data) != set(CARD["inputs"]):
        return jsonify(error="Supply exactly the 11 launch and mission features."), 400
    row = {}
    cautions = []
    for col in bundle.cats:
        value = data[col]
        if not isinstance(value, str) or (value != "__missing__" and value not in bundle.options[col]):
            return jsonify(error=f"Choose a listed value for {col}."), 400
        row[col] = value
        if value == "__missing__":
            cautions.append(f"{col} was not supplied; model imputation was used.")
    for col, (lo, hi, integral) in LIMITS.items():
        value = data[col]
        if value is None:
            row[col] = None
            cautions.append(f"{col} was not supplied; model median imputation was used.")
            continue
        if type(value) not in (int, float) or not lo <= value <= hi or (integral and value != int(value)):
            return jsonify(error=f"Enter a valid value for {col}."), 400
        row[col] = float(value)
    if row["Launch Year"] is not None and row["Launch Year"] > 2022:
        cautions.append("Launch year is beyond the May 2022 training snapshot.")
    try:
        result, raw, scores = bundle.predict(row)
        if not all(math.isfinite(v) for v in scores.values()):
            raise ValueError("Nonfinite model scores.")
        return jsonify(
            orbit=result,
            scores=scores,
            raw_probabilities=raw,
            model=CARD["model"],
            warnings=cautions,
            score_note="Normalized class-weighted scores, not calibrated confidence or orbital trajectories.",
        )
    except Exception:
        app.logger.exception("Prediction error")
        return jsonify(error="Unable to calculate a prediction. Check the server logs."), 500

if __name__ == "__main__":
    app.run(host="127.0.0.1", port=8000, debug=False)
