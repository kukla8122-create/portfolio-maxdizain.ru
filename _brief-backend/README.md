# Automatic brief delivery

The public form lives in `/brief/`. It submits only after the visitor selects MAX, Telegram or VK and explicitly agrees to transmit the answers/contact details. Source plans/photos/videos are still sent separately. Existing draft/download/print features remain available.

## Deployment

Cloudflare Worker: `maximum-brief-delivery.kukla-8122.workers.dev`.
D1 binding: `DB`, database `maximum-brief-delivery`.
Compatibility date: `2026-12-01`; standard module worker `worker.mjs`.
Enable Workers observability without logging request contents or credentials.

Required secret bindings (never add values to this repository):

- `TG_TOKEN`, `TG_ADMIN_ID` (private chat only)
- `MAX_TOKEN`, `MAX_OWNER_ID`
- `VK_TOKEN`, `VK_OWNER_ID` (community bot sends to the owner's private account)
- `RATE_SALT`
- `MAX_API_BASE` currently configured to `https://platform-api.max.ru`, which passed delivery testing. The newer `platform-api2.max.ru` did not return usable JSON from this Worker during verification; retest before switching.

Plain binding: `ENABLED_CHANNELS=max,telegram,vk`.
Preserve `secret_text` bindings on code upload; configure D1 explicitly.

Initial schema is in `schema.sql`. No brief text or contact details are stored in D1. It stores a request UUID, content hash, salted IP hash, timestamp, outcome and provider message ID. Records older than 90 days are removed opportunistically on submission. No additional paid cron trigger is needed.

The request must originate from `https://portfolio-maxdizain.ru`, use JSON, contain an allowed channel/type, UUID, explicit consent and at most 120 KB of text. Recipient IDs are exclusively server configuration. There is a per-IP limit of 5 new attempts/10 minutes and a global limit of 100/day. CORS is not authentication; limits and the fixed recipients bound abuse.

An idempotency record is reserved before calling a messenger. Unknown delivery outcomes are never automatically resent. The browser keeps the request ID across refresh/network errors. A positive UI result requires a provider message ID and a saved sent status. A failed DB write after delivery leaves the request reserved rather than causing duplicate delivery.

VK multipart bodies are serialized to ArrayBuffer before upload so the runtime uses a known body length. Passing FormData directly timed out against VK's upload server; the fixed-length upload was tested successfully. VK upload hosts can also fail intermittently; up to four fresh upload attempts are allowed before any message is sent. The final message call is never automatically retried after an unknown outcome.

## Validation

Run `node --test _brief-backend/worker.test.mjs` and `node --check brief/app.js`.
On 2026-12-01, synthetic TXT briefs were accepted by all three messengers and returned provider message IDs. Telegram private chat and VK recipient permission were checked before sending. The form endpoint was also reachable from the owner's Windows device.

Full generated furniture briefs were also tested from the published form, including explicit consent and duplicate prevention. Seven automated tests cover input bounds, origin restrictions, upload retries and unknown-delivery deduplication.
