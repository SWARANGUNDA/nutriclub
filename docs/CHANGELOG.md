# SVH 360 — Changelog

## [0.2.0] — Stage 1: P0 Foundation, Security & Compliance (2026-12-11)
### Added
- React 18 + Vite 6 + TypeScript (strict) + Tailwind CSS + Radix/shadcn UI primitives + TanStack Query + React Hook Form + Zod + i18next (`en`, `te`, `hi`) + PWA (`NetworkOnly` rules for all Supabase/health paths).
- Supabase SQL migration `0001_p0_foundation_multi_tenancy_compliance.sql`, synthetic multi-club `seed.sql`, and RLS verification SQL test `01_rls_tenant_isolation.sql`.
- Authentication flows (Login, Customer Registration, Password Recovery, Admin TOTP MFA gate, multi-role/multi-club context switcher).
- Compliance suite: Profile & Language manager, Granular Digital Consent manager with withdrawal history, Draft Legal Notices (`Privacy`, `Terms`, `AI Disclaimer`), Self-Service JSON Data Export, Account Deletion Request, Support/Grievance Tickets, Retention Policy & Sanitised Audit Log console.
- Encrypted PostgreSQL backup and restore PowerShell scripts in `scripts/`.
- Unit & UI boundary tests (`tests/unit/p0SecurityAndCompliance.test.ts`, `tests/unit/p0NavigationAndDashboard.test.tsx`).

## [0.1.0] — Stage 0: Planning & Documentation (2026-12-11)
### Added
- Initialized Git repository on `main` linked to `https://github.com/SWARANGUNDA/nutriclub.git`.
- Created `AGENTS.md`, `.gitignore`, `.env.example`, `README.md`, and all 16 architecture/governance documents in `docs/`.
