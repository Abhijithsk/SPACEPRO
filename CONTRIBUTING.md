# How we work together

## Ownership (one notebook, one owner, so merges stay clean)

| Role | Person | Notebook | Branch |
|---|---|---|---|
| Data Lead | Sandhiya Sivanandan | `notebooks/01_data_cleaning.ipynb` + `data/` | `data/cleaning` |
| Analysis Lead | Prithvi Vinayak P | `notebooks/02_analysis_eda_segmentation.ipynb` | `analysis/eda` |
| Modelling Lead + Team Lead | Abhijith S Kurup | `notebooks/03_modelling.ipynb` + `models/` + `src/` | `modelling/model` |

Only touch your own notebook. Need a change in someone else's? Open an issue or comment on their PR. Two people editing the same `.ipynb` is the one thing that causes ugly merge conflicts, because notebooks are JSON.

## Order of merging

```
raw CSV ──► 01 data  ──► satellites_clean.csv ──┬──► 02 analysis
                                                └──► 03 modelling ──► orbit_model.joblib
```

1. **Data Lead merges first.** Notebooks 02 and 03 cannot run until `data/processed/satellites_clean.csv` is on `main`.
2. Analysis and Modelling leads then `git pull origin main` into their branch and run their notebook.
3. Each PR is reviewed by a teammate and squash-merged into `main`. Nobody pushes straight to `main`.

## Daily flow

```bash
git clone <repo-url> && cd SPACEPRO
python -m venv .venv && source .venv/bin/activate      # Windows: .venv\Scripts\activate
pip install -r requirements.txt

git checkout <your-branch>          # see table above
jupyter lab                         # open notebooks/ and work there (run from the notebooks folder)

git pull origin main                # before you start, and before you open a PR
git add notebooks/<your-notebook>.ipynb
git commit -m "Short message saying what changed"
git push -u origin <your-branch>    # then open a Pull Request into main on GitHub
```

If your branch is behind `main`: `git pull origin main`. If a conflict appears in a notebook you do not own, take main's version (`git checkout --theirs`) and tell the owner.

## Rules

- **Restart & Run All** before every commit, so the saved outputs match the code.
- Paths and the random seed come from `src/config.py`. No absolute paths.
- Do not use `Perigee`, `Apogee`, `Period`, `Eccentricity`, `Inclination` or `Type of Orbit` as inputs to the orbit-class model.
- Changing a column in notebook 01 means updating `data/README.md` and telling the others in the PR.
- Short, specific commit messages. Branch names as in the table; extra branches as `<area>/<short-topic>`.
