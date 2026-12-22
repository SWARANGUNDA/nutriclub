# SVH 360 — Database Design

## 1. Design Principles
- **Normalised PostgreSQL Schema (3NF)** with `UUID` primary keys (`gen_random_uuid()`).
- **Strict Tenant Isolation**: Every club-scoped table carries `club_id` and enforces tenant-consistent foreign keys where appropriate.
- **Auditability & Immutability**: Financial ledgers, serving transactions, report revisions, consent history, and administrative audit logs are append-only or revision-tracked.
- **Exact Currency**: All money values stored in integer `paise` (`BIGINT`), e.g. `100000` = ₹1,000.00.
- **Timestamps**: `created_at TIMESTAMPTZ NOT NULL DEFAULT now()` and `updated_at TIMESTAMPTZ NOT NULL DEFAULT now()` via trigger.

## 2. Table Catalogue by Domain

### Identity & Access (P0)
- `profiles`: `id (PK, FK auth.users)`, `full_name`, `phone`, `preferred_language ('en'|'te'|'hi')`, `avatar_path`, `is_super_admin`, `mfa_enabled`, `status`
- `clubs`: `id (PK)`, `slug (UNIQUE)`, `name`, `status ('pending'|'active'|'suspended')`, `branding_json`, `contact_email`, `contact_phone`, `city`, `state`
- `club_members`: `id (PK)`, `club_id`, `user_id`, `role ('customer'|'coach'|'club_admin')`, `is_active`, `joined_at`, UNIQUE `(club_id, user_id, role)`
- `club_settings`: `club_id (PK, FK clubs)`, `membership_policies_json`, `attendance_policies_json`, `commission_policies_json`, `refund_policy_text`, `retention_days`, `online_product_sales_enabled (DEFAULT false)`

### Compliance, Privacy & Audit (P0)
- `policy_versions`: `id (PK)`, `policy_type ('privacy'|'terms'|'ai_disclaimer')`, `version`, `title`, `content_md`, `effective_at`, `is_active`
- `consents`: `id (PK)`, `club_id`, `user_id`, `category ('necessary'|'coach_health_access'|'ai_processing'|'promotional_comms'|'public_stories'|'before_after_photos')`, `policy_version_id`, `granted (BOOL)`, `granted_at`, `withdrawn_at`, `actor_user_id`
- `audit_logs`: `id (PK)`, `club_id (NULLABLE for platform)`, `actor_user_id`, `action`, `entity_type`, `entity_id`, `metadata_json (sanitised, zero PHI)`, `ip_hash`, `created_at`
- `data_requests`: `id (PK)`, `club_id`, `user_id`, `request_type ('export'|'deletion'|'correction')`, `status ('pending'|'in_review'|'completed'|'rejected')`, `notes`, `resolved_by`, `resolved_at`

### Customers & Coaches (P1)
- `customers`: `id (PK)`, `club_id`, `user_id`, `customer_code`, `assigned_coach_id`, `date_of_birth`, `gender`, `height_cm`, `wellness_goal`, `status ('lead'|'trial'|'active'|'inactive')`, UNIQUE `(club_id, user_id)`
- `customer_preferences`: `customer_id (PK)`, `club_id`, `dietary_preference`, `allergies_json`, `budget_tier`, `medical_flags_json`
- `coaches`: `id (PK)`, `club_id`, `user_id`, `coach_code`, `upline_coach_id`, `hierarchy_level`, `can_record_attendance`, `can_add_reports`, `status`, UNIQUE `(club_id, user_id)`

### Memberships & Attendance (P1)
- `membership_plans`: `id (PK)`, `club_id`, `name`, `plan_type ('trial'|'monthly'|'custom')`, `price_paise`, `duration_days`, `f1_servings`, `afresh_servings`, `allow_carry_forward`, `is_active`
- `memberships`: `id (PK)`, `club_id`, `customer_id`, `plan_id`, `status ('pending'|'active'|'expired'|'cancelled')`, `starts_on`, `ends_on`, `f1_remaining`, `afresh_remaining`, `payment_status`
- `membership_adjustments`: `id (PK)`, `club_id`, `membership_id`, `adjusted_by`, `f1_delta`, `afresh_delta`, `days_delta`, `reason`
- `attendance`: `id (PK)`, `club_id`, `customer_id`, `membership_id`, `check_in_date`, `checked_in_at`, `method ('qr'|'manual')`, `recorded_by`, `status ('present'|'corrected'|'voided')`
- `serving_transactions`: `id (PK)`, `club_id`, `membership_id`, `attendance_id`, `beverage_type ('f1'|'afresh')`, `delta`, `balance_after`, `created_by`

### Body Analysis Reports (P1)
- `body_reports`: `id (PK)`, `club_id`, `customer_id`, `measured_at`, `report_type ('initial'|'day4'|'weekly'|'monthly'|'adhoc')`, `source ('manual'|'ocr_confirmed')`, `device_model`, `recorded_by`, `validation_status ('draft'|'confirmed')`, `image_storage_path`
- `report_measurements`: `id (PK)`, `club_id`, `report_id`, `weight_kg`, `height_cm`, `bmi`, `body_fat_pct`, `visceral_fat`, `subcutaneous_fat_pct`, `bmr_kcal`, `metabolic_age`, `skeletal_muscle_pct`, `extra_metrics_json`
- `report_revisions`: `id (PK)`, `club_id`, `report_id`, `edited_by`, `previous_values_json`, `new_values_json`, `reason`, `created_at`

### Products, Inventory & Business (P1)
- `products`: `id (PK)`, `club_id`, `sku`, `category`, `name`, `description`, `mrp_paise`, `ingredients_text`, `nutrition_json`, `usage_instructions`, `allergens_text`, `is_verified`, `is_available`
- `product_batches`: `id (PK)`, `club_id`, `product_id`, `batch_code`, `expiry_date`, `quantity_on_hand`, `unit_cost_paise`
- `inventory_transactions`: `id (PK)`, `club_id`, `product_id`, `batch_id`, `tx_type ('addition'|'deduction'|'adjustment'|'expiry_writeoff')`, `quantity_delta`, `reason`, `actor_user_id`
- `sales`, `sale_items`, `payments` (Cash/UPI verification), `receipts`, `expenses`, `refunds`
- `commission_rules`, `commissions`, `payouts`

### AI, Community, CRM, Notifications & SaaS (P2–P4)
- `knowledge_sources`, `ai_assessments`, `ai_usage`
- `offers`, `offer_redemptions`, `challenges`, `challenge_participants`, `result_stories`
- `leads`, `referrals`, `coach_follow_ups`
- `notifications`, `support_tickets`, `support_messages`
- `saas_plans`, `plan_entitlements`, `saas_subscriptions`, `saas_payments`, `usage_records`, `platform_announcements`

## 3. Hardening Highlights (`0006`–`0007`)
- **Tenant-Consistent Composite FKs**: `UNIQUE (club_id, id)` on parent tables + composite FKs on `customers`, `memberships`, `attendance`, `body_reports`, `report_measurements`, `product_batches`, `sale_items`, `payments`, `refunds`, `coach_follow_ups`, `offer_redemptions`, and `challenge_participants`.
- **Latest-State Consent Helpers**: `has_active_consent(club_id, user_id, category)` and anon-safe `has_public_story_consent(club_id, user_id)` evaluate only the most recent consent record so withdrawals immediately revoke access.
- **Scoped Private Storage**: `storage.objects` policies enforce `{club_id}/{owner_user_id}/{file}` ownership, Club Admin access, or assigned coach + active `coach_health_access` consent on `body-reports`.
