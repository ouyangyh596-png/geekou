import { BODY_LIMIT_BYTES, validateInquiry } from '../server/request-validation.mjs'
import { isMailConfigured, MAIL_NOT_CONFIGURED, sendInquiryMail } from './mail.mjs'
import { storeFromEnv } from './store.mjs'
import { PRIVACY_REQUIRED, verifyInquiryTurnstile } from './turnstile.mjs'

export const METHOD_NOT_ALLOWED = 'Method not allowed.'
export const HONEYPOT_FIELD = 'website'

const RATE_LIMIT = 10
const RATE_WINDOW_MS = 10 * 60 * 1000
const inquiryAttempts = new Map()

export function jsonResponse(status, body, headers = {}) {
  const responseHeaders = {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'POST,OPTIONS',
    ...headers
  }
  return new Response(body == null ? null : JSON.stringify(body), { status, headers: responseHeaders })
}

export function isInquiryRateLimited(clientKey = 'unknown') {
  const now = Date.now()
  const key = clientKey && String(clientKey).trim() ? String(clientKey).trim() : 'unknown'
  const attempts = (inquiryAttempts.get(key) || []).filter(timestamp => now - timestamp < RATE_WINDOW_MS)
  if (attempts.length >= RATE_LIMIT) {
    inquiryAttempts.set(key, attempts)
    return true
  }
  attempts.push(now)
  inquiryAttempts.set(key, attempts)
  return false
}

function honeypotFilled(data) {
  const raw = data?.[HONEYPOT_FIELD]
  return typeof raw === 'string' && raw.trim() !== ''
}

export async function processInquiry(data, env = {}, options = {}) {
  if (honeypotFilled(data)) return { status: 201, body: { ok: true } }

  const validation = validateInquiry(data)
  if (!validation.ok) return { status: 400, body: { ok: false, error: validation.error } }

  const store = storeFromEnv(env, options)
  let saved = null
  if (store) {
    try {
      saved = await store.save(validation.value)
    } catch {
      return { status: 502, body: { ok: false, error: 'Unable to save the inquiry. Please try again later.' } }
    }
  }

  const mailConfigured = isMailConfigured(env, options)
  if (mailConfigured) {
    try {
      await sendInquiryMail(validation.value, env, options)
    } catch (error) {
      if (saved) {
        const body = { ok: true }
        if (saved.id) body.id = saved.id
        return { status: 201, body }
      }
      const status = Number(error?.status) || 502
      const message = status === 503 && error?.message ? error.message : 'Unable to send the inquiry email. Please try again later.'
      return { status, body: { ok: false, error: message } }
    }
  } else if (!saved) {
    return { status: 503, body: { ok: false, error: options.mailError || MAIL_NOT_CONFIGURED } }
  }

  const body = { ok: true }
  if (saved?.id) body.id = saved.id
  return { status: 201, body }
}

export async function readJsonBody(request) {
  const declaredLength = Number(request.headers.get('content-length'))
  if (Number.isFinite(declaredLength) && declaredLength > BODY_LIMIT_BYTES) {
    const error = new Error('Request body is too large.')
    error.status = 413
    throw error
  }

  const raw = await request.arrayBuffer()
  if (raw.byteLength > BODY_LIMIT_BYTES) {
    const error = new Error('Request body is too large.')
    error.status = 413
    throw error
  }

  try {
    return JSON.parse(new TextDecoder().decode(raw) || '{}')
  } catch {
    const error = new Error('Invalid JSON.')
    error.status = 400
    throw error
  }
}

export async function handleInquiryRequest(request, env = {}, options = {}) {
  if (request.method === 'OPTIONS') return jsonResponse(204, null)
  if (request.method !== 'POST') return jsonResponse(405, { ok: false, error: METHOD_NOT_ALLOWED })

  const limited = options.isRateLimited
    ? options.isRateLimited()
    : isInquiryRateLimited(options.clientKey)
  if (limited) return jsonResponse(429, { ok: false, error: 'Too many inquiry attempts. Please try again later.' })

  let data
  try {
    data = await readJsonBody(request)
  } catch (error) {
    return jsonResponse(error.status || 400, { ok: false, error: error.message || 'Invalid JSON.' })
  }

  if (!honeypotFilled(data)) {
    if (options.requirePrivacy && data?.privacyAccepted !== true) {
      return jsonResponse(400, { ok: false, error: PRIVACY_REQUIRED })
    }
    const challenge = await verifyInquiryTurnstile(data?.turnstileToken, env, {
      ...options, expectedHostname: new URL(request.url).hostname
    })
    if (challenge) return jsonResponse(challenge.status, { ok: false, error: challenge.error })
  }

  const result = await processInquiry(data, env, options)
  return jsonResponse(result.status, result.body)
}
