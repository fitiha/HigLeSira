# LabourLens

A web application that helps workers and small employers in Ethiopia understand **Labour Proclamation No. 1156/2019**, personalized to their situation, with every claim linked to the exact article.

## Prerequisites

- **Node.js** (LTS, e.g. v20+ or v24) and **npm**
- **Python** 3.10+
- **Git**
- A free **Gemini API key** from [Google AI Studio](https://aistudio.google.com/)

## Setup

1. **Install Node.js dependencies:**

   ```bash
   npm install
   ```

2. **Configure environment variables:**

   Copy `.env.local.example` to `.env.local` and add your Gemini API key:

   ```bash
   cp .env.local.example .env.local
   ```

   Edit `.env.local` and set:

   ```env
   GEMINI_API_KEY=your_api_key_here
   ```

3. **Run the development server:**

   ```bash
   npm run dev
   ```

   Open [http://localhost:3000](http://localhost:3000) in your browser.

4. **Verify Gemini API connectivity (optional):**

   ```bash
   npx tsx scripts/test-gemini.ts
   ```
