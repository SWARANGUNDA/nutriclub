# SVH 360 — Entity Relationship Diagram

```mermaid
erDiagram
    clubs ||--o{ club_members : has
    profiles ||--o{ club_members : joins
    clubs ||--|| club_settings : configures
    clubs ||--o{ customers : owns
    clubs ||--o{ coaches : employs
    coaches ||--o{ customers : assigned_to
    coaches ||--o{ coaches : upline_of

    clubs ||--o{ membership_plans : defines
    customers ||--o{ memberships : subscribes
    membership_plans ||--o{ memberships : instantiates
    memberships ||--o{ attendance : tracks
    attendance ||--o{ serving_transactions : deducts

    customers ||--o{ body_reports : undergoes
    body_reports ||--|| report_measurements : stores
    body_reports ||--o{ report_revisions : audits
    body_reports ||--o{ ai_assessments : explains

    clubs ||--o{ products : catalogues
    products ||--o{ product_batches : stocked_in
    product_batches ||--o{ inventory_transactions : logs

    clubs ||--o{ sales : records
    sales ||--o{ sale_items : contains
    sales ||--o{ payments : settles
    payments ||--o{ receipts : issues
    payments ||--o{ refunds : reverses
    sales ||--o{ commissions : earns
    coaches ||--o{ payouts : receives

    clubs ||--o{ offers : runs
    offers ||--o{ offer_redemptions : tracks
    clubs ||--o{ challenges : hosts
    challenges ||--o{ challenge_participants : enrols
    customers ||--o{ result_stories : submits

    clubs ||--o{ leads : captures
    customers ||--o{ referrals : generates
    leads ||--o{ follow_ups : schedules

    profiles ||--o{ consents : grants
    policy_versions ||--o{ consents : versions
    clubs ||--o{ saas_subscriptions : subscribes
    saas_plans ||--o{ saas_subscriptions : governs
    saas_plans ||--o{ plan_entitlements : limits
    saas_subscriptions ||--o{ saas_payments : bills
```

## Tenant Isolation Invariant
Every domain table above (except global `profiles`, `policy_versions`, and `saas_plans`) carries `club_id` and uses RLS + tenant-consistent foreign keys to guarantee zero cross-club data leakage.
