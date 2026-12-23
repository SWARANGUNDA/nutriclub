# SVH 360 / NutriClub — V2 AI Privacy & Ephemeral Memory

- **Zero Persistent AI Chat History**: No chat-archive tables exist in `0017`. `V2AiChatPanel.tsx` holds conversation messages solely in React component state (`useState`), automatically wiping them on:
  - Page refresh
  - Logout / new login
  - Account switch / club switch / role switch
  - Clicking **End & Clear Session**
- **Zero Prompt/Response Logging**: `ai-gateway/index.ts` logs neither prompts nor responses nor images; `ai_usage_counters` stores only minimal counters (`club_id`, `user_id`, `feature_type`, `usage_period`, `request_count`, `success_count`, `failure_count`, `approx_tokens`).
- **Consent Enforcement**: AI queries verify active `ai_processing` consent before executing.
- **Temporary Food Images**: Compressed client-side in memory for single-meal estimation and discarded after processing.
- **External Provider Retention**: Do **not** assume free-tier external Gemini API disables provider-side logging; restrict free-tier external API calls to synthetic data until paid/enterprise privacy terms are reviewed (`docs/V2_OPEN_DECISIONS.md`).
