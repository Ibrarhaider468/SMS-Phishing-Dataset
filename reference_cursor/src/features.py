import re

import numpy as np
from sklearn.base import BaseEstimator, TransformerMixin
from sklearn.compose import ColumnTransformer
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler

from src.preprocess import CleanText

# Phase 2 ke words aur common scam words. Call/get jaise ham words yahan nahi.
SUSPICIOUS_WORDS = (
    "free",
    "claim",
    "prize",
    "win",
    "winner",
    "won",
    "urgent",
    "verify",
    "account",
    "bank",
    "otp",
    "password",
    "click",
    "cash",
    "award",
    "suspend",
    "limited",
    "congratulations",
)


def suspicious_count(text):
    tokens = re.findall(r"[a-z]+", str(text).lower())
    vocab = set(SUSPICIOUS_WORDS)
    return sum(tok in vocab for tok in tokens)


class HandCraftedFeatures(BaseEstimator, TransformerMixin):
    """Length, digits, uppercase ratio, special chars, suspicious-word count. Raw text par."""

    def fit(self, X, y=None):
        return self

    def transform(self, X):
        rows = []
        if hasattr(X, "iloc") and getattr(X, "ndim", 1) == 2:
            texts = X.iloc[:, 0].astype(str)
        elif hasattr(X, "ndim") and not hasattr(X, "iloc") and np.ndim(X) == 2:
            texts = np.asarray(X)[:, 0].astype(str)
        else:
            texts = np.asarray(X).astype(str).ravel()
        for text in texts:
            letters = sum(ch.isalpha() for ch in text)
            upper = sum(ch.isupper() for ch in text)
            rows.append(
                [
                    len(text),
                    sum(ch.isdigit() for ch in text),
                    (upper / letters) if letters else 0.0,
                    sum((not ch.isalnum()) and (not ch.isspace()) for ch in text),
                    suspicious_count(text),
                ]
            )
        return np.asarray(rows, dtype=float)


def _text_branch(remove_stopwords, stem, keep_num_token, ngram_range, analyzer):
    kwargs = {"ngram_range": ngram_range, "min_df": 2}
    if analyzer == "char_wb":
        kwargs["analyzer"] = "char_wb"
    return Pipeline(
        [
            (
                "clean",
                CleanText(
                    remove_stopwords=remove_stopwords,
                    stem=stem,
                    keep_num_token=keep_num_token,
                ),
            ),
            ("tfidf", TfidfVectorizer(**kwargs)),
        ]
    )


def build_features(
    use_word=True,
    use_char=True,
    use_hand=True,
    use_flags=True,
    use_phone=True,
    remove_stopwords=False,
    stem=False,
    keep_num_token=True,
    scale_hand=True,
):
    """Feature columns. Call karne par fit nahi hota."""
    transformers = []
    if use_word:
        transformers.append(
            (
                "word",
                _text_branch(remove_stopwords, stem, keep_num_token, (1, 2), "word"),
                "TEXT",
            )
        )
    if use_char:
        transformers.append(
            (
                "char",
                _text_branch(remove_stopwords, stem, keep_num_token, (2, 5), "char_wb"),
                "TEXT",
            )
        )
    if use_hand:
        # length aur digits ka scale TF-IDF se bara hai, scaler sirf isi branch par
        hand_steps = [("make", HandCraftedFeatures())]
        if scale_hand:
            hand_steps.append(("scale", StandardScaler()))
        transformers.append(("hand", Pipeline(hand_steps), "TEXT"))
    if use_flags:
        flag_cols = ["URL", "EMAIL", "PHONE"] if use_phone else ["URL", "EMAIL"]
        transformers.append(("flags", "passthrough", flag_cols))
    return ColumnTransformer(transformers, remainder="drop")


def build_pipeline(
    use_word=True,
    use_char=True,
    use_hand=True,
    use_flags=True,
    use_phone=True,
    remove_stopwords=False,
    stem=False,
    keep_num_token=True,
):
    """Poora feature + model pipeline. Call karne par fit nahi hota."""
    features = build_features(
        use_word=use_word,
        use_char=use_char,
        use_hand=use_hand,
        use_flags=use_flags,
        use_phone=use_phone,
        remove_stopwords=remove_stopwords,
        stem=stem,
        keep_num_token=keep_num_token,
    )
    model = LogisticRegression(
        class_weight="balanced",
        solver="saga",
        max_iter=2000,
        random_state=42,
    )
    return Pipeline([("features", features), ("clf", model)])
