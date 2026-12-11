# SVH 360 — Changelog

## [0.4.0] — Stage 3: P2 AI Wellness Intelligence (2026-12-11)
### Added
- PostgreSQL migration `0003_p2_ai_wellness.sql` (`knowledge_sources`, `ai_assessments`, `ai_usage`).
- Deterministic TypeScript Intelligence Engine (`deterministicEngine.ts`) computing BMI, deltas, unit normalisation (`lb`/`in`), consistency validation, and multilingual (`en`/`te`/`hi`) explanations.
- Browser OCR (`ocrExtractor.ts` via `tesseract.js`) for BIA slips and nutrition labels with a mandatory human confirmation gate (`assertOcrDraftConfirmed`).
- AI Safety Guardrails (`safetyGuardrails.ts`), AI Provider Abstraction (`aiProvider.ts`: Rule-based + optional local Ollama + Safe fallback), Web Speech API (`voiceOutput.ts`), Indian Food Plate Analyser, Meal Planner, and `AiWellnessPage.tsx`.
- Added P2 unit/safety test suite (`tests/unit/p2AiWellness.test.ts`).

## [0.3.0] — Stage 2: P1 Core Nutrition Club Operations (2026-12-11)
### Added
- P1 club ops schema, 3-section Customer Dashboard, Coach Network, Verified Products, Club Management, Confidential Business Ledger & unit tests.

## [0.2.0] — Stage 1: P0 Foundation, Security & Compliance (2026-12-11)
### Added
- React + Vite + TS + Tailwind + i18n + PWA + P0 Supabase RLS migration + Auth/MFA/Compliance suite.

## [0.1.0] — Stage 0: Planning & Documentation (2026-12-11)
### Added
- Repository setup, `AGENTS.md`, and 16 documentation files in `docs/`.
