# SMS Smishing Detector — documentation

Roman Urdu. Technical terms English. Numbers `reference_cursor/notebooks`, `src/`, aur `reports/` se hain. Koi paper ya DOI yahan nahi banaya gaya.

## 1. Project overview

Problem: ek SMS teen mein se ek hai. **Ham** ordinary message hai. **Spam** unwanted offer hai. **Smishing** wahi message hai jo paise ya account churane ki koshish kare (link, number, threat).

Raw file `data/Dataset_5971.csv`: shape `(5971, 5)`, columns `LABEL`, `TEXT`, `URL`, `EMAIL`, `PHONE`. Nulls 0. Label case mixed thi: ham 4844, Smishing 616, spam 466, Spam 23, smishing 22. Exact duplicate extras 17 the, aur un groups ke andar conflicting labels 0 the.

`LABEL` lowercase ke baad `drop_duplicates` ne **19 rows** hataeen. Is liye clean file **5952** rows hai, `data/processed/clean.csv`. Counts: **ham 4834, smishing 629, spam 489**. Share: ham 0.812, smishing 0.106, spam 0.082. Ham/spam ratio 9.89 hai, ham/smishing 7.69. Do texts jin ke labels alag the (ek spam, ek smishing) drop nahi kiye gaye. Wo data error hain, model error nahi.

Flags author scripts se bane the: URL `http/https` regex, EMAIL email regex, PHONE US-style 3-3-4 digits. CSV mein ye `yes`/`No` the. Project ne unhein 0/1 kiya. Raw flag counts: URL No 5764 / yes 207, EMAIL No 5952 / yes 19, PHONE No 5127 / yes 844.

Split `train_test_split`, `test_size=0.2`, `stratify=LABEL`, `random_state=42`. Train **4761** (ham 3867, smishing 503, spam 391). Test **1191** (ham 967, smishing 126, spam 98). Test phase 6 se pehle model choose karne ke liye use nahi hua.

Primary metric **macro F1** hai, saath per-class F1. Accuracy akeli kaafi nahi, kyunki ham ~81% hai.

## 2. Phases

### Phase 0 — setup

**Kya / kyun.** Folders, `venv`, `requirements.txt`, kernel name `sms-smishing`, `.gitignore`, git repo, branch `main`. ML code sirf `reference_cursor/` mein hai. `my_version/` khali rehta hai.

**Libraries.** Python venv, pip, git. Baad ke phases: pandas, scikit-learn, matplotlib, seaborn, wordcloud, nltk, imbalanced-learn, joblib, FastAPI, uvicorn, pytest, React/Vite.

**Output.** Repo chal sakta hai. Commit: `Phase 0: project setup`.

**Viva**

1. *Code kahan hai?* `reference_cursor/`. `my_version/` khali hai taake student copy alag rahe.
2. *Randomness?* `random_state=42`, stratified split aur stratified CV.
3. *Secret?* Koi token file mein nahi. API URL `frontend/.env` mein hai, example `.env.example` mein, `.env` gitignore par hai.

### Phase 1 — clean data

Notebook `01_data.ipynb`.

**Kya / kyun.** Pehle dekhna, phir lowercase, flags 0/1, duplicates hataana, **split se pehle**. Warna wahi SMS train aur test dono mein aa kar leakage kare.

**Functions.** `pandas.read_csv`, `str.lower`, `drop_duplicates`. Flag map yes/No → 1/0.

**Output ka matlab.** `(5952, 5)` aur upar wale counts. 17 exact duplicate groups ke andar label fight nahi thi. Alag se 2 texts hain jin ke labels spam aur smishing dono hain. Wo rakhe gaye.

**Viva**

1. *5952 kyun, 5971 kyun nahi?* Lowercase ke baad 19 duplicate rows hati thin.
2. *17 duplicates conflicting the?* Nahi. Un groups mein conflicting labels 0 the.
3. *Do conflicting texts kyun na delete kiye?* Dono labels dataset mein hain. Chupke drop karna data error chhupa deta.

### Phase 2 — EDA

