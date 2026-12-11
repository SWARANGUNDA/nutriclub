# SVH 360 — Cost Control & Zero-Budget Strategy

## 1. Initial Expenditure Target: ₹0
| Component | Choice | Cost | Free-Tier Guardrail |
|---|---|---|---|
| Frontend Hosting | Cloudflare Pages | ₹0 | Unlimited bandwidth on free tier; static SPA bundle optimised via code splitting |
| Database & Auth | Supabase Free Tier | ₹0 | 500 MB DB, 1 GB File Storage, 50k MAU, 500k Edge invocations |
| OCR | Tesseract.js (Browser) | ₹0 | Runs 100% client-side; zero server CPU/API cost |
| Intelligence & Math | TypeScript Deterministic Engine | ₹0 | Zero token usage for calculations, comparisons & template explanations |
| Voice Assistance | Web Speech API (Browser) | ₹0 | Native browser synthesis |
| Optional LLM | Local Ollama (`llama3.2:3b`) | ₹0 | Optional local dev/club desktop inference; safe rule-based fallback |
| Notifications | In-App Notifications | ₹0 | No paid SMS or WhatsApp Business APIs |
| SaaS & Club Billing | Cash + Manual UPI Verification | ₹0 | Payment gateway abstraction ready; no live gateway fees |

## 2. Storage & Quota Conservation Rules
1. **Client-side Image Compression & WebP**: Resize and convert report/story images to WebP (≤ 350 KB) before upload.
2. **Structured Metrics Over Raw Scans**: Store parsed & confirmed numbers in PostgreSQL (`report_measurements`); allow optional deletion/retention limits on raw scan images.
3. **No Video Uploads Initially**: Blocked to preserve the 1 GB Supabase Storage free tier.
4. **Paginated Queries & Indexed Lookups**: Enforce server-side pagination (`limit`/`offset`) on customers, attendance, transactions, and audit logs.
5. **Quota Monitoring & Warnings**: Track customer count, DB row estimates, storage bytes, and AI usage in `usage_records`; surface configurable soft warnings at 75% and 90% capacity without auto-upgrading to paid tiers.
