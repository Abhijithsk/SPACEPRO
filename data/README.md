# Data

| Path | Who writes it | What it is |
|---|---|---|
| `raw/UCS Satellite Database 2022-05-01.csv` | Data Lead (added once, never edited) | Original UCS snapshot, 1 May 2022. Source: ucs.org/resources/satellite-database, copy from github.com/akhilrao/orbital-ownership-data |
| `processed/satellites_clean.csv` | `notebooks/01_data_cleaning.ipynb` | Cleaned table, one row per satellite. **This is the contract** the other two notebooks read |
| `processed/kepler_suspect_records.csv` | `notebooks/01_data_cleaning.ipynb` | Records whose period differs from Kepler's third law by more than 5% |

## Columns of `satellites_clean.csv` that other notebooks rely on

`Name`, `Operator`, `Country of Operator/Owner` (rare countries grouped to "Other"), `Country (full)` (ungrouped, plots only), `Users`, `Purpose`, `Purpose Group`, `Class of Orbit` (the target, missing for a few rows), `Launch Site`, `Launch Vehicle`, `Launch Date`, `Launch Year`, `Launch Mass (kg.)`, `Expected Lifetime`, `Perigee (km)`, `Apogee (km)`, `Inclination (degrees)`, `Eccentricity`, `Period (minutes)`, `Batch Size`, `Operator Size`, `Name Stem Count`.

Notebook 01 ends with an assertion that checks this list. If you rename or drop a column, change that list, this file, and tell the other leads.

**Leakage:** `Perigee`, `Apogee`, `Period`, `Eccentricity`, `Inclination` and `Type of Orbit` define the orbit. They must not be inputs to the orbit-class model.
