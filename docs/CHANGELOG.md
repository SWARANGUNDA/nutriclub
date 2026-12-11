# SVH 360 — Changelog

## [0.3.0] — Stage 2: P1 Core Nutrition Club Operations (2026-12-11)
### Added
- PostgreSQL migration `0002_p1_core_club_operations.sql` covering customers, coaches, configurable membership plans, atomic `record_attendance_and_deduct_serving` RPC, body reports + immutable `report_revisions`, verified products, batch inventory, and integer-paise financial & commission ledgers.
- Strict 3-section Customer Dashboard with Recharts progress visualization, goal-aware metric interpretation, QR check-in with duplicate prevention, side-by-side report comparison, and JSON export.
- Coach Network workspace with `coach_health_access` consent enforcement and personal earnings ledger.
- Verified Product Catalogue with online checkout gated off pending distributor permissions.
- Club Admin Management & Confidential Business Ledger portals with integer-paise calculations, manual UPI verification, downloadable receipts, and refund-triggered commission reversals.
- Added P1 unit/integration test suite (`tests/unit/p1CoreOperations.test.ts`).

## [0.2.0] — Stage 1: P0 Foundation, Security & Compliance (2026-12-11)
### Added
- React 18 + Vite 6 + TypeScript (strict) + Tailwind + i18next (`en`, `te`, `hi`) + PWA + P0 Supabase RLS migration + Auth/MFA/Compliance suite.

## [0.1.0] — Stage 0: Planning & Documentation (2026-12-11)
### Added
- Repository setup, `AGENTS.md`, and 16 documentation files in `docs/`.
