# Portable inquiry API

The site contact form posts JSON to `POST /api/inquiry`.

The core logic lives in `handler.mjs` and `mail.mjs`. It uses the standard `Request` / `Response` API and `fetch`, so the same functions can run on Cloudflare Pages or a generic Node server.

## Endpoint

- Method: `POST`
- Path: `/api/inquiry`
- Content-Type: `application/json`
- Fields: `name`, `email`, `phone` (optional), `subject`, `message`
- Honeypot: ignore or leave empty `website`

Success: `201 {"ok":true,"id":...}` when the inquiry is stored and/or mailed.  
Validation error: `400 {"ok":false,"error":"..."}`  
If no store and no mail are configured: `503 {"ok":false,"error":"Inquiry mail is not configured. ..."}`

Submissions are saved to the local SQLite database (or Cloudflare D1 when `DB` is bound) first. Mail is optional: if a store is available, a missing mail setup does not fail the request. The inbox is `GET /api/inquiries` (header `x-admin-token`) and the admin page is `#admin`.

## Environment

Set one mail path:

- `RESEND_API_KEY` and `MAIL_FROM`
- or `SMTP_HOST`, `SMTP_PORT` (default 587), `SMTP_USER`, `SMTP_PASS`, and `MAIL_FROM`

Optional: `MAIL_TO` (defaults to `admin@so-fine.com.cn`).

For Cloudflare Pages, bind a D1 database as `DB` and set `SOFINE_ADMIN_TOKEN`. For the Node server, inquiries are stored in `server/data/sofine.db` (or `INQUIRY_DB_PATH`).

SMTP uses Node's `net`/`tls` (`smtp-node.mjs`) and is available from the Node entry. On Cloudflare Pages, use Resend.

## Cloudflare Pages

`functions/api/inquiry.js` is a thin adapter around `handleInquiryRequest`. Set the environment variables in the Pages project.

## Generic Node server

```sh
MAIL_FROM='SO-FINE <noreply@example.com>' MAIL_TO='admin@so-fine.com.cn' \
RESEND_API_KEY='re_...' PORT=8787 node inquiry/node-entry.mjs
```

Or mount the same handler on an existing HTTP server:

```js
import { handleInquiryRequest } from './handler.mjs'

const response = await handleInquiryRequest(request, process.env, {
  clientKey: req.socket.remoteAddress,
  smtpAvailable: true
})
```

`server/index.mjs` already mounts `POST /api/inquiry` this way.
