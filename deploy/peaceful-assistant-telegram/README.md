# peaceful-assistant-telegram (Cloudflare Worker)

Live URL: https://peaceful-assistant-telegram.peacefulmotors.workers.dev

Deployed Dec 17 2026 as version 2, replacing the default "Hello World" template that had been live since Aug 18 2026.

## Routes

- GET /health, GET /, GET /webhook: status JSON (booleans only, never secret values)
- POST / and POST /webhook: Telegram webhook updates
- POST or GET /macrodroid, /phone/missed-call, /phone/sms, /phone/intake: MacroDroid phone events
- GET /macrodroid/events: last phone events (requires the MacroDroid secret)

## MacroDroid auth

Send the secret as header X-MacroDroid-Secret, header Authorization: Bearer, or query ?key=.
Payload fields: type (missed_call, sms, intake, voicemail), from or number, name, text or message.
Accepts JSON, form-urlencoded, query string, or plain text.
Same type and sender within 60 seconds is treated as a duplicate.

## Owner settings in Cloudflare (Workers and Pages, peaceful-assistant-telegram, Settings, Variables and Secrets)

- TELEGRAM_BOT_TOKEN (secret), required
- OWNER_CHAT_ID (plain), required for alerts and to lock the bot to the owner
- MACRODROID_SECRET (secret), required for the MacroDroid endpoints
- ANTHROPIC_API_KEY (secret), optional, enables Claude chat replies
- TELEGRAM_WEBHOOK_SECRET (secret), optional
- CLAUDE_MODEL, DAILY_MESSAGE_LIMIT, SYSTEM_PROMPT (plain), optional

KV binding CHAT_HISTORY is bound to peaceful-motors-telegram-bot-history.

This Worker never messages customers. It replies only inside Telegram and alerts only the owner chat.
