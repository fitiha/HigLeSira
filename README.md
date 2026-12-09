# HigLeSira

A web application that helps workers and small employers in Ethiopia understand **Labour Proclamation No. 1156/2019**, personalized to their situation, with every claim linked to the exact article.

> **Legal information, not legal advice.** The Amharic text published in the Federal Negarit Gazette is authoritative; this project uses an English translation.
>
> **Privacy notice:** Your question is sent to Google's Gemini API to generate the answer. Do not enter names, ID numbers, employer names or other identifying details.

## Prerequisites

- **Node.js** (LTS, e.g. v20+ or v24) and **npm**
- **Python** 3.10+ (for PDF parsing and evaluation figure generation)
- **Git**
- A free **Gemini API key** from [Google AI Studio](https://aistudio.google.com/)

## Setup

1. **Install Node.js dependencies:**

   ```bash
   npm install
   ```

2. **Configure environment variables:**

   Copy `.env.local.example` to `.env.local` and set your Gemini API key:

   ```bash
   cp .env.local.example .env.local
   ```

   ```env
   GEMINI_API_KEY=your_api_key_here
   ```

3. **Build PDF page images (for the official law viewer):**

   ```bash
   npm run build:pages
   ```

4. **Run the web app:**

   ```bash
   npm run dev
   ```

   Open [http://localhost:3000](http://localhost:3000) in your browser:
   - `/` — Home
   - `/guide` — 5-step Situation Guide, Result View, Evidence Drawer, Deadline Helper, and Role Switch
   - `/law` and `/law/[article]` — Law Explorer (browse by Part/Chapter, Keyword/Vector/Hybrid search)
   - `/evaluation` — Evaluation dashboard (V1 vs V2 vs V3, ablation, per-scenario viewer)
   - `/about` — Method summary, data source, and limitations

4. **Run the smoke test (with app running on port 3000):**

   ```bash
   node scripts/smoke-app.ts
   ```

## Evaluation & Pipeline Scripts

- **Build chunks & embeddings index:** `node scripts/build-index.ts`
- **Validate evaluation scenarios:** `node scripts/validate-scenarios.ts`
- **Estimate API calls before running eval:** `node scripts/eval.ts --estimate-only`
- **Run evaluation (use `--limit N` for pilot):** `node scripts/eval.ts --limit 3`
- **Generate PNG/SVG charts:** `pipeline/.venv/bin/python pipeline/make_figures.py`
