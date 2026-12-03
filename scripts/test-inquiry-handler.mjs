import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { handleInquiryRequest, processInquiry } from '../inquiry/handler.mjs'
import { MAIL_NOT_CONFIGURED, isMailConfigured } from '../inquiry/mail.mjs'
import { localizeInquiryError, safeInquiryError } from '../src/inquiry-errors.js'

const valid = {
  name: 'Ada Lovelace',
  email: 'ada@example.com',
  phone: '+86-574-8716-7701',
  subject: 'Material inquiry',
  message: 'Please send the relevant product details.'
}

assert.equal(isMailConfigured({}), false)
assert.equal(isMailConfigured({ RESEND_API_KEY: 're_test', MAIL_FROM: 'SO-FINE <noreply@example.com>' }), true)
assert.equal(isMailConfigured({ SMTP_HOST: 'smtp.example.com', SMTP_USER: 'user', SMTP_PASS: 'pass', MAIL_FROM: 'noreply@example.com' }), false, 'SMTP alone is not enough on a non-Node adapter')
assert.equal(isMailConfigured({ SMTP_HOST: 'smtp.example.com', SMTP_USER: 'user', SMTP_PASS: 'pass', MAIL_FROM: 'noreply@example.com' }, { smtpAvailable: true }), true)

const unconfigured = await processInquiry(valid, {})
assert.equal(unconfigured.status, 503)
assert.equal(unconfigured.body.ok, false)
assert.equal(unconfigured.body.error, MAIL_NOT_CONFIGURED)

const saved = []
const stored = await processInquiry(valid, {}, {
  store: {
    async save(inquiry) {
      saved.push(inquiry)
      return { id: 17 }
    }
  }
})
assert.equal(stored.status, 201)
assert.deepEqual(stored.body, { ok: true, id: 17 })
assert.equal(saved.length, 1)
assert.equal(saved[0].email, valid.email)

const savedAfterMailFail = await processInquiry(valid, { RESEND_API_KEY: 're_test', MAIL_FROM: 'SO-FINE <noreply@example.com>' }, {
  store: { async save() { return { id: 18 } } },
  fetch: async () => new Response('nope', { status: 401 })
})
assert.equal(savedAfterMailFail.status, 201)
assert.deepEqual(savedAfterMailFail.body, { ok: true, id: 18 })

const honeypot = await processInquiry({ ...valid, website: 'https://spam.example' }, {})
assert.deepEqual(honeypot, { status: 201, body: { ok: true } })

const invalid = await processInquiry({ ...valid, email: 'not-an-email' }, {})
assert.equal(invalid.status, 400)
assert.equal(invalid.body.error, 'Please provide a valid email address.')

let sent = null
const resendEnv = { RESEND_API_KEY: 're_test', MAIL_FROM: 'SO-FINE <noreply@example.com>', MAIL_TO: 'admin@so-fine.com.cn' }
const sentMail = await processInquiry(valid, resendEnv, {
  fetch: async (url, options) => {
    sent = { url, options }
    return new Response(JSON.stringify({ id: 'email_1' }), { status: 200 })
  }
})
assert.equal(sentMail.status, 201)
assert.equal(sent.url, 'https://api.resend.com/emails')
const payload = JSON.parse(sent.options.body)
assert.equal(payload.to[0], 'admin@so-fine.com.cn')
assert.equal(payload.reply_to, valid.email)
assert.match(payload.subject, /Material inquiry/)
assert.match(payload.text, /Ada Lovelace/)
assert.equal(sent.options.headers.Authorization, 'Bearer re_test')

const failedMail = await processInquiry(valid, resendEnv, {
  fetch: async () => new Response('nope', { status: 401 })
})
assert.equal(failedMail.status, 502)
assert.equal(failedMail.body.error, 'Unable to send the inquiry email. Please try again later.')

const request = body => new Request('https://so-fine.local/api/inquiry', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body)
})

