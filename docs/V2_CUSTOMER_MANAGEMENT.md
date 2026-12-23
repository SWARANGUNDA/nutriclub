# SVH 360 / NutriClub — V2 Customer & Original Coach Relationship Management

- **Permanent Original Referring Coach**: Stored in `customers.original_referring_coach_id` (`0015`). Database trigger `prevent_original_coach_change()` blocks transferring or clearing once assigned — preserved across expiry, renewal, reactivation, and coach inactivity.
- **Direct Club Customers**: Supported with `original_referring_coach_id = NULL` and `acquisition_source = 'walk_in'`.
- **Lifecycle Statuses**: `enquiry`, `trial`, `active`, `inactive`, `expired`, `suspended`, `reactivated`, `archived`.
- **Duplicate Prevention**: Normalised 10-digit Indian phone lookup (`idx_customers_club_norm_phone` & `v2BusinessService.detectDuplicateCustomerByPhone`) prevents accidental duplicate attribution without auto-merging records.
- **Customer Data Integrity**: Lifetime unique customers tracked strictly by distinct `customer_id`.
