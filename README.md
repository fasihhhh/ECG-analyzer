# MUSK AI — ECG Analyzer
### AI-Integrated ECG and Cardiovascular Disease Analyzer
#### NRIC 2026 · Track B Prototype · King Edward Medical University

---

## What This Is

A live web prototype demonstrating the MUSK AI pipeline end-to-end:
- Upload a real ECG CSV file OR select from 5 built-in sample ECGs
- Signal is processed through preprocessing, R-peak detection, and feature extraction
- Rule-based inference engine maps extracted features to 5 diagnostic classes
- Full clinical report generated with confidence scores, risk level, and recommendation

---

## Run Locally

```bash
npm install
npm run dev
```
Open http://localhost:5173

---

## Deploy to Vercel (Live Website — 5 Minutes)

### Step 1 — Push to GitHub

```bash
# In the muskai-demo folder
git init
git add .
git commit -m "MUSK AI NRIC 2026 prototype"
git branch -M main
git remote add origin https://github.com/fasihhhh/<YOUR-REPO-NAME>.git
git push -u origin main
```

### Step 2 — Deploy on Vercel

1. Go to https://vercel.com
2. Sign in with your GitHub account
3. Click **"Add New Project"**
4. Import your `muskai-demo` repository
5. Leave all settings as default (Vercel auto-detects Vite)
6. Click **Deploy**
7. Your live URL will be: `https://muskai-demo.vercel.app` (or similar)

That's it. Every time you push to GitHub, Vercel auto-redeploys.

---

## Sample ECGs Included

| Sample | Heart Rate | Key Feature |
|--------|-----------|-------------|
| Normal Sinus Rhythm | 72 bpm | Regular RR, no ST change |
| Atrial Fibrillation | 110 bpm | Irregular RR, high variability |
| STEMI | 95 bpm | ST elevation > 0.28 mV |
| Non-STEMI / Ischemia | 88 bpm | ST depression |
| Stable Angina | 78 bpm | Mild ST depression |

---

## Upload Real ECG Data

The app accepts CSV files in format:
```
time,voltage
0.0000,0.00012
0.0020,0.00034
...
```

Real ECG CSVs can be downloaded from:
- PTB-XL Dataset: https://physionet.org/content/ptb-xl/1.0.3/
- MIT-BIH: https://physionet.org/content/mitdb/1.0.0/
- PhysioNet Challenge 2020: https://physionet.org/content/challenge-2020/

To convert PhysioNet WFDB format to CSV, use the `wfdb` Python library:
```python
import wfdb
import pandas as pd
record = wfdb.rdrecord('path/to/record')
df = pd.DataFrame(record.p_signal, columns=record.sig_name)
df.to_csv('ecg.csv', index=False)
```

---

## Tech Stack

- React 18 + Vite
- Framer Motion (animations)
- Recharts (probability chart)
- Tailwind CSS
- Custom ECG signal processor (JavaScript)
- Rule-based inference engine (JavaScript)

---

## Disclaimer

MUSK AI is a research prototype for NRIC 2026. The inference engine is rule-based, not a trained neural network. All outputs are advisory only. Clinician sign-off is required before any clinical action is taken.
