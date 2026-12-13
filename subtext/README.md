# Subtext

Mobile web app (PWA): upload an exported WhatsApp or Telegram chat, answer two quick
questions, and get a report on what the messages are really saying — excuses, stories
that don't match, red / yellow / green flags, stats, key moments and month-by-month
patterns. A chat box at the bottom answers free-form questions about the conversation
with Claude.

Russian and English UI (auto-detected, switchable on the start screen).

## How it works

| Part | Where | Notes |
|---|---|---|
| Chat import | `js/parse.js`, `js/zip.js` | WhatsApp `.zip` / `.txt` (iOS + Android, any date format, RU/EN system lines) and Telegram Desktop `result.json`. ZIPs are read in the browser with `DecompressionStream`; media inside the archive is never loaded. |
| Analysis | `js/analyze.js`, `js/lexicon.js` | Runs entirely in the browser. Finds the month things changed, then compares "before" and "after": excuses, reply speed, late-night silence, goodnights, affection, defensiveness, cancelled plans, one-word answers, new names, and contradicting stories. |
| Text | `js/i18n.js` | All strings, RU plurals and he/she forms. |
| UI | `js/app.js`, `css/app.css` | Screens: start → who is it → two questions → loading → report (Relationship / Stats / Moments / Patterns) + "Ask about your messages". |
| AI answers | `api/ask.php` | Sends the question plus the chat (or, for long chats, the relevant excerpt) to Claude. Without a server the app answers from the report instead. |
| PWA | `manifest.webmanifest`, `sw.js` | Installable, works offline; on Android it appears in the share sheet, so WhatsApp → Export chat → Subtext works directly. |

Privacy: the chat never leaves the device unless the user asks the AI a question.

## Run locally

```bash
cd subtext
php -S localhost:8000          # or any static server (AI then falls back to offline answers)
# open http://localhost:8000/ — "Try the example" loads a built-in demo chat
# http://localhost:8000/?demo   jumps straight to the demo report
```

## Enable the AI chat

```bash
cd subtext/api
composer install
export ANTHROPIC_API_KEY=sk-ant-...     # or copy config.example.php to config.php
```

`api/.htaccess` keeps `vendor/`, `composer.*` and `config.php` private on Apache. The
endpoint has a simple per-IP hourly limit (`rate_limit_per_hour` in the config).

## Tests

```bash
cd subtext && node --test tests/*.test.mjs
```

## Export a chat

- **WhatsApp:** open the chat → tap the name → Export chat → Without media → Save to Files, then pick the file in Subtext (on Android: share straight to Subtext).
- **Telegram:** Telegram Desktop → ⋮ → Export chat history → format JSON → pick `result.json`.

Subtext looks for patterns in text. It isn't proof of anything.
