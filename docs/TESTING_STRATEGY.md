# SVH 360 — Testing Strategy

## 1. Test Pyramid
1. **Unit Tests (Vitest)**:
   - Deterministic intelligence engine (BMI, deltas, trends, consistency warnings, unit normalisation).
   - Integer-paise currency calculations, GST/margin math, refund reversals, commission rules.
   - AI safety guardrail filters (medical diagnosis/cure/stop-med blocking, special condition escalation).
   - Zod schemas and RBAC/entitlement helper functions.
2. **Component & Integration Tests (Vitest + React Testing Library)**:
   - Role-based navigation boundaries (ensuring Customers never see confidential business panels or extra primary nav tabs).
   - Customer dashboard strict 3-section + carousel layout.
   - Consent gating, OCR confirmation gate (refusing to save unconfirmed extractions), and duplicate attendance prevention.
3. **Database & RLS Isolation Tests (`supabase/tests/`)**:
   - SQL pgTAP / integration verification using **at least two independent clubs** (`Club Alpha` and `Club Beta`) and all four roles (`Customer`, `Coach`, `Club Admin`, `Super Admin`).
   - Verifies Club A cannot read/write Club B records, Customers cannot read club financials/margins, and Super Admin cannot read individual customer body reports.
4. **End-to-End & Accessibility Tests (Playwright)**:
   - Public trial booking → Club Admin approval → Customer check-in → Body report comparison → Carousel interaction → Mobile responsive checks (375px, 768px, 1280px).

## 2. Synthetic Data Policy
- All seeded accounts (`supabase/seed.sql` and dev fixtures) use clearly synthetic names, emails (`@demo.svh360.local`), and synthetic metrics.
- Demo mode is strictly gated by `VITE_ENABLE_DEMO_MODE` and never active with real customer data.
