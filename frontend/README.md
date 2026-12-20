# Wiremark frontend

From `frontend/`:

```powershell
npm install
npm run dev
```

API must already be up from the project root:

```powershell
.\venv\Scripts\Activate.ps1
uvicorn api.main:app --reload
```

Open http://127.0.0.1:5173 . API URL is `VITE_API_URL` in `.env` (see `.env.example`).

Plan B, from the project root:

```powershell
.\venv\Scripts\Activate.ps1
streamlit run app/streamlit_app.py
```