Notebook `02_eda.ipynb`. Poori clean file par, sirf dekhne ke liye. TF-IDF yahan fit nahi hua.

**Kya.** Class bar, length boxplot, top 15 words (stopwords hata kar, dekhne ke liye), word clouds, flag percents. Figures `reports/figures/`.

**Numbers.** Ham median 53 characters (spam 143, smishing 146). Ham max 910, boxplot se outlier bahar. PHONE: smishing 82.4%, spam 63.4%, ham 0.1%. URL: spam 20.2%, smishing 15.9%, ham 0.2%. EMAIL teeno mein 2% se kam. Top words: ham get/know/good; spam free/txt/stop/tone; smishing call/claim/prize/urgent.

**Matlab.** Spam aur smishing lambi hain aur phone/URL zyada rakhte hain, lekin words bhi overlap karte hain. Is liye flags akeli kafi nahi.

**Viva**

1. *EDA par TF-IDF kyun nahi?* EDA explore hai. Vectorizer fit karna baad ke train par hota hai, leakage se bachne ke liye.
2. *Macro F1 yahin se kyun?* Ham 81.2% hai. Accuracy sirf ham predict karke bhi oonchi dikhegi.
3. *PHONE itna strong hai to model mein kyun nahi?* Phase 3 ne dekha ke text tokens ke baad flag almost kuch add nahi karta.

### Phase 3 — clean_text aur features

`src/preprocess.py`, `src/features.py`, notebook `03_features.ipynb`.

**clean_text.** Lowercase. `URL_RE` (`https?:/+\S+|www\.\S+`) → `url`. `EMAIL_RE` → `email`. `PHONE_RE` (`\+?\d[\d\-\s()]{6,}\d`) → `phone`. Baaqi digits `NUM_RE` → `num`. Phir sirf `a-z` aur spaces. Optional stopwords (nltk) aur Porter stem. Default dono band.

**Kyun ye order.** Dataset mein kabhi `http:/` ek slash ke sath aata hai, is liye URL regex `https?:/+` hai. Phone sirf US 3-3-4 nahi, is liye project wala pattern author script se thora bara hai.

**Experiment.** Sirf word TF-IDF. `word_default` macro F1 **0.8758**. Stopwords **0.8609** (delta **−0.0149**). Stem **0.8772** (delta **+0.0014**). `verify` stem par reh nahi jata (`verifi`). Is liye notebook ne likha: **Default: no stopwords, no stemming.**

**Features.** Word `TfidfVectorizer` ngram `(1, 2)`, `min_df=2`. Char `char_wb` ngram `(2, 5)`, `min_df=2`. Hand features: length, digit count, uppercase ratio, special-char count, suspicious-word count (`StandardScaler` ke sath). Flags URL/EMAIL/PHONE. `ColumnTransformer` + `Pipeline`. Phase 3 mein ye pipeline **fit nahi** hui thi, sirf CV ke andar.

**Ablation** (5-fold, LR, `class_weight='balanced'`): word 0.8758, **word+char 0.8811** (ham 0.9905, spam 0.7783, smishing 0.8745), all features 0.8700, all bina flags 0.8722, all bina phone 0.8697. Best **word+char**. PHONE flag text ke baad macro F1 nahi badhata.

**Viva**

1. *Stopwords kyun rakhe?* Hataane se macro F1 0.0149 gira. `verify` jese tokens smishing ke liye kaam ke hain.
2. *Stem kyun nahi, F1 thori si barhi thi?* Sirf +0.0014, aur Porter `verify` ko bigaar deta hai.
3. *Hand features aur flags kyun default se bahar?* word+char 0.8811, all features 0.8700. Zyada columns ne madad nahi ki.

### Phase 4 — models, sirf train

`src/train.py`, notebook `04_models.ipynb`. Test save hua aur chhor diya gaya.

**Imbalance, sirf LR, train CV.** Rule: spam F1, agar 0.005 ke andar hon to makro F1.

| | spam F1 | macro F1 | smishing F1 | fit |
| --- | ---: | ---: | ---: | ---: |
| none | 0.746 | 0.864 | 0.861 | 8.97 s |
| **balanced** | **0.766** | **0.874** | **0.867** | 11.27 s |
| SMOTE | 0.766 | 0.869 | 0.850 | 24.65 s |

