from fastapi.testclient import TestClient

from api.main import app

HAM = "Ok see you at home later tonight"
SPAM = "FREE ringtone reply WIN to 88039 now"
SMISHING = "Urgent your account is blocked. Verify now and call 09061743386"


def test_health():
    with TestClient(app) as client:
        response = client.get("/health")
        assert response.status_code == 200
        body = response.json()
        assert body["status"] == "ok"
        assert body["model"]["name"] == "LogisticRegression"
        assert body["model"]["version_note"]


def test_valid_predict():
    with TestClient(app) as client:
        response = client.post("/predict", json={"text": HAM})
        assert response.status_code == 200
        body = response.json()
        assert set(body) == {
            "label",
            "confidence",
            "probabilities",
            "flags",
            "explanation",
            "language_warning",
            "warning_text",
        }
        assert set(body["probabilities"]) == {"ham", "spam", "smishing"}
        assert set(body["flags"]) == {"url", "email", "phone"}


def test_empty_text():
    with TestClient(app) as client:
        for text in ["", "   "]:
            response = client.post("/predict", json={"text": text})
            assert response.status_code == 422
            assert response.json()["detail"] == "text khali nahi ho sakta"


def test_long_text():
    with TestClient(app) as client:
        response = client.post("/predict", json={"text": "a" * 1001})
        assert response.status_code == 422
        assert response.json()["detail"] == "text 1000 characters se lamba hai"


def test_three_classes():
    with TestClient(app) as client:
        expected = {HAM: "ham", SPAM: "spam", SMISHING: "smishing"}
        for text, label in expected.items():
            response = client.post("/predict", json={"text": text})
            assert response.status_code == 200
            assert response.json()["label"] == label


def test_offsets_match_original():
    text = "Please verify http://bit.ly/secure and call 09061743386"
    with TestClient(app) as client:
        response = client.post("/predict", json={"text": text})
        assert response.status_code == 200
        explanation = response.json()["explanation"]
        mapped = [item for item in explanation if item["start"] is not None]
        assert mapped
        for item in explanation:
            if item["start"] is None:
                assert item["end"] is None
                assert item["matched_text"] == ""
            else:
                assert text[item["start"] : item["end"]] == item["matched_text"]
        assert any(item["token"] == "url" and item["matched_text"] == "http://bit.ly/secure" for item in explanation)
        assert any(item["matched_text"] == "09061743386" for item in explanation)


def test_language_warning_english():
    with TestClient(app) as client:
        response = client.post("/predict", json={"text": HAM})
        body = response.json()
        assert body["language_warning"] is False
        assert body["warning_text"] == ""


def test_language_warning_urdu():
    text = "آپ کا اکاؤنٹ بند ہو گیا ہے۔ ابھی تصدیق کریں ورنہ سروس بند رہے گی"
    with TestClient(app) as client:
        response = client.post("/predict", json={"text": text})
        assert response.status_code == 200
        body = response.json()
        assert body["language_warning"] is True
        assert body["warning_text"] == "Ye model sirf English SMS par train hua hai, nataij bharosemand nahi"
        assert body["label"] in {"ham", "spam", "smishing"}
