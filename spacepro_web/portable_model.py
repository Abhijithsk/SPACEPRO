"""Evaluate the original SPACEPRO LightGBM trees exported as inert JSON data.

This inference implementation uses the Python standard library only.
No pickle loading, scikit-learn, NumPy, pandas or LightGBM imports.
"""
import json
import math
from pathlib import Path


class PortableOrbitModel:
    def __init__(self, path):
        self.data = json.loads(Path(path).read_text(encoding="utf-8"))
        d = self.data
        if d["format"] != "spacepro-lightgbm-v1":
            raise ValueError("Unsupported model format.")
        self.cats = d["cats"]
        self.nums = d["nums"]
        self.classes = d["classes"]
        self.weights = d["weights"]
        self.options = d["options"]
        self.features = d["feature_count"]
        self.trees = d["trees"]
        if len(self.classes) != len(self.weights) or len(self.trees) % len(self.classes):
            raise ValueError("Invalid class or tree count.")

    def transform(self, row):
        vector = [0.0] * self.features
        for col in self.cats:
            for idx in self.data["category_active"][col][row[col]]:
                vector[idx] = 1.0
        for col in self.nums:
            stats = self.data["numeric_stats"][col]
            x = stats["median"] if row[col] is None else float(row[col])
            vector[stats["index"]] = (x - stats["mean"]) / stats["scale"]
        return vector

    @staticmethod
    def _leaf(tree, vector):
        while isinstance(tree, list):
            index, threshold, default_left, zero_missing, left, right = tree
            value = vector[index]
            go_left = default_left if math.isnan(value) or (zero_missing and abs(value) <= 1e-35) else value <= threshold
            tree = left if go_left else right
        return float(tree)

    def predict(self, row):
        vector = self.transform(row)
        n = len(self.classes)
        margins = [0.0] * n
        for i, tree in enumerate(self.trees):
            margins[i % n] += self._leaf(tree, vector)
        maximum = max(margins)
        exps = [math.exp(x - maximum) for x in margins]
        total = sum(exps)
        raw = [x / total for x in exps]
        weighted = [x * w for x, w in zip(raw, self.weights)]
        weight_sum = sum(weighted)
        scores = [x / weight_sum for x in weighted]
        orbit = self.classes[max(range(n), key=weighted.__getitem__)]
        return orbit, dict(zip(self.classes, raw)), dict(zip(self.classes, scores))
