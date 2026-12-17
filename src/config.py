"""Shared paths and constants. Every notebook imports from here so that
nobody hard-codes a path or a random seed in their own notebook."""
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]

RAW_CSV = ROOT / "data" / "raw" / "UCS Satellite Database 2022-05-01.csv"
CLEAN_CSV = ROOT / "data" / "processed" / "satellites_clean.csv"          # Data Lead -> Analysis + Modelling
KEPLER_SUSPECTS_CSV = ROOT / "data" / "processed" / "kepler_suspect_records.csv"
MODEL_PATH = ROOT / "models" / "orbit_model.joblib"                       # Modelling Lead -> app

RS = 42  # random seed used everywhere
