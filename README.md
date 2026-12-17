# SPACEPRO: Space & Satellite Analytics, predicting a satellite's orbit class

**Team:** Abhijith S Kurup (Team Lead and Modelling Lead), Sandhiya Sivanandan (Data Lead), Prithvi Vinayak P (Analysis Lead)

**Dataset:** UCS Satellite Database, snapshot of 1 May 2022 (Union of Concerned Scientists, ucs.org/resources/satellite-database). Copy used from github.com/akhilrao/orbital-ownership-data.

**Problem:** the number of satellites in orbit is rising fast, and most go into low Earth orbit. We clean the data, explore who launches what and where, and predict a satellite's **orbit class (LEO, MEO, GEO, elliptical)** from its launch and mission features only.

**Leakage rule:** perigee, apogee, period, eccentricity, inclination and type of orbit define the orbit, so they are not inputs for the main model.

**Evaluation rule:** constellations such as Starlink contain thousands of near-identical rows, so a random split is too optimistic. Models are scored on a random split, on operator-grouped splits (unseen operators, repeated) and on a time split.

## Repository layout

```
notebooks/
  01_data_cleaning.ipynb             Data Lead      cleaning, constellation features, outliers, Kepler check
  02_analysis_eda_segmentation.ipynb Analysis Lead  EDA, k-means segments, four anomaly detectors
  03_modelling.ipynb                 Modelling Lead orbit-class model, tuning, thresholds, SHAP, users model
src/config.py                        shared paths and random seed
data/raw/                            original UCS CSV (read only)
data/processed/                      satellites_clean.csv  <- hand-off from 01 to 02 and 03
models/                              orbit_model.joblib    <- saved model for the Streamlit app
```

Run order: **01 → 02 and 03** (02 and 03 are independent of each other). See `CONTRIBUTING.md` for the branch and merge workflow and `data/README.md` for the column contract.

## Quick start

```bash
pip install -r requirements.txt
cd notebooks && jupyter lab
```
Run 01 first (about 1 minute). 03 takes roughly 10 to 15 minutes, mostly tuning and repeated cross-validation.

## Conclusions (from the full run)

- **Dataset:** 5,467 satellites, 30 columns, mixed numeric/categorical/date/identifier columns, heavy missing values and outliers. A physics check (Kepler's third law) flags a few hundred inconsistent period values.
- **Final model:** class-weighted LightGBM with constellation features, Optuna tuning and per-class thresholds. On unseen operators it reaches about 94% accuracy and a macro-F1 of roughly 0.67 averaged over three operator partitions, against about 0.60 for the untuned model. Fold-to-fold spread is about 0.1, so quote the mean, not one split.
- **Honest limits:** a random split inflates the scores (constellation siblings), the 2020 to 2022 test years are almost all LEO, and MEO (140) and elliptical (60) have too few examples for stable scores.
- **What drives the prediction (SHAP):** launch mass, the size of the launch batch (constellation launches), expected lifetime, launch year and being a communications satellite.
- **Unsupervised:** four satellite segments (small LEO, large LEO, GEO and MEO/elliptical) and a shortlist of unusual satellites that several detectors agree on.

**Next steps:** add newer UCS releases for current counts and a larger second catalogue for debris, and test whether the thresholds hold on future data.
