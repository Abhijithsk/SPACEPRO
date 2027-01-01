"""Integration smoke tests against the packaged model (no network needed)."""
import json
import math
import unittest
from pathlib import Path

from web_app import app, bundle, CARD

DATA = json.loads((Path(__file__).parent / "public" / "data.js").read_text().removeprefix("window.SPACEPRO_DATA = ").strip().removesuffix(";"))
EXAMPLE = DATA["example_mission"]

class TestWeb(unittest.TestCase):
    def setUp(self):
        self.c = app.test_client()

    def test_pages_and_assets(self):
        for p in ("/", "/data.js", "/app.js", "/styles.css", "/figures/m09_shap.png"):
            with self.c.get(p) as response:
                self.assertEqual(response.status_code, 200, p)
        for p in ("/models/orbit_model.joblib", "/models/orbit_model_portable.json", "/portable_model.py", "/web_app.py", "/requirements.txt", "/figures/../models/model_card.json"):
            self.assertEqual(self.c.get(p).status_code, 404, p)

    def test_model_online(self):
        self.assertIsNotNone(bundle)
        self.assertEqual(self.c.get("/api/health").status_code, 200)
        self.assertEqual(set(EXAMPLE), set(CARD["inputs"]))

    def test_real_prediction(self):
        report = json.loads((Path(__file__).parent / "models" / "portable_verification.json").read_text())
        for case in report["fixtures"]:
            response = self.c.post("/api/predict", json=case["features"])
            self.assertEqual(response.status_code, 200, response.get_data(as_text=True))
            data = response.json
            self.assertEqual(data["orbit"], case["orbit"])
            self.assertAlmostEqual(sum(data["scores"].values()), 1)
            for c in CARD["classes"]:
                self.assertAlmostEqual(data["scores"][c], case["scores"][c], places=12)
                self.assertAlmostEqual(data["raw_probabilities"][c], case["raw_probabilities"][c], places=12)
                self.assertTrue(math.isfinite(data["scores"][c]))
        print("Matched original model reference fixtures:", len(report["fixtures"]))

    def test_missing_values(self):
        x = {k:("__missing__" if k in DATA["categories"] else None) for k in EXAMPLE}
        r = self.c.post("/api/predict", json=x)
        self.assertEqual(r.status_code, 200, r.get_data(as_text=True))
        self.assertEqual(len(r.json["warnings"]), 11)

    def test_bad_input(self):
        bad = [
            {}, {**EXAMPLE, "extra": 1},
            {**EXAMPLE, "Launch Year": "2020"},
            {**EXAMPLE, "Launch Year": 1940},
            {**EXAMPLE, "Launch Year": 2020.5},
            {**EXAMPLE, "Launch Mass (kg.)": -1},
            {**EXAMPLE, "Launch Mass (kg.)": True},
            {**EXAMPLE, "Users": "not-a-category"},
        ]
        for x in bad:
            self.assertEqual(self.c.post("/api/predict", json=x).status_code, 400, x)
        self.assertEqual(self.c.post("/api/predict", data=b"x"*17000, content_type="application/json").status_code, 413)

if __name__ == "__main__":
    unittest.main()