const calls = []
const protectedEnv = { TURNSTILE_SECRET_KEY: 'mock_turnstile_secret' }
const validProtected = { ...valid, privacyAccepted: true, turnstileToken: 'mock_token' }
const protectedOptions = {
  requirePrivacy: true,
  isRateLimited: () => false,
  store: { async save() { calls.push('save'); return { id: 52 } } },
  verifyFetch: async (url, options) => {
    calls.push('verify')
    assert.equal(url, 'https://challenges.cloudflare.com/turnstile/v0/siteverify')
    assert.equal(options.headers['Content-Type'], 'application/json')
    assert.equal(options.redirect, 'manual')
    assert.deepEqual(JSON.parse(options.body), {secret: 'mock_turnstile_secret', response: 'mock_token'})
    return Response.json({ success: true, action: 'inquiry', hostname: 'so-fine.local' })
  }
}
assert.equal((await handleInquiryRequest(request(valid), protectedEnv, protectedOptions)).status, 400)
assert.equal((await handleInquiryRequest(request({ ...valid, privacyAccepted: true }), protectedEnv, protectedOptions)).status, 400)
assert.equal((await handleInquiryRequest(request(validProtected), { SOFINE_REQUIRE_TURNSTILE: 'true' }, protectedOptions)).status, 503)
assert.deepEqual(calls, [])
for (const response of [
  { success: false },
  { success: true, action: 'other-form', hostname: 'so-fine.local' },
  { success: true, action: 'inquiry', hostname: 'other.example' }
]) {
  const refused = await handleInquiryRequest(request(validProtected), protectedEnv, {
    ...protectedOptions, verifyFetch: async () => Response.json(response)
  })
  assert.equal(refused.status, 400)
}
for (const [code, expected] of [['invalid-input-secret', 503], ['invalid-input-response', 400], ['timeout-or-duplicate', 400]]) {
  const rejected = await handleInquiryRequest(request(validProtected), protectedEnv, {
    ...protectedOptions,
    verifyFetch: async () => Response.json({success: false, 'error-codes': [code]}, {status: 400})
  })
  assert.equal(rejected.status, expected)
}
const redirected = await handleInquiryRequest(request(validProtected), protectedEnv, {
  ...protectedOptions,
  verifyFetch: async () => new Response(null, {status: 302, headers: {Location: 'https://example.com/'}})
})
assert.equal(redirected.status, 503)
const unavailable = await handleInquiryRequest(request(validProtected), protectedEnv, {
  ...protectedOptions, verifyFetch: async () => { throw new Error('offline') }
})
assert.equal(unavailable.status, 503)
assert.deepEqual(calls, [])
const protectedSuccess = await handleInquiryRequest(request(validProtected), protectedEnv, protectedOptions)
assert.equal(protectedSuccess.status, 201)
assert.deepEqual(await protectedSuccess.json(), { ok: true, id: 52 })
assert.deepEqual(calls, ['verify', 'save'])
const originalFetch = globalThis.fetch
try {
  globalThis.fetch = async function () {
    assert.equal(this, globalThis, 'Workers fetch needs its global receiver')
    return Response.json({success: false, 'error-codes': ['invalid-input-response']}, {status: 400})
  }
  const refused = await handleInquiryRequest(request(validProtected), protectedEnv, {
    ...protectedOptions, verifyFetch: undefined
  })
  assert.equal(refused.status, 400)
} finally {
  globalThis.fetch = originalFetch
}


const httpUnconfigured = await handleInquiryRequest(request(valid), {})
assert.equal(httpUnconfigured.status, 503)
assert.deepEqual(await httpUnconfigured.json(), { ok: false, error: MAIL_NOT_CONFIGURED })

const httpValid = await handleInquiryRequest(request(valid), resendEnv, {
  fetch: async () => new Response('{}', { status: 200 })
})
assert.equal(httpValid.status, 201)
assert.deepEqual(await httpValid.json(), { ok: true })

const method = await handleInquiryRequest(new Request('https://so-fine.local/api/inquiry', { method: 'GET' }), {})
assert.equal(method.status, 405)

const tooLarge = await handleInquiryRequest(new Request('https://so-fine.local/api/inquiry', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', 'Content-Length': String(65 * 1024) },
  body: 'x'
}), {})
assert.equal(tooLarge.status, 413)

assert.equal(safeInquiryError({ error: MAIL_NOT_CONFIGURED }, 'fallback'), MAIL_NOT_CONFIGURED)
assert.match(localizeInquiryError(MAIL_NOT_CONFIGURED, 'zh'), /询盘邮件尚未配置/)

const main = readFileSync(new URL('../src/main.jsx', import.meta.url), 'utf8')
assert.match(main, /fetch\('\/api\/inquiry', \{ method: 'POST'/)
assert.match(main, /className="inquiry-honeypot"/)
assert.doesNotMatch(main, /fetch\('\/api\/inquiries', \{ method: 'POST'/)

console.log('Portable inquiry handler, store, mail configuration and form wiring passed')
