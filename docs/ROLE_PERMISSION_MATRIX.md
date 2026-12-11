# SVH 360 — Role & Permission Matrix

| Capability / Resource | Public | Customer | Coach | Club Admin | Super Admin |
|---|---|---|---|---|---|
| Public website & Result Stories (published) | Read | Read | Read | Read / Moderate | Read |
| Trial booking / Enquiry submission | Create | — | Create (Lead) | Full | — |
| Own profile, language, notifications | — | Read / Update | Read / Update | Read / Update | Read / Update |
| Own consents, data export & deletion request | — | Full (Own) | Full (Own) | Full (Own) + Club Queue | — |
| Own membership, attendance & serving balance | — | Read | Read (Own) | Full (Club) | — |
| Assigned customer attendance & reports | — | — | Create / Read (with consent & flag) | Full (Club) | **Denied** |
| Own body reports & progress graphs | — | Read / Compare | Read (Own) | Full (Club) | **Denied** |
| AI Wellness tools (with AI consent) | — | Use (Own) | Use (Own / Permitted) | Use / Configure | Usage Metrics Only |
| Verified product catalogue | — | Read | Read | Full (Club) | — |
| Product inventory & batches | — | **Denied** | **Denied** | Full (Club) | **Denied** |
| Club sales, expenses, margins, refunds | — | **Denied** (Own receipts only) | **Denied** (Own payouts only) | Full (Club) | **Denied** |
| Coach commission rules & payouts | — | **Denied** | Read (Own only) | Full (Club) | **Denied** |
| Offers, Challenges & Result Story moderation | — | Enrol / Redeem / Submit | View / Enrol / Invite | Full (Club) | — |
| Club onboarding, SaaS plans & billing verification | — | **Denied** | **Denied** | View Own Subscription / Submit UPI Proof | Full (Platform) |
| Platform health, revenue & usage analytics | — | **Denied** | **Denied** | **Denied** | Full (Platform) |
| Administrative Audit Logs | — | **Denied** | **Denied** | Read (Own Club) | Read (Platform Events) |

## Enforcement Layers
1. **PostgreSQL RLS Policies**: Primary security boundary on every table.
2. **Database RPC Authorisation**: Privileged atomic actions verify `auth.uid()`, `club_members`, `consents`, and coach flags.
3. **Private Storage Policies**: Report images and receipts stored in private buckets; access granted only via validated signed URLs.
4. **UI Route & Action Guards**: Reflect permissions cleanly in UX without serving as the sole security mechanism.
