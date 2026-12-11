# SVH 360 — UI/UX Blueprint

## 1. Visual Design Tokens
| Token | Value | Usage |
|---|---|---|
| Primary Forest Green | `#153F32` | Primary CTAs, active indicators, brand headers |
| Secondary Emerald | `#29966C` | Progress accents, positive trends, secondary interactive states |
| App Background | `#F6F8F7` | Main viewport canvas |
| Surface Card | `#FFFFFF` | Cards, tables, drawers, sticky header |
| Primary Text | `#17251F` | Headings and primary copy |
| Muted Text | `#52665D` | Labels, metadata, helper text |
| Border Hairline | `#E1E8E4` | Subtle 1px card/table dividers |
| Semantic Success / Warning / Error / Info | `#1E8E5A` / `#C77D0A` / `#C93B3B` / `#1D6FA5` | Accessible WCAG 2.2 AA semantic states |

- **Typography**: `Inter` (with `Noto Sans Telugu` and `Noto Sans Devanagari` fallbacks for Telugu & Hindi).
- **Motion**: Restrained, purposeful transitions (`150–250ms ease-out`) respecting `prefers-reduced-motion: reduce`.

## 2. Strict Navigation Architecture
- **Public**: `Home | About | Our Services | Result Stories` + `Book a Trial` CTA + `Login`
- **Customer**: `Dashboard | AI Wellness | Products | Result Stories` + Notification Bell + Profile Dropdown
- **Coach**: `Dashboard | My Network | AI Wellness | Products | Result Stories` + Notification Bell + Profile Dropdown
- **Club Admin**: `Dashboard | Management | Business | Community` + Notification Bell + Profile Dropdown
- **Super Admin**: `Overview | Clubs | Billing | Platform` + Notification Bell + Profile Dropdown

### Profile Dropdown
Role-appropriate links: `My profile`, `My membership`, `Payment history`, `My challenges`, `My redeemed offers`, `Language preferences`, `Privacy and consent`, `Settings`, `Help and support`, `Sign out`.

## 3. Customer Dashboard Strict Specification
1. Sticky minimal header + personalised greeting.
2. **Amazon-style Promotional Carousel** (Offers & Challenges): auto-rotates every 6s, manual arrows, swipe gestures, dot indicators, pauses on hover/focus, keyboard accessible, reduced-motion support, hides expired campaigns.
3. **Section 1 — Progress Tracking**: Weight, BMI, Body Fat %, Visceral Fat, Subcutaneous Fat, BMR, Metabolic Age, Skeletal Muscle; initial vs current & previous vs current comparison; date-range & metric filters; Recharts interactive graph; contextual goal-aware interpretation (never naively treating every decrease as good).
4. **Section 2 — Attendance Tracking**: Active membership card, serving balances (`F1` & `Afresh` remaining vs consumed), calendar validity, next check-up date, attendance history & calendar view.
5. **Section 3 — Body Analysis Report History**: Recent reports with date, type, quick detail view, side-by-side comparison action, AI explanation action, and report export.
