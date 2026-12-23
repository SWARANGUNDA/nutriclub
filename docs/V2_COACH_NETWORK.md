# SVH 360 / NutriClub — V2 Coach Network & Hierarchy

- **Internal Visibility Only**: Tracks direct/1st/2nd/3rd-line coaches (`coach_hierarchy`) and independent associated clubs (`associated_clubs`). **Zero automatic upline/recruitment payouts.**
- **Circular Prevention**: Trigger `prevent_circular_coach_hierarchy()` (recursive CTE) and TypeScript `wouldCreateCoachCycle()` reject cycles (`A → B → C → A` and self-loops).
- **Owner Network Dashboard**: Located in `/admin/v2-business` → **Coach Hierarchy** tab (`HierarchyBranch` expandable tree showing coach counts, Line 1/2/3 breakdown, unique lifetime customers, and associated clubs).
- **Access Control**: Coaches view only their own assigned customers and consented reports — never another coach's private customer records, club profits, or purchase costs.
