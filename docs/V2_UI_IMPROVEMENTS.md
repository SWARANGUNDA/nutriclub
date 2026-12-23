# SVH 360 / NutriClub — V2 UI/UX Improvements

- **Owner Dashboard (`ClubAdminDashboard.tsx`)**: Reorganized from 16 flat KPIs into **4 clear sections** (`Section A — Today's Operations`, `Section B — Action Required`, `Section C — Business Performance`, `Section D — Coach & Trial Performance`) + **9 Quick Actions** + **Simple Daily Mode** toggle.
- **Coach Dashboard (`CoachNetworkPage.tsx`)**: Clean **Personal Mode / Coach Mode** switch, **Monthly Reward Milestone Progress Widget** (qualified, current milestone, remaining, `%` progress bar, lifetime count), and embedded ephemeral **Coach AI**.
- **Customer Dashboard (`CustomerDashboard.tsx` & `PromotionalCarousel.tsx`)**: Preserves **exact 3-item primary navigation (`Progress | Reports | Attendance`)**, eligibility-filtered Promotional Carousel hiding trial offers from active monthly members, responsive `min-w-0` grid tracks verified across `320px`–`1920px`.
- **Accessibility & Themes**: Emerald/forest/mint palette, Light & Dark modes, Large-Text mode, reduced-motion CSS & `<MotionConfig reducedMotion="user">`, loading skeletons, error alert banners, zero overlapping menus.