SMOTE spam F1 balanced ke barabar hai (0.7662 vs 0.7661) lekin macro aur smishing kam hain, aur fit ~2× slow. **Chuna: `class_weight='balanced'`.** SMOTE `imblearn.pipeline.Pipeline` ke andar hai, sirf train/CV par. NB ke paas `class_weight` nahi hota.

**Char models, stratified 5-fold, macro F1 mean±std.** LogisticRegression 0.874±0.011 (spam 0.766, fit 11.79 s). **LinearSVC 0.875±0.018** (spam 0.772, fit 2.29 s) — is phase ka best. MultinomialNB 0.771 (spam 0.509) kyunki abhi `alpha=1` aur koi class weight nahi. RandomForest `n_estimators=100` 0.858 (spam 0.741, fit 7.06 s).

**Variant.** Best model (LinearSVC) + hand + flags: macro 0.877±0.010 vs text-only 0.875±0.018. Spam 0.7725 vs 0.7724. Farq fold noise ke andar hai, is liye default **word+char text** hi raha.

**Viva**

1. *SMOTE spam par barabar tha, phir balanced kyun?* Spam tie 0.005 ke andar tha. Macro 0.874 vs 0.869, smishing 0.867 vs 0.850, aur SMOTE slow tha.
2. *NB itna kam kyun?* Is CV mein alpha 1 aur imbalance handle nahi. Phase 5 mein alpha 0.1 ne ise best bana diya. Phase 4 ka number final nahi.
3. *Test kyun chhua hi nahi?* Selection test par karo to test “naya data” nahi rehta. Leakage ka ek roop hai.

### Phase 5 — tuning, sirf train

Notebook `05_tuning.ipynb`. `GridSearchCV`, `scoring=f1_macro`, `StratifiedKFold(5, shuffle=True, random_state=42)`.

**Hyperparameters (notebook ki lines).** `C`: chhota C zyada regularization. `alpha`: NB smoothing, bara alpha rare words ko kam weight. `n_estimators`: trees ki tadaad. `max_depth`: tree ki gehraai, `None` poori gehraai. `min_df`: word kam se kam itne SMS mein ho. `max_features`: vocabulary cap, `None` matlab koi cap nahi.

**Do TF-IDF settings**, word aur char dono par ek saath: `(min_df=2, max_features=None)` ya `(min_df=5, max_features=8000)`. Model grids chhote: LR/SVC `C` in {0.5, 1, 4}, NB `alpha` in {0.1, 1}, RF `n_estimators` {100, 200} × `max_depth` {None, 20}.

| Model | baseline macro F1 | tuned | best |
| --- | ---: | ---: | --- |
| MultinomialNB | 0.7705 | **0.8815** | alpha 0.1, min_df 2, max_features None |
| LinearSVC | 0.8747 | 0.8806 | C 0.5, min_df 5, max_features 8000 |
| LogisticRegression | 0.8741 | 0.8760 | C 0.5, min_df 2, max_features None |
| RandomForest | 0.8581 | 0.8664 | max_depth 20, n_estimators 200, min_df 2 |

Baseline row phase 4 ke numbers se milti hai, is liye NB ka jump real hai, bug nahi. Best reporting model **MultinomialNB**. Uske paas `predict_proba` hai, is phase mein extra `CalibratedClassifierCV` nahi lagaya. Save: `models/best_model.joblib` aur alag tuned files.

**Sanity, 5 naye messages, test nahi.** Do ham → ham 1.0. “FREE ringtone reply WIN to 88039 now” → spam 1.0. Do smishing templates → smishing 1.0. NB ki probability 1.0 baad mein overconfidence ki nishani hai.

**Viva**

1. *Best model phase 4 SVC tha, phase 5 NB kyun?* Alpha 1 se 0.1. Baseline 0.7705, tuned 0.8815. Grid ne wahi cheez badli jo phase 4 mein fixed thi.
2. *Test open kyun nahi?* Tuning bhi selection hai. Test phase 6 tak band raha.
3. *LinearSVC best hota to?* Notebook ka plan: train par hi calibration se probabilities. Hua nahi, kyunki best NB tha.

