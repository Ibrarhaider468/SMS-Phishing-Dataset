import json
import logging
import re
import sys
from contextlib import asynccontextmanager
from pathlib import Path

import joblib
from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel, field_validator

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "reference_cursor"))

from src.explain import explain_message
from src.preprocess import EMAIL_RE, NUM_RE, PHONE_RE, URL_RE

logger = logging.getLogger("sms_api")
MODEL_PATH = ROOT / "reference_cursor" / "models" / "api_model.joblib"
METRICS_PATH = ROOT / "reference_cursor" / "reports" / "metrics.json"
FEATURES_PATH = ROOT / "reference_cursor" / "reports" / "top_features.json"
TEST_PATH = ROOT / "data" / "processed" / "test.csv"
PLACEHOLDERS = {"url", "email", "phone", "num"}


class PredictIn(BaseModel):
    text: str

    @field_validator("text")
    @classmethod
    def check_text(cls, value: str) -> str:
        if len(value) > 1000:
            raise ValueError("text 1000 characters se lamba hai")
        if not value.strip():
            raise ValueError("text khali nahi ho sakta")
        return value


class TokenOut(BaseModel):
    token: str
    weight: float
    matched_text: str
    start: int | None
    end: int | None


class PredictOut(BaseModel):
    label: str
    confidence: float
    probabilities: dict[str, float]
    flags: dict[str, int]
    explanation: list[TokenOut]
    language_warning: bool
    warning_text: str


WARNING_TEXT = "Ye model sirf English SMS par train hua hai, nataij bharosemand nahi"


def language_fields(text: str) -> tuple[bool, str]:
    # non-ASCII letters (Urdu/Arabic/Hindi). Roman Urdu Latin mein hota hai, is se nahi pakda jata.
    letters = sum(1 for char in text if char.isalpha() and ord(char) > 127)
    warn = len(text) > 0 and (letters / len(text)) > 0.30
    return warn, WARNING_TEXT if warn else ""


def _occupied(spans: list[tuple[int, int]], start: int, end: int) -> bool:
    return any(not (end <= left or start >= right) for left, right in spans)


def _collect_spans(text: str) -> dict[str, list[tuple[int, int, str]]]:
    # clean_text jaisa order: pehle url, phir email, phone, baqi numbers
    found: dict[str, list[tuple[int, int, str]]] = {key: [] for key in PLACEHOLDERS}
    taken: list[tuple[int, int]] = []
    for kind, pattern in (("url", URL_RE), ("email", EMAIL_RE), ("phone", PHONE_RE), ("num", NUM_RE)):
        for match in pattern.finditer(text):
            if _occupied(taken, match.start(), match.end()):
                continue
            found[kind].append((match.start(), match.end(), match.group()))
            taken.append((match.start(), match.end()))
    return found


def _find_word(text: str, word: str, taken: list[tuple[int, int]]) -> tuple[int, int, str] | None:
    pattern = re.compile(rf"(?<![A-Za-z0-9]){re.escape(word)}(?![A-Za-z0-9])", re.IGNORECASE)
    for match in pattern.finditer(text):
        if not _occupied(taken, match.start(), match.end()):
            return match.start(), match.end(), match.group()
    return None


def _take_part(part: str, text: str, pools: dict, taken: list[tuple[int, int]]):
    if part in PLACEHOLDERS:
        while pools[part]:
            start, end, snippet = pools[part].pop(0)
            if not _occupied(taken, start, end):
                return start, end, snippet
        return None
    return _find_word(text, part, taken)


def map_token(token: str, text: str, pools: dict, taken: list[tuple[int, int]]) -> tuple[str, int | None, int | None]:
    pieces = []
    for part in token.split():
        found = _take_part(part, text, pools, taken)
        if found is None:
            return "", None, None
        if pieces and (found[0] < pieces[-1][1] or found[0] - pieces[-1][1] > 12):
            return "", None, None
        pieces.append(found)
    start = pieces[0][0]
    end = pieces[-1][1]
    taken.append((start, end))
    return text[start:end], start, end


