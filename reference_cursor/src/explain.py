"""Ek SMS ki LR explanation. Model dobara fit nahi hota."""

import pandas as pd

from src.preprocess import clean_text


def explain_message(text, model, top_n=8):
    """Word token ka contribution = coefficient x TF-IDF. clean_text() use hota hai."""
    cleaned = clean_text(text)
    frame = pd.DataFrame({"TEXT": [text]})
    word_pipe = model.named_steps["features"].named_transformers_["word"]
    vector = word_pipe.transform(frame["TEXT"])
    clf = model.named_steps["clf"]
    predicted = str(model.predict(frame)[0])
    class_index = list(clf.classes_).index(predicted)
    names = word_pipe.named_steps["tfidf"].get_feature_names_out()
    coef = clf.coef_[class_index, : len(names)]
    row = vector.tocsr()
    items = []
    for index, tfidf in zip(row.indices, row.data):
        items.append(
            {
                "token": str(names[index]),
                "tfidf": round(float(tfidf), 4),
                "contribution": round(float(coef[index] * tfidf), 4),
            }
        )
    items.sort(key=lambda item: item["contribution"], reverse=True)
    top = [item for item in items if item["contribution"] > 0][:top_n]
    return {
        "cleaned": cleaned,
        "predicted": predicted,
        "contributions": items,
        "top_suspicious": top,
    }
