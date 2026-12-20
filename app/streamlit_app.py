"""Plan B: wahi Logistic Regression api_model, bina FastAPI."""
import sys
from pathlib import Path

import joblib
import streamlit as st

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from api.main import detect_flags, explanation_items, pd_frame

MODEL_PATH = ROOT / "reference_cursor" / "models" / "api_model.joblib"


@st.cache_resource
def load_model():
    return joblib.load(MODEL_PATH)


st.set_page_config(page_title="SMS Smishing Detector", layout="centered")
st.title("SMS Smishing Detector")
st.caption("Plan B. Demo model: Logistic Regression (api_model.joblib).")

text = st.text_area("SMS", max_chars=1000, height=140, placeholder="Paste an SMS")
if st.button("Analyze", type="primary"):
    if not text.strip():
        st.error("text khali nahi ho sakta")
    elif len(text) > 1000:
        st.error("text 1000 characters se lamba hai")
    else:
        model = load_model()
        scores = model.predict_proba(pd_frame(text))[0]
        probabilities = {str(label): round(float(score), 4) for label, score in zip(model.classes_, scores)}
        label = max(probabilities, key=probabilities.get)
        st.subheader(label)
        st.write(f"Confidence: {probabilities[label]}")
        st.json({"probabilities": probabilities, "flags": detect_flags(text)})
        for item in explanation_items(text, model):
            where = item["matched_text"] or "—"
            st.write(f"{item['token']} · {item['weight']} · {where} · {item['start']}:{item['end']}")