### Phase 6 — ek dafa test

Notebook `06_eval.ipynb`. Pehli aur aakhri full test evaluation.

**Pehle git.** `random_forest.joblib` ~67 MB thi. GitHub ne >50 MB warning di thi. `git rm --cached` + `.gitignore`. File disk par hai. History rewrite nahi hui, is liye purane commit mein blob ab bhi hai.

**Test** (`reports/phase6_test_comparison.csv`, `reports/metrics.json`):

| Model | accuracy | macro F1 | CV macro F1 | CV − test | ham / spam / smishing F1 |
| --- | ---: | ---: | ---: | ---: | --- |
| LogisticRegression | 0.965 | 0.897 | 0.876 | −0.021 | 0.991 / 0.814 / 0.885 |
| LinearSVC | 0.966 | 0.891 | 0.881 | −0.010 | 0.995 / 0.811 / 0.866 |
| **MultinomialNB** | **0.973** | **0.916** | 0.882 | −0.034 | 0.995 / 0.848 / 0.904 |
| RandomForest | 0.958 | 0.871 | 0.866 | −0.005 | 0.990 / 0.785 / 0.838 |

`cv_minus_test` negative hai: test CV se thora ooncha hai. Is split par overfitting ka signal nahi.

NB confusion (rows true ham, spam, smishing; columns wahi order): ham 961 / 3 / 3; spam 4 / 81 / 13; smishing 0 / 9 / 117. Spam ki 13 predictions smishing gayeen, smishing ki 9 spam. Yahi main confusion hai.

**Leakage check.** Ham F1 ≥ 0.99 teen models par thi, is liye check hua. Train/test same TEXT rows **2**, wahi conflicting texts. Overall accuracy 0.973 hai, 0.99+ nahi.

**API model.** `models/api_model.joblib` tuned **Logistic Regression** hai, refit nahi, wahi pipeline copy. Notebook: probabilities NB se zyada calibrated hain, aur coefficients se word importance nikal sakte hain. `coef_` shape `(3, 35099)`. `best_model.joblib` NB hi rehta hai, reporting ke liye. LinearSVC ke paas `predict_proba` nahi (`avg_max_probability` null).

**Viva**

1. *NB best hai, demo LR kyun?* NB overconfident hai (section 3). LR ke coefficients explanation dete hain. Dono files alag hain.
2. *Test CV se behtar hai, overfit?* `cv_minus_test` negative hai. Overfit hota to test CV se neeche girta.
3. *99% ham F1 leakage hai?* Check ke baad sirf 2 shared texts, aur wo label-conflict hain. Baqi split alag hai.

### Phase 7 — errors aur explain

Notebook `07_errors.ipynb`, `src/explain.py`. Model, params, features change nahi hue.

**NB mistakes.** Model errors **32**. Categories, data-conflict hata kar: spam↔smishing **21**, ham↔spam **7**, ham↔smishing **3**. Plus **2** data conflicts `reports/error_examples.csv` mein. Misal: “XXXMobileMovieClub…” test smishing, train spam, NB ne spam kaha (train wala label). “Great News! Call FREEFONE…” test smishing, train spam, NB ne smishing kaha (test wala label). Dono data errors hain.

**LR top positive coefficients** (`reports/top_features.json`). Smishing: `word:phone` 1.694, `word:url` 1.424, `word:call phone` 1.148, `word:claim` 0.954. Spam: `word:num` 1.779, `word:to num` 1.481, `word:sms` 0.843, `word:win` 0.840, `word:txt` 0.805. Ham: char pieces of “i” aur words `my`, `me`, `ok`.

**explain_message.** Cleaned text, predicted label, har nonzero word n-gram ka `contribution = coefficient × TF-IDF` predicted class par, aur top positive tokens (`top_n=8`). Names inner word `TfidfVectorizer.get_feature_names_out()` se aate hain, kyunki `CleanText` par `get_feature_names_out` nahi hai. Char block is explanation mein nahi, sirf word tokens.

