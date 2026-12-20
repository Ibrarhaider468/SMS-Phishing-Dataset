"""Split aur CV. Test file save hoti hai, model selection sirf train par."""

from pathlib import Path

import numpy as np
import pandas as pd
from imblearn.over_sampling import SMOTE
from imblearn.pipeline import Pipeline as ImbPipeline
from sklearn.ensemble import RandomForestClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import f1_score, make_scorer
from sklearn.model_selection import StratifiedKFold, cross_validate, train_test_split
from sklearn.naive_bayes import MultinomialNB
from sklearn.pipeline import Pipeline
from sklearn.svm import LinearSVC

from src.features import build_features

FEATURE_COLS = ["TEXT", "URL", "EMAIL", "PHONE"]
LABELS = ["ham", "spam", "smishing"]
MODEL_NAMES = ["LogisticRegression", "LinearSVC", "MultinomialNB", "RandomForest"]


def split_save(df, processed_dir):
    train, test = train_test_split(
        df, test_size=0.2, stratify=df["LABEL"], random_state=42
    )
    processed_dir = Path(processed_dir)
    processed_dir.mkdir(parents=True, exist_ok=True)
    train.to_csv(processed_dir / "train.csv", index=False)
    test.to_csv(processed_dir / "test.csv", index=False)
    print("train", len(train), train["LABEL"].value_counts().to_dict())
    print("test saved", len(test), test["LABEL"].value_counts().to_dict())
    return train.reset_index(drop=True)


def make_clf(name, imbalance):
    weight = "balanced" if imbalance == "balanced" else None
    if name == "LogisticRegression":
        return LogisticRegression(
            class_weight=weight, solver="saga", max_iter=2000, random_state=42
        )
    if name == "LinearSVC":
        return LinearSVC(class_weight=weight, dual="auto", max_iter=5000, random_state=42)
    if name == "MultinomialNB":
        # NB mein class_weight nahi hota
        return MultinomialNB()
    if name == "RandomForest":
        return RandomForestClassifier(
            n_estimators=100, class_weight=weight, random_state=42, n_jobs=-1
        )
    raise ValueError(name)


def make_pipeline(name, imbalance="none", use_hand=False, use_flags=False):
    # default: word (1,2) + char_wb (2,5), bina stopwords/stemming
    features = build_features(
        use_word=True,
        use_char=True,
        use_hand=use_hand,
        use_flags=use_flags,
        remove_stopwords=False,
        stem=False,
        scale_hand=name != "MultinomialNB",
    )
    steps = [("features", features)]
    if imbalance == "smote":
        # SMOTE pipeline ke andar hai, is liye sirf us fold ke train par chalta hai
        steps.append(("smote", SMOTE(random_state=42)))
        pipe_cls = ImbPipeline
    else:
        pipe_cls = Pipeline
    steps.append(("clf", make_clf(name, imbalance)))
    return pipe_cls(steps)


def _scoring():
    def one_class(label):
        def _fn(y_true, y_pred):
            return f1_score(y_true, y_pred, labels=[label], average="macro", zero_division=0)

        return make_scorer(_fn)

    return {
        "macro_f1": make_scorer(f1_score, average="macro", zero_division=0),
        "f1_ham": one_class("ham"),
        "f1_spam": one_class("spam"),
        "f1_smishing": one_class("smishing"),
    }


def cv_rows(specs, frame):
    X = frame[FEATURE_COLS]
    y = frame["LABEL"]
    cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)
    scoring = _scoring()
    rows = []
    for spec in specs:
        print("running", spec["label"], flush=True)
        scores = cross_validate(
            make_pipeline(**spec["kwargs"]),
            X,
            y,
            cv=cv,
            scoring=scoring,
            n_jobs=1,
            error_score="raise",
        )
        row = {"label": spec["label"]}
        for key in ["macro_f1", "f1_ham", "f1_spam", "f1_smishing"]:
            vals = scores[f"test_{key}"]
            row[f"{key}_mean"] = round(float(np.mean(vals)), 4)
            row[f"{key}_std"] = round(float(np.std(vals)), 4)
        row["fit_seconds_mean"] = round(float(np.mean(scores["fit_time"])), 2)
        row["fit_seconds_std"] = round(float(np.std(scores["fit_time"])), 2)
        rows.append(row)
    return pd.DataFrame(rows)


def format_table(frame):
    shown = frame.copy()
    for key in ["macro_f1", "f1_ham", "f1_spam", "f1_smishing"]:
        shown[key] = [
            f"{m:.3f} ± {s:.3f}"
            for m, s in zip(frame[f"{key}_mean"], frame[f"{key}_std"])
        ]
    shown["fit_seconds"] = [
        f"{m:.2f} ± {s:.2f}"
        for m, s in zip(frame["fit_seconds_mean"], frame["fit_seconds_std"])
    ]
    keep = ["label", "macro_f1", "f1_ham", "f1_spam", "f1_smishing", "fit_seconds"]
    return shown[keep]


def choose_imbalance(table):
    """Spam F1 se chuno. 0.005 ke andar ho to macro F1 se faisla."""
    work = table.set_index("label")
    spam = work["f1_spam_mean"]
    macro = work["macro_f1_mean"]
    close = spam[spam >= float(spam.max()) - 0.005]
    winner = macro.loc[close.index].idxmax() if len(close) > 1 else spam.idxmax()
    reason = (
        f"Spam F1 none {spam['none']:.3f}, balanced {spam['balanced']:.3f}, "
        f"SMOTE {spam['smote']:.3f}. "
        f"Macro F1 none {macro['none']:.3f}, balanced {macro['balanced']:.3f}, "
        f"SMOTE {macro['smote']:.3f}. Chuna: {winner}."
    )
    return winner, reason
