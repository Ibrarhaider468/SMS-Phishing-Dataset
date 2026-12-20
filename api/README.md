# SMS API

Logistic Regression model (`reference_cursor/models/api_model.joblib`) SMS ko ham, spam, ya smishing batata hai.

## Run (PowerShell)

Project root se:

```powershell
.\venv\Scripts\Activate.ps1
uvicorn api.main:app --reload
```

Docs: http://127.0.0.1:8000/docs

## Tests

```powershell
.\venv\Scripts\python.exe -m pytest api/test_api.py
```
