# Demo day

Deployment nahi. Dono processes isi laptop par chalenge.

1. Internet ho ya na ho, pehle `.\setup_check.ps1` chalao. `node_modules` aur `venv` demo se ek din pehle install hon — us waqt net chahiye.
2. Hall mein `.\run_dev.ps1`. Browser: http://127.0.0.1:5173 . API docs: http://127.0.0.1:8000/docs . Model file local hai, predict ke liye net nahi chahiye.
3. Google Fonts na khulen to page Inter/Fraunces ke bajaye system font se chalega. Predict phir bhi chalega.
4. Live demo fail ho to backup recording dikhao. Windows: Win+Alt+R (Xbox Game Bar) se pehle se record karke file laptop par rakh lo. Doosra tareeqa: Streamlit `streamlit run app/streamlit_app.py` (API ke baghair, seedha `api_model.joblib`).
