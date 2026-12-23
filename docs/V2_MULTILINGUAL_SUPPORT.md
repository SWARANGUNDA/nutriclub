# SVH 360 / NutriClub — V2 Multilingual Support (`en` / `te` / `hi` + Tenglish AI)

- **Expanded Translation Catalogs**: `src/locales/en/translation.json`, `src/locales/te/translation.json`, and `src/locales/hi/translation.json` now include `v2.*` sections covering Owner Dashboard sections, Simple Daily Mode, Daily Combo/Trial/Monthly plans, Coach Personal/Coach modes & reward milestones, AI ephemeral memory & no-subscription notices, Asset-vs-COGS finance terms, and empty/error/saved states.
- **AI Language Detection (`detectAiLanguage`)**: Detects Telugu script (`\u0C00–\u0C7F`), Hindi script (`\u0900–\u097F`), natural **Tenglish** keywords (`naa`, `entha`, `taggindi`, `eppudu`, `inka`, `mandi`, `kavali`, etc.), and English.
- **WhatsApp Dues Reminders**: Generates manual `wa.me` payment reminders in Telugu, English, and Hindi (`buildDuesWhatsappReminder`).
- **Owner-Triggered Printable PDF Reports**: Renders `Noto Sans Telugu` / `Noto Sans Devanagari` / `Inter` fonts cleanly for `en`, `te`, and `hi`.
- **Remaining Gap (Honest Note)**: Some legacy P5–P13 secondary sub-page strings and form validation messages remain English-only and can be migrated incrementally to translation keys.
