# Site chat

A small chat on naoiselaw.com that answers questions about Naoise from one reviewed fact sheet, using the Claude API. It is switched off until the settings below exist.

## Files

| Path | What it does |
|---|---|
| `src/app/api/chat/route.ts` | The endpoint: switch, input checks, replies |
| `src/lib/chat/public-index.md` | The only facts the model may use. Committing it publishes it |
| `src/lib/chat/prompt.ts` | Instructions to the model |
| `src/lib/persona.ts` | The shared voice: name, greeting and persona, also for the simulator |
| `src/lib/claude/` | Shared Claude library: model, daily visitor limit, optional spend guard |
| `src/components/chat-widget.tsx` | The widget, with its own `CHAT_ENABLED` constant |

## Settings

Names and explanations are in `.env.example`. The server needs `CHAT_ENABLED=true` and `ANTHROPIC_API_KEY`. `CHAT_MODEL` is optional: `claude-haiku-5-5` (default) or `claude-sonnet-5-5`.

Set a monthly spend limit in the Claude Console: that is the hard cap. An optional second cap needs all of `CHAT_MONTHLY_BUDGET_USD`, `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`.

## `POST /api/chat`

```json
{ "message": "Where did you study?", "sessionId": "optional", "history": [] }
```

Answers `{ "response", "sessionId", "timestamp", "suggestions" }`. Only the visitor's last three questions are used from `history`.

| Status | Code | Meaning |
|---|---|---|
| 400 | `INVALID_JSON`, `INVALID_MESSAGE`, `MESSAGE_TOO_LONG`, `INVALID_HISTORY` | Bad input. Messages are 500 characters at most |
| 403 | `FORBIDDEN_ORIGIN` | Sent from another website |
| 413, 415 | `BODY_TOO_LARGE`, `UNSUPPORTED_MEDIA_TYPE` | Over 64 KB, or not JSON |
| 429 | `RATE_LIMIT_EXCEEDED`, `DAILY_LIMIT_EXCEEDED` | 10 a minute and 20 a day per visitor, counted per server instance unless the optional guard is set up |
| 503 | `CHAT_DISABLED`, `BUDGET_EXHAUSTED`, `AI_SERVICE_ERROR` | Off, out of budget, or unavailable |

## Tests

No network call leaves the machine: the model and the counter store are faked.

```
node --import ./src/lib/testing/register.mjs --test "src/lib/**/*.test.ts"
```