Sanity: “Ok see you at home later tonight” → ham. “FREE ringtone…” → spam (`to num`, `win`, `num`). “Urgent your account… 09061743386” → smishing (`phone`, `call phone`, `urgent`).

**Viva**

1. *32 ya 33?* 32 model mismatches. CSV mein 2 conflict rows hain, jin mein se ek model ki nazar mein “sahi” bhi ho sakti hai kyunki train label alag hai. Count notebook ka hai: model errors 32, data conflicts 2.
2. *Contribution kya hai?* Us class ka coefficient × us token ki TF-IDF. Bara positive = is prediction ki taraf dhakka.
3. *Char features top list mein kyun hain lekin explain mein nahi?* Top-15 chart poore `coef_` se hai. `explain.py` jaan boojh kar word n-grams dikhata hai taake token SMS se map ho sake.

### Phase 8 — API

`api/main.py`. Startup par `api_model.joblib` **ek dafa** `joblib.load`.

**Endpoints.** `GET /health` (name LogisticRegression + version note). `POST /predict` `{text}` → label, confidence, 3 probabilities, flags, explanation. `GET /metrics`, `GET /top-features`, `GET /examples`. Examples: test.csv se pehli 3 ham, 2 spam, 3 smishing jinhein **yahi LR model** sahi predict kare.

**Offsets.** `explanation` ki har item: `token`, `weight`, `matched_text`, `start`, `end`. `url`/`email`/`phone`/`num` wahi regex se original text par map hote hain, phir ordinary words. Do hisse ka gap 12 characters se zyada ho to offsets khali. Frontend highlight `text[start:end]` se karta hai.

**Validation.** Pydantic. 1000 se lamba → 422 `text 1000 characters se lamba hai`. Khali/spaces → 422 `text khali nahi ho sakta`. CORS: `http://localhost:5173` aur `http://127.0.0.1:5173`.

**Viva**

1. *422 crash hai?* Nahi. Client ki galti hai, model tak nahi jata.
2. *Examples test se hain, leakage?* Wo demo buttons hain. Un par model dubara fit nahi hota, aur selection un se nahi hui.
3. *`call phone` kab khali offsets deta hai?* Jab “call” aur number ke beech 12 se zyada characters hon. Highlight tab nahi hota. Ye bug nahi, rule hai.

### Phase 9 — frontend

`frontend/`. React, Vite, TypeScript, Tailwind, Framer Motion, Recharts, Lucide. API `VITE_API_URL` (default `http://127.0.0.1:8000`).

**Kya.** Ek page: hero, live demo (phone, Analyze, confidence ring, 3 bars, highlight + weight tooltip, flag chips, 8 examples, clear, char counter, API-down, 422 message), metrics table aur charts, confusion matrix model selector, class mix 4834/629/489, top words, length medians, method steps, limitations, team/citation placeholders.

Plan B: `app/streamlit_app.py`, seedha wahi `api_model.joblib`.

**Viva**

1. *Highlight original SMS par kyun?* User link dekhta hai, token `url` nahi. Offsets API se aate hain.
2. *Charts kis model ke?* `/metrics` ki chaaron models. Demo prediction LR ki hai. Page par ye note likha hai.
3. *Fonts na khulen?* CSS fallback Georgia / system-ui. Predict local API par hai.

### Phase 10 — run aur README

`setup_check.ps1`: python, node, venv, `api_model.joblib`, `Dataset_5971.csv`. `run_dev.ps1`: API aur frontend, Ctrl+C dono band. Port pehle se busy ho to script exit karti hai, doosri copy start nahi karti.

Root `README.md`: problem, counts, method, CV aur test table, NB confusion image, accuracy vs macro F1, limitations, mermaid, run steps. `DEPLOY_NOTES.md`: deploy nahi, localhost, net na ho to pehle se install, Game Bar recording backup.

