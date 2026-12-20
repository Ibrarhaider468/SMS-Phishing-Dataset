import re

from sklearn.base import BaseEstimator, TransformerMixin

# URL, email, phone, number ko token se badalna hai taake raw string vectorizer mein na jaye
# dataset mein kabhi http:/ ek hi slash ke sath aata hai
URL_RE = re.compile(r"(https?:/+\S+|www\.\S+)", re.IGNORECASE)
EMAIL_RE = re.compile(r"\b[\w.+-]+@[\w.-]+\.[a-z]{2,}\b", re.IGNORECASE)
PHONE_RE = re.compile(r"\+?\d[\d\-\s()]{6,}\d")
NUM_RE = re.compile(r"\d+")

_STOPS = None
_STEMMER = None


def _stopwords():
    global _STOPS
    if _STOPS is None:
        import nltk
        from nltk.corpus import stopwords

        try:
            words = stopwords.words("english")
        except LookupError:
            nltk.download("stopwords", quiet=True)
            words = stopwords.words("english")
        _STOPS = set(words)
    return _STOPS


def _stemmer():
    global _STEMMER
    if _STEMMER is None:
        from nltk.stem import PorterStemmer

        _STEMMER = PorterStemmer()
    return _STEMMER


def clean_text(text, remove_stopwords=False, stem=False, keep_num_token=True):
    """Lowercase, URL/email/phone/number tokens, ajeeb characters aur extra spaces hatao."""
    text = "" if text is None else str(text)
    text = text.lower()
    text = URL_RE.sub(" url ", text)
    text = EMAIL_RE.sub(" email ", text)
    text = PHONE_RE.sub(" phone ", text)
    text = NUM_RE.sub(" num " if keep_num_token else " ", text)
    text = re.sub(r"[^a-z\s]", " ", text)
    text = re.sub(r"\s+", " ", text).strip()
    if not (remove_stopwords or stem):
        return text
    tokens = text.split()
    if remove_stopwords:
        stops = _stopwords()
        tokens = [tok for tok in tokens if tok not in stops]
    if stem:
        stemmer = _stemmer()
        tokens = [stemmer.stem(tok) for tok in tokens]
    return " ".join(tokens)


def _as_text(values):
    if hasattr(values, "iloc") and getattr(values, "ndim", 1) == 2:
        values = values.iloc[:, 0]
    elif hasattr(values, "ndim") and not hasattr(values, "iloc") and values.ndim == 2:
        values = values[:, 0]
    return ["" if v is None else str(v) for v in list(values)]


class CleanText(BaseEstimator, TransformerMixin):
    def __init__(self, remove_stopwords=False, stem=False, keep_num_token=True):
        self.remove_stopwords = remove_stopwords
        self.stem = stem
        self.keep_num_token = keep_num_token

    def fit(self, X, y=None):
        return self

    def transform(self, X):
        return [
            clean_text(
                text,
                remove_stopwords=self.remove_stopwords,
                stem=self.stem,
                keep_num_token=self.keep_num_token,
            )
            for text in _as_text(X)
        ]
