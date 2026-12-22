# SVH 360 — AI Architecture & Safety Specification

## 1. Hybrid Cost-Minimising Design
SVH 360 runs a **zero-cost-first hybrid intelligence pipeline** that performs all math and primary reasoning deterministically in TypeScript, using browser-side OCR and optional local LLM inference.

```
Image Upload / Manual Entry
  → Browser OCR (Tesseract.js, client-side, ₹0)
  → Parameter Extraction & Label Mapping
  → Unit Normalisation & Consistency Validation
  → Mandatory Human Confirmation Gate (Never auto-save unconfirmed OCR!)
  → Deterministic TypeScript Intelligence Engine
      ├── BMI, absolute & % deltas, trend slopes
      ├── Missing measurement detection
      └── Goal-aware classification & reviewed templates (en / te / hi)
  → AI Safety Guardrail Filter
  → Optional Provider Polish (Rule-Based Default | Local Ollama | Dev-Only Gemini)
  → Optional Browser Voice Output (Web Speech API)
  → Save Validated Assessment (ai_assessments)
```

## 2. AI Provider Abstraction (`src/features/ai-wellness/providers/`)
- **`RuleBasedProvider` (Default)**: Deterministic, 100% offline-capable, ₹0, uses professionally reviewed templates in English, Telugu, and Hindi.
- **`OllamaProvider` (Optional Local)**: Connects to `VITE_OLLAMA_BASE_URL` for local phrasing/chat while retaining deterministic numeric outputs.
- **`ExternalEdgeProvider` (Optional, Server-side Only)**: Runs inside Supabase Edge Function for synthetic development testing only unless formal privacy compliance is verified; never exposes keys to the browser.
- **`SafeFallbackProvider`**: Automatic graceful degradation on timeout, rate limit, or error.

## 3. AI Wellness Tools (Internal Tabbed Hub)
1. **Report Analyser & Explanation** + **Historical Comparison**
2. **Food Plate Scanner (`foodVisionScanner.ts`)**: Cross-device on-device photo scanner (mobile camera `capture="environment"`, tablet, laptop, desktop) using optional local Ollama Vision or lazy-loaded browser TensorFlow.js MobileNet (zero API keys, zero rate limits), paired with a 19-item editable Indian food checklist, portion multipliers (`0.5×`–`2×`), and approximate Energy/Protein/Carbs/Fat/Fibre ranges with explicit uncertainty disclosures.
3. **General Wellness Meal Planner**: Affordable Indian meals tailored to preferences, allergies, lifestyle, budget, and available ingredients (blocks therapeutic medical diets).
4. **Nutrition Label Scanner**: Tesseract.js OCR extraction of serving size, energy, protein, carbs, fat, sugar, fibre, sodium, ingredients, allergens with mandatory human confirmation.
5. **Product Knowledge Assistant**: Answers strictly from verified `knowledge_sources` with source reference, version, and review date.
6. **Multilingual Wellness Assistant**: Conversational guidance in `en`, `te`, and `hi` gated by AI safety rules.

## 4. Non-Negotiable AI Safety Guardrails
- **Hard Blocks**: Never diagnose diseases, prescribe medication, advise stopping medication, claim supplements cure illness, guarantee weight loss, or treat BIA/body composition readings as medical diagnoses.
- **Medical Escalation Flags**: Diabetes, thyroid disorders, hypertension, pregnancy, minors (<18), severe allergies → restrict automated advice and display a clear recommendation to consult a qualified healthcare professional.
- **Mandatory Disclosures**: Body composition readings vary with hydration, device calibration, and measurement conditions; AI Wellness is educational/informational, not medical advice.