**Language warning (chhota fix, API + UI).** `language_warning` true jab non-ASCII **letters** text ke characters ka **30% se zyada** hon (Urdu/Arabic/Hindi script). `warning_text`: “Ye model sirf English SMS par train hua hai, nataij bharosemand nahi”. Prediction phir bhi aati hai. Roman Urdu Latin letters mein hota hai, ye check use nahi pakadta. Tests: English par false, Urdu par true (`api/test_api.py`).

**Viva**

1. *Deploy kahan hai?* Kahin nahi. Demo laptop par `.\run_dev.ps1`.
2. *Roman Urdu warning kyun nahi?* Heuristic galat alarm degi. Limitation likhi hai, detector nahi banaya.
3. *Port 8000 busy?* Purana API band karo. Script doosra server nahi kholti.

## 3. Natayej ka matlab

**CV vs test.** CV train ke 5 hisso par hai. Test 1191 alag messages hain. NB: CV macro F1 0.882, test 0.916, farq −0.034 (`cv_minus_test` = CV minus test). Test neeche hota to overfit ka shak hota. Yahan test ooncha hai. Iska matlab “model perfect hai” nahi. Matlab is split par train ne test ko yaad karke jeet nahi dikhai.

**Accuracy vs macro F1.** NB accuracy 0.973, macro F1 0.915, farq 0.058. Notebook ki line: accuracy ham majority se upar chali jati hai. Macro F1 spam aur smishing ko ham ke barabar weight deta hai. Spam F1 0.848 accuracy se kahin zyada important hai viva mein.

**Confusion matrix kaise parhein.** Row true class, column predicted. NB par true spam ki row: 4 ham, 81 spam, 13 smishing. 13/98 spam messages smishing kehte gaye. True smishing: 0 ham, 9 spam, 117 smishing. Diagonal theek hai. Off-diagonal spam↔smishing hai. Normalized cell us row ka percent hai (spam→smishing 0.13).

**Calibration.** Average max probability vs accuracy.

| Model | avg max probability | accuracy | gap (prob − acc) |
| --- | ---: | ---: | ---: |
| LogisticRegression | 0.881 | 0.965 | −0.084 |
| LinearSVC | — | 0.966 | — |
| MultinomialNB | 0.987 | 0.973 | +0.014 |
| RandomForest | 0.869 | 0.958 | −0.089 |

NB gap positive hai: model apni probability ko accuracy se ooncha batata hai. Notebook: “Yeh overconfident hai.” Phase 5 ki 1.0 probabilities wahi cheez thin. LR gap negative hai: thora cautious, is liye demo ke liye behtar probability. SVC ke paas probability hai hi nahi.

## 4. Architecture

Browser (Vite, port 5173) → FastAPI (port 8000) → `api_model.joblib` (Logistic Regression pipeline). Metrics aur top features JSON files se aate hain, model se nahi.

**Ek `POST /predict`.**

1. Pydantic: khali ya >1000 characters ho to 422, model call nahi.
2. `language_fields`: non-ASCII letters / `len(text)` > 0.30 ho to warning.
3. `model.predict_proba` ek row `TEXT` par. Pipeline ke andar `CleanText` phir word TF-IDF aur char TF-IDF. LR `class_weight='balanced'`, `C=0.5`.
4. Label = sab se bari probability. Confidence = wahi number. Teen probabilities round 4 decimals.
5. Flags: original text par URL/EMAIL/PHONE regex, 0/1. Ye model features nahi, sirf UI.
6. `explain_message`: `clean_text`, word TF-IDF × us class ke coefficients, top 8 positive.
7. `map_token`: un tokens ko original characters par `start`/`end`. Map na ho to khali string aur null offsets.
8. JSON wapas. Frontend bars, ring, aur `text.slice(start, end)` highlight karta hai.

Streamlit yahi steps seedha joblib se karti hai, HTTP ke baghair.

## 5. Glossary

**TF-IDF.** Word kitni baar is SMS mein hai, aur kitne SMS mein rare hai. Rare + present = bari value. Hamare paas word (1, 2) aur char (2, 5), `min_df=2`.

**N-gram.** Lagatar tokens. Word `(1, 2)` matlab “prize” aur “claim prize”. Char `(2, 5)` matlab “ph”, “phon” jaise tukre.

