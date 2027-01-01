# SPACEPRO — final motion website

This standalone web application preserves the earlier motion site's HTML/CSS/JavaScript, animated orbital visualizer, cursor effects, catalogue filters, segmentation, detector analysis and model comparison. It adds a real prediction API and the final notebook's evaluation figures.

## Where to place it on Windows

Extract the ZIP into `C:\dev\SPACEPRO` so there is a **new** folder `C:\dev\SPACEPRO\spacepro_web`. Do not overwrite your existing Streamlit `app.py`, notebooks, or root models folder. The portable app contains a private copy of the exact model for hosting. Open the original project folder in VS Code.

This edition uses Flask, not Streamlit, so HTML/JS motions and server-side ML can run together.
If you merely double-click `public/index.html`, the analytics and animation work but actual prediction is not available; the Flask server is necessary.

## Local run (when an approved, compatible Python installation is available)

The original model card records Python 3.13.5, scikit-learn 1.6.1 and LightGBM 4.7.0.
The bundled requirements and model were smoke-tested on Python 3.12 with the exact scikit-learn and LightGBM versions. Use a matching Python 3.12 or 3.13 installation, not the problematic 3.15 environment.

In the VS Code PowerShell terminal:

```powershell
cd C:\dev\SPACEPRO\spacepro_web
python --version
python -m pip install -r requirements.txt
python -m unittest -v test_web
python web_app.py
```

Open http://127.0.0.1:8000/ in your browser. Keep the terminal running, Ctrl+C stops it. These commands use whichever approved Python interpreter `python` resolves to. If package installation or import is blocked by your Windows application-control policy, do not disable security protections; ask the device administrator for approved software installation. The app can also be tested on the project's authorized hosting environment.

## Deploy on PythonAnywhere

1. Sign in to the PythonAnywhere account approved for the project.
2. Open the **Files** tab and upload the ZIP into your home directory. Open a Bash console.
3. Run:

```bash
cd ~
unzip SPACEPRO_final_web.zip
cd ~/spacepro_web
python3.12 -m venv ~/.virtualenvs/spacepro
source ~/.virtualenvs/spacepro/bin/activate
python -m pip install -r requirements.txt
python -m unittest -v test_web
```

If your account offers a different supported system image, use an available compatible Python version (3.12 or 3.13), and choose the same version when creating the web app. Confirm tests pass before deploying. The actual hosting account has not been tested. If an existing `~/spacepro_web` folder is present, back it up before extracting.

4. In **Web**, create a web app (Manual configuration, matching Python version), or configure the existing project web app. Set virtualenv to `/home/YOUR_USERNAME/.virtualenvs/spacepro`, and source/working directory to `/home/YOUR_USERNAME/spacepro_web`.
5. Edit the WSGI configuration file. Back up the old contents if replacing an existing project site. Replace `YOUR_USERNAME` with your real PythonAnywhere username:

```python
import sys
path = '/home/YOUR_USERNAME/spacepro_web'
if path not in sys.path:
    sys.path.insert(0, path)
from web_app import app as application
```

6. If the previous project used a static mapping for URL `/`, remove that obsolete mapping so Flask can handle `/api/health` and `/api/predict`. Do not expose the project root or the models folder using a static files mapping. Flask handles the public assets itself.
7. Click **Reload**. Open your assigned website URL, check `/api/health` returns `"ready": true`, then go to the Prediction section and press **Load example** and **Predict orbit class**. Expected class for the bundled example: LEO. Check the Web error log if the model status is unavailable.

Official setup reference: https://help.pythonanywhere.com/pages/Flask/

## How predictions work

The trusted project model file is a joblib dictionary containing the fitted preprocessing pipeline, LightGBM model, exact class weights, categories and defaults. The API checks its SHA-256 and training library versions, validates 11 features, constructs a one-row DataFrame, obtains model probabilities, multiplies each by the exported class weight and chooses the maximum. Normalized weighted scores are shown alongside the class (not calibrated certainty). Nothing retrains at request time. Unspecified numeric/categorical inputs are imputed by the saved pipeline. The exported result includes both raw probabilities and weighted scores. The browser never downloads the model. Never replace the joblib file with an untrusted file; pickle-based formats can execute code. For a future approved retrained model, verify the digest, update the hash, matching packages, schema, and public data before deploying.

## Provenance and limitations

- Final model and report: supplied GitHub archive at commit b439791cbb3222e60bf6682579cfc7a2d42d434e (30 December 2026).
- Model card: 5,463 labelled satellites, 623 operators; LightGBM weighted mean macro-F1 0.6296 and rounded mean validation accuracy 0.930.
- Public data: 5,466 cleaned catalogue entries; 5,127 clustering-eligible; 67 ensemble flags. Earlier saved dashboard analysis was derived from the identical cleaned dataset (normalized file checksum checked). The derived HDBSCAN counts may differ slightly from the original notebook due to library versions.
- Catalogue from May 2022. Orbit lab is an illustrative animation, not physical tracking or future position forecasting. Model predicts orbit **class**.
- Rare classes are uncertain. Partition-0 recall: LEO 97.6%, GEO 89.9%, MEO 39.3%, Elliptical 13.3%. Constellation-related features are computed from the catalogue and may be unavailable for truly new operators. One threshold weight hits the search-grid boundary in the notebook; this app uses the team's exported weights unchanged.
- The model can predict a class for a new operator, but 93% grouped validation accuracy is not a guarantee for new satellites.
- No database, passwords, API keys or personal inputs are needed. The web app has no persistent mission storage.
