# SVH 360 — Security & Privacy Specification

## 1. Threat Model & Key Controls
- **Zero-Trust Frontend**: Never ship `SUPABASE_SERVICE_ROLE_KEY` or external AI keys in `VITE_*` variables.
- **Tenant Isolation**: PostgreSQL RLS enabled on **100% of tables**. Every policy verifies `auth.uid()` membership in `club_members` and role authorisation.
- **Admin MFA**: Club Admins and Super Admins support TOTP Multi-Factor Authentication via Supabase Auth (`aal2` enforcement option for sensitive actions).
- **Private Storage**: Body report scans, payment UPI screenshots, and pending result story photos reside in private buckets; accessed only via short-lived signed URLs.
- **Zero PHI Leakage**:
  - No body metrics, health flags, or PII stored in unencrypted `localStorage` or PWA runtime cache.
  - Console logs, error boundaries, and analytics scrub health data.
- **File Validation**: Client & server checks restrict uploads to allowed MIME types (`image/jpeg`, `image/png`, `image/webp`) and max sizes (≤ 2 MB before compression, target ≤ 350 KB WebP).

## 2. Indian Regulatory & Policy Alignment (Draft — Pending Legal Review)
- **DPDP Act Readiness**:
  - Explicit granular consent (`consents` + `policy_versions`) separating necessary service processing from optional processing (`coach_health_access`, `ai_processing`, `promotional_comms`, `public_stories`, `before_after_photos`).
  - One-click consent withdrawal, self-service data export, account deletion request queue, configurable retention schedules, and grievance/complaint tickets.
  - Minors (<18) blocked from AI wellness workflows pending guardian consent policy confirmation.
- **FSSAI / Consumer Protection / Direct Selling**:
  - Accurate verified nutrition info; no fabricated medical/cure claims; configurable refund policies; genuine-sale commissions only (no recruitment-based pay).
- **Important**: Draft privacy policy, terms, and AI disclaimers are clearly marked **DRAFT — FOR PROFESSIONAL LEGAL REVIEW** and do not claim legal certification.

## 3. Backup & Restoration Strategy
- `scripts/backup-db.ps1` / `scripts/backup-db.sh`: Runs `pg_dump` (schema + data) and compresses + encrypts locally (AES-256 / GPG or OpenSSL) outside git.
- `scripts/restore-db.ps1` / `scripts/restore-db.sh`: Verifies checksum, decrypts, restores into an isolated staging/test database, and validates row counts and RLS before any real customer data is ever onboarded.
