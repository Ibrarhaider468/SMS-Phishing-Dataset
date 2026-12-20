# SMS Smishing Detector

An SMS is one of three things: ordinary (ham), an unwanted offer (spam), or a message that tries to steal money or credentials (smishing). This desk trains those three classes, explains the tokens, and shows the result in a browser.

The live demo uses a tuned logistic regression. The best test score belongs to multinomial naive Bayes. Both numbers below are from the same held-out test split.

## Dataset

Local file: `data/Dataset_5971.csv` (5,971 rows; columns `LABEL`, `TEXT`, `URL`, `EMAIL`, `PHONE`).

Cleaning lowercases the label, turns URL/EMAIL/PHONE into 0/1, and drops duplicate rows before any split. The clean file has 5,952 messages: ham 4,834, smishing 629, spam 489. Stratified 80/20 split (`random_state=42`): train 4,761, test 1,191. The test file is not used to choose the model.

Source: [dataset source placeholder]

## Method

Clean → TF-IDF → model → explain.

1. **Clean.** Lowercase. Links, emails, phone numbers, and leftover digits become the tokens `url`, `email`, `phone`, and `num`.
2. **TF-IDF.** Word n-grams (1, 2) and character n-grams (2, 5). No stop-word list. No stemming. Hand-made counts and the URL/EMAIL/PHONE flags stayed out of the default; a variant with them did not clearly beat text alone.
3. **Models.** Four classifiers, `class_weight='balanced'` where the model allows it (naive Bayes has no class weight). Chosen on train cross-validation only. Tuned with a small grid on `C` / `alpha` / tree size and on TF-IDF `min_df` and `max_features`.
4. **Explain.** For the demo model, a token’s share is its coefficient times its TF-IDF value. `url` and `phone` are mapped back onto the original characters so the page can highlight them.

## Results

Primary metric is macro F1. CV is 5-fold on the train set. Test is the 1,191-message holdout, scored once.

| Model | CV macro F1 | Test accuracy | Test macro F1 | Ham F1 | Spam F1 | Smishing F1 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Logistic Regression (demo) | 0.876 | 0.965 | 0.897 | 0.991 | 0.814 | 0.885 |
| Linear SVC | 0.881 | 0.966 | 0.891 | 0.995 | 0.811 | 0.866 |
| Multinomial NB (best test) | 0.882 | 0.973 | 0.916 | 0.995 | 0.848 | 0.904 |
| Random Forest | 0.866 | 0.958 | 0.871 | 0.990 | 0.785 | 0.838 |

Full figures are in `reference_cursor/reports/metrics.json`. Test macro F1 is a bit higher than CV for every model, so this split does not show overfitting.

Naive Bayes confusion matrix (rows true ham / spam / smishing, columns the same order):

![Multinomial NB confusion matrix](reference_cursor/reports/figures/cm_multinomialnb.png)

The other three matrices are `cm_logisticregression.png`, `cm_linearsvc.png`, and `cm_randomforest.png` in the same folder.

Accuracy is 0.973 and macro F1 is 0.916 on naive Bayes. The gap is about 0.06 because ham is most of the data, so accuracy is carried by messages the model almost always gets right. Macro F1 gives spam and smishing the same vote as ham. That is the number this project stands on.

## Limitations

- Spam and smishing are the pair the models mix up. Offers and threats share words like claim, prize, and call.
- The test set is 1,191 messages. A high ham F1 is not a promise about a new scam.
- Two texts appear in both train and test with different labels (one spam, one smishing). Those are data errors.
- The cleaner and the vocabulary assume English SMS. If more than 30% of the characters are non-ASCII letters (Urdu, Arabic, or Hindi script), the API sets `language_warning`. Roman Urdu is Latin letters, so that check does not catch it.
- This is a student exhibition. It does not sit on a phone and it does not send messages anywhere.

## Architecture

```mermaid
flowchart LR
  sms[SMS in the browser] --> ui[React frontend]
  ui -->|POST /predict| api[FastAPI]
  api --> clean[clean_text]
  clean --> tfidf[Word and char TF-IDF]
  tfidf --> lr[Logistic Regression]
  lr --> explain[Token weights and offsets]
  explain --> ui
  metrics[reports/metrics.json] --> ui
```

Plan B skips the API and loads `reference_cursor/models/api_model.joblib` inside Streamlit.

## Run

PowerShell, from the project root. Copy `frontend/.env.example` to `frontend/.env` if that file is missing. `.env` stays gitignored. The example URL is `VITE_API_URL=http://127.0.0.1:8000`.

```powershell
.\setup_check.ps1
.\run_dev.ps1
```

`run_dev.ps1` opens the API and the frontend, and Ctrl+C stops both. Then open http://127.0.0.1:5173 .

One process at a time:

```powershell
.\venv\Scripts\Activate.ps1
uvicorn api.main:app --reload
```

```powershell
cd frontend
npm install
npm run dev
```

```powershell
.\venv\Scripts\Activate.ps1
streamlit run app/streamlit_app.py
```

First-time setup:

```powershell
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
python -m ipykernel install --user --name sms-smishing --display-name "Python (sms-smishing)"
```

Demo-day notes, including what to do with no internet: `DEPLOY_NOTES.md`. Nothing here is deployed.

## Folder structure

```
data/                  raw CSV and processed train/test
reference_cursor/      notebooks, src, models, reports
api/                   FastAPI app and pytest
frontend/              Vite + React demo
app/streamlit_app.py   local fallback, same joblib
run_dev.ps1            API and frontend together
setup_check.ps1        python, node, venv, model, data
```

`my_version/` is left empty on purpose.

## Team

| Role | Name |
| --- | --- |
| Data and cleaning | [name placeholder] |
| Features and training | [name placeholder] |
| Evaluation and errors | [name placeholder] |
| API | [name placeholder] |
| Frontend | [name placeholder] |
| Demo and write-up | [name placeholder] |

## Screenshots

[screenshot placeholder: hero]

[screenshot placeholder: live demo with a highlighted smishing SMS]

[screenshot placeholder: model performance and confusion matrix]

## References

[dataset citation placeholder]

[paper citation placeholder]