**Precision.** Jo spam bole, un mein se kitne sach spam the. **Recall.** Sach spam mein se kitne pakde. **F1.** Dono ka balance. **Macro F1** teen classes ke F1 ka seedha average. Ham bari ho to bhi spam ka F1 chhupta nahi.

**SMOTE.** Chhoti class ki nayi synthetic rows, sirf train/CV ke andar `imblearn` Pipeline se. Humne use nahi chuna (section 2, phase 4).

**Leakage.** Test ki khabar train mein chali jaye: duplicate split se pehle na hataana, vectorizer poori file par fit, test dekh kar model choose. Humne dedupe pehle kiya, fit/CV/tune sirf train par, test phase 6 par ek dafa.

**Stratified.** Har fold aur split mein class ka ratio lagbhag wahi. `stratify=LABEL`, `StratifiedKFold`.

**Cross-validation.** Train ko 5 hisso mein. 4 par fit, 1 par score, ghuma ke average. Test is mein nahi hai.

**GridSearchCV.** Hyperparameter ki chhoti grid, har combo par CV macro F1, best params se poori train pipeline fit.

**Pipeline.** Steps ek object: clean → TF-IDF → clf. Fit sirf train rows par, transform test par. Scaling/SMOTE bhi andar, poori file par nahi.

**Calibration.** Probability kitni sach hai. NB 0.987 average max probability, accuracy 0.973: overconfident. LR 0.881 vs 0.965: cautious.

**API.** HTTP service. Yahan FastAPI. Frontend JSON bhejta hai, label wapas leta hai.

**CORS.** Browser doosri port (5173 → 8000) ko tabhi call karne deta hai jab API un origins ko allow kare. Humne sirf do localhost origins allow kiye.

## 6. Masle jo aaye

**pip timeout.** Pehli `pip install` DNS/timeout par fail hui. Dobara install ho gayi. `requirements.txt` wahi rahi.

**git push 403.** Remote `Ibrarhaider468/SMS-Phishing-Dataset` tha, Windows credential purane user `ahmad-raza232` par thi. Push deny hua. Credential hata kar sahi GitHub login ke baad push chala. `git config` change nahi kiya. Koi token file mein nahi likha.

**Random Forest 67 MB.** Phase 5 mein file commit ho gayi. GitHub ne 50 MB se bari file ki warning di. Phase 6: `git rm --cached`, `.gitignore`, disk par file rakhi. History rewrite nahi ki, is liye purana commit ab bhi us blob ko rakhta hai. Chhote models (NB, LR, SVC) git mein hain.

**99% ham F1.** Leakage alarm laga. Check: train/test same text sirf 2 rows, wahi conflicting labels. Accuracy 0.973. Alarm galat positive tha, lekin check likh diya gaya.

**Feature names.** `ColumnTransformer.get_feature_names_out()` `CleanText` par fail hota hai. `explain.py` word vectorizer se names leta hai aur `coef_` ka word wala hissa use karta hai.

## 7. Honest limitations

- **Spam vs smishing** sab se bari galti hai: NB par 21 model errors isi pair ki hain. Dono mein call, prize, claim, phone hota hai.
- **Test chhota hai:** 1191 messages, spam support sirf 98, smishing 126. Ek achi accuracy agle mahine ke scams ka proof nahi.
- **2 conflicting-label texts** train aur test dono mein hain, labels alag. Inhein model ki jeet ya haar mat kaho.
- **English only.** Non-ASCII letters 30% se zyada hon to warning. Roman Urdu is se nahi pakda jata. Model un par bharose ke qabil nahi.
- **Test se pehle kya sahi kiya.** Dedupe split se pehle. Vectorizer, scaler, SMOTE, GridSearch sab train/CV ke andar. Model choice (NB best, LR demo) phase 5 aur calibrated-probability ki wajah se hui, test dekhne se pehle. Test phase 6 mein ek dafa score hua, phir phase 7 ne usi score ko toda, model dobara fit nahi kiya. Hand+flags ko is liye chhora kyunki CV farq noise ke andar tha, test dekh kar nahi.

## 8. Team study order aur role questions

