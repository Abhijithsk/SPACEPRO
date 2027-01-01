# SPACEPRO portable inference update

This update is an additive patch to the previously delivered SPACEPRO_final_web.zip.
Stop the running Flask server, back up the existing web_app.py, and extract this
patch into the original SPACEPRO folder, replacing only the files present in this
patch. It does not contain or modify the website's public files, model_card.json,
orbit_model.joblib, notebooks, or project-level requirements.

The new server uses the original LightGBM classifier's exported 540 trees,
fitted categorical encoder, median imputation, standardization and exact
class weights. It does not load pickle/joblib, native ML libraries, or use a
network connection for predictions. The already functioning Flask installation
is still required. No operating-system application-control settings need changing.

## Windows PowerShell
From C:\dev\SPACEPRO\spacepro_web after applying the patch:

```powershell
python -m unittest -v test_web
python web_app.py
```

Then open http://127.0.0.1:8000/ and try Load example followed by Predict orbit class.
Check /api/health for ready:true and engine:portable-python.
If a device security policy blocks Flask or Python itself, seek help from the
device administrator rather than modifying security settings.

## Verification
The complete original pipeline was compared to portable inference on 6,463
catalogue rows accepted by the model's category schema and 1,002 example/randomized
profiles, including missing data: 6,465 total. All predicted labels matched and
maximum absolute difference of probability/normalized weighted score was
2.220446049250313e-16. This is implementation parity, not model accuracy or
new independent validation. A subset of 22 reference fixtures is included for
runtime smoke tests. The original trained model's generalization limitations apply.

The portable JSON is a data-only export tied to the original artifact SHA-256.
A future retrained artifact must be exported and validated again. Do not substitute
a new incompatible file. For original training, continue to use the project's
existing ML environment and model files. For PythonAnywhere serving, the updated
website uses only Flask and Python; no inference ML library installation is needed.