def explanation_items(text: str, model) -> list[dict]:
    raw = explain_message(text, model, top_n=8)
    pools = _collect_spans(text)
    taken: list[tuple[int, int]] = []
    items = []
    for item in raw["top_suspicious"]:
        matched, start, end = map_token(item["token"], text, pools, taken)
        items.append(
            {
                "token": item["token"],
                "weight": item["contribution"],
                "matched_text": matched,
                "start": start,
                "end": end,
            }
        )
    return items


def detect_flags(text: str) -> dict[str, int]:
    return {
        "url": int(URL_RE.search(text) is not None),
        "email": int(EMAIL_RE.search(text) is not None),
        "phone": int(PHONE_RE.search(text) is not None),
    }


def _load_examples(model) -> list[dict]:
    import pandas as pd

    frame = pd.read_csv(TEST_PATH)
    wanted = {"ham": 3, "spam": 2, "smishing": 3}
    picked: list[dict] = []
    counts = {label: 0 for label in wanted}
    texts = frame["TEXT"].astype(str)
    labels = frame["LABEL"].astype(str)
    preds = model.predict(frame[["TEXT"]])
    for text, true_label, pred in zip(texts, labels, preds):
        if true_label not in wanted or str(pred) != true_label:
            continue
        if counts[true_label] >= wanted[true_label]:
            continue
        picked.append({"text": text, "true_label": true_label})
        counts[true_label] += 1
        if all(counts[label] >= wanted[label] for label in wanted):
            break
    return picked


@asynccontextmanager
async def lifespan(app: FastAPI):
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s %(message)s")
    app.state.model = joblib.load(MODEL_PATH)
    app.state.examples = _load_examples(app.state.model)
    logger.info("api model loaded")
    yield


app = FastAPI(title="SMS Smishing Detector", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.middleware("http")
async def log_request(request: Request, call_next):
    response = await call_next(request)
    logger.info("%s %s %s", request.method, request.url.path, response.status_code)
    return response


@app.exception_handler(RequestValidationError)
async def clean_validation_error(request: Request, exc: RequestValidationError):
    messages = []
    for error in exc.errors():
        message = str(error.get("msg", "invalid request"))
        if message.startswith("Value error, "):
            message = message.replace("Value error, ", "", 1)
        messages.append(message)
    detail = messages[0] if len(messages) == 1 else messages
    return JSONResponse(status_code=422, content={"detail": detail})


@app.get("/health")
def health():
    return {
        "status": "ok",
        "model": {
            "name": "LogisticRegression",
            "version_note": "Phase 5 tuned API model. Word TF-IDF (1,2) + char TF-IDF (2,5), class_weight balanced.",
        },
    }


@app.post("/predict", response_model=PredictOut)
def predict(body: PredictIn, request: Request):
    model = request.app.state.model
    frame_text = body.text
    probabilities = {
        str(label): round(float(score), 4)
        for label, score in zip(model.classes_, model.predict_proba(pd_frame(frame_text))[0])
    }
    label = max(probabilities, key=probabilities.get)
    warn, warning_text = language_fields(frame_text)
    logger.info("predict label=%s", label)
    return {
        "label": label,
        "confidence": probabilities[label],
        "probabilities": probabilities,
        "flags": detect_flags(frame_text),
        "explanation": explanation_items(frame_text, model),
        "language_warning": warn,
        "warning_text": warning_text,
    }


def pd_frame(text: str):
    import pandas as pd

    return pd.DataFrame({"TEXT": [text]})


@app.get("/metrics")
def metrics():
    return json.loads(METRICS_PATH.read_text(encoding="utf-8"))


@app.get("/top-features")
def top_features():
    return json.loads(FEATURES_PATH.read_text(encoding="utf-8"))


@app.get("/examples")
def examples(request: Request):
    return {"examples": request.app.state.examples}