Pehle section 1 aur glossary. Phir apna phase. Demo se ek din pehle `setup_check.ps1` aur ek smishing SMS live.

| Order | Kaun | Padhe |
| --- | --- | --- |
| 1 | Data | Phase 1–2, clean counts |
| 2 | Features | Phase 3, `preprocess.py`, `features.py` |
| 3 | Training | Phase 4–5, `train.py`, tuning CSV |
| 4 | Evaluation | Phase 6–7, `metrics.json`, `explain.py` |
| 5 | API | Phase 8, `api/main.py`, tests |
| 6 | Frontend / demo | Phase 9–10, README, `DEPLOY_NOTES.md` |

### Data aur cleaning — 5 sawal

1. *Raw shape?* 5971×5, nulls 0.
2. *Clean counts?* Ham 4834, smishing 629, spam 489, total 5952. 19 rows lowercase duplicates.
3. *Flags kaise bane?* Author regex: URL http(s), email, phone 3-3-4. Humne yes/No ko 0/1 kiya.
4. *17 duplicates?* Extra rows 17, un groups mein label conflict 0.
5. *Do texts kyun bache?* Alag labels, spam aur smishing. Data error, delete nahi kiye.

### Features aur training — 5 sawal

1. *Default features?* `clean_text`, word TF-IDF (1, 2), char_wb (2, 5), no stop, no stem, no hand, no flags.
2. *Stopwords ka number?* Macro F1 0.8758 se 0.8609, delta −0.0149.
3. *Balanced vs SMOTE?* Spam F1 dono 0.766. Macro 0.874 vs 0.869. Smishing 0.867 vs 0.850. Balanced chuna.
4. *Tune ke baad best?* NB alpha 0.1, macro F1 0.7705 → 0.8815.
5. *Hand+flags?* LinearSVC 0.877 vs 0.875. Spam same. Default text hi raha.

### Evaluation aur errors — 5 sawal

1. *Test macro F1 best?* NB 0.916. LR 0.897. SVC 0.891. RF 0.871.
2. *Accuracy 0.973 kyun kaafi nahi?* Macro F1 0.915. Farq 0.058, ham majority.
3. *Matrix ki bari galti?* Spam row mein 13 smishing, smishing row mein 9 spam.
4. *NB overconfident?* Avg max probability 0.987, accuracy 0.973.
5. *32 errors ki category?* spam↔smishing 21, ham↔spam 7, ham↔smishing 3, alag se 2 data conflicts.

### API — 5 sawal

1. *Kaun sa file load hota hai?* `reference_cursor/models/api_model.joblib`, LR, startup par ek dafa.
2. *`/predict` kya deta hai?* Label, confidence, 3 probabilities, flags, explanation with offsets, language warning.
3. *Khali text?* 422, detail `text khali nahi ho sakta`.
4. *Offset rule?* Regex phir words. Gap > 12 characters ho to khali offsets.
5. *Warning kab?* Non-ASCII letters > 30% of characters. Roman Urdu nahi.

### Frontend — 5 sawal

1. *API URL?* `VITE_API_URL`, example `http://127.0.0.1:8000`.
2. *Highlight?* `start`/`end` original SMS par. Tooltip mein weight.
3. *8 examples?* Test se, LR jinhein sahi kahe: 3 ham, 2 spam, 3 smishing, true label ke sath.
4. *Charts?* `/metrics` se chaaron models. Note: demo LR hai, test chhota hai.
5. *API down?* Banner. 422 par wahi detail message.

### Demo aur write-up — 5 sawal

1. *Kaun si command?* Root par `.\setup_check.ps1` phir `.\run_dev.ps1`. Browser `http://127.0.0.1:5173`.
2. *Net na ho?* Model local hai. Fonts fallback. `node_modules` aur `venv` pehle se hone chahiye. `DEPLOY_NOTES.md`.
3. *Plan B?* `streamlit run app/streamlit_app.py`.
4. *Best model vs demo model ek line?* NB test macro F1 0.916, reporting. LR demo, probabilities + coefficients.
5. *Citation?* Placeholder. Khud se DOI mat banao.
