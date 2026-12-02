import { createServer } from 'node:http'
import { handleInquiryRequest } from './handler.mjs'
import { sendInquirySmtp } from './smtp-node.mjs'

const port = Number(process.env.PORT || 8787)

/**
 * Minimal Node host for the portable inquiry handler.
 * The same handleInquiryRequest is used by the Cloudflare Pages Function.
 *
 *   MAIL_FROM='SO-FINE <noreply@example.com>' MAIL_TO='admin@so-fine.com.cn' \
 *   RESEND_API_KEY='re_...' PORT=8787 node inquiry/node-entry.mjs
 *
 * Or set SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, and MAIL_FROM instead of RESEND_API_KEY.
 */
const server = createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || '127.0.0.1'}`)
  if (url.pathname !== '/api/inquiry') {
    res.writeHead(404, { 'Content-Type': 'application/json; charset=utf-8' })
    res.end(JSON.stringify({ ok: false, error: 'Not found' }))
    return
  }

  const headers = new Headers()
  for (const [name, value] of Object.entries(req.headers)) {
    if (value == null) continue
    headers.set(name, Array.isArray(value) ? value.join(', ') : value)
  }
  const hasBody = req.method !== 'GET' && req.method !== 'HEAD'
  const request = new Request(url, {
    method: req.method,
    headers,
    body: hasBody ? req : undefined,
    duplex: hasBody ? 'half' : undefined
  })
  const clientKey = req.socket?.remoteAddress || 'unknown'
  const response = await handleInquiryRequest(request, process.env, { clientKey, smtpAvailable: true, sendSmtp: sendInquirySmtp })
  res.writeHead(response.status, Object.fromEntries(response.headers))
  res.end(Buffer.from(await response.arrayBuffer()))
})

server.listen(port, '0.0.0.0', () => {
  console.log(`Inquiry API listening on http://0.0.0.0:${port}/api/inquiry`)
})
