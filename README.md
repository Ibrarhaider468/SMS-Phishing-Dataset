# SMS Smishing Detector

University ML exhibition project. SMS ko teen classes mein classify karta hai: ham, spam, smishing.

## Setup (PowerShell)

```powershell
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
python -m ipykernel install --user --name sms-smishing --display-name "Python (sms-smishing)"
```

Dataset: `data/Dataset_5971.csv` (columns: LABEL, TEXT, URL, EMAIL, PHONE).

ML code: `reference_cursor/`.
