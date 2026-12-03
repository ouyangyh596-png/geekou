export const PRIVACY_REQUIRED = 'Please confirm the inquiry privacy notice.'
export const TURNSTILE_REQUIRED = 'Please complete the security verification and submit again.'
export const TURNSTILE_UNAVAILABLE = 'Security verification is temporarily unavailable. Please try again later.'
export const INQUIRY_ACTION = 'inquiry'

const retryableTokenErrors = new Set(['missing-input-response', 'invalid-input-response', 'timeout-or-duplicate', 'bad-request'])
const serviceErrors = new Set(['missing-input-secret', 'invalid-input-secret', 'internal-error'])

export async function verifyInquiryTurnstile(token, env, options) {
  const secret = typeof env.TURNSTILE_SECRET_KEY === 'string' ? env.TURNSTILE_SECRET_KEY.trim() : ''
  const required = Boolean(secret) || env.SOFINE_REQUIRE_TURNSTILE === 'true' || Boolean(env.VITE_TURNSTILE_SITE_KEY)
  if (!required) return null
  if (!secret) {
    console.warn('Inquiry verification: missing server key')
    return {status: 503, error: TURNSTILE_UNAVAILABLE}
  }
  if (typeof token !== 'string' || !token || token.length > 2048) return {status: 400, error: TURNSTILE_REQUIRED}
  try {
    const verifyFetch = options.verifyFetch || ((url, init) => globalThis.fetch(url, init))
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 5000)
    const response = await verifyFetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({secret, response: token}),
      // Do not forward the private key on redirects. Older Pages runtimes lack redirect: 'error'.
      redirect: 'manual',
      signal: controller.signal
    }).then(async response => ({
      status: response.status,
      ok: response.ok,
      result: response.status >= 300 && response.status < 400 ? null : await response.json()
    })).finally(() => clearTimeout(timeout))
    if (response.result === null) {
      console.warn('Inquiry verification: unexpected redirect', response.status)
      return {status: 503, error: TURNSTILE_UNAVAILABLE}
    }
    const {result} = response
    const codes = Array.isArray(result['error-codes']) ? result['error-codes'] : []
    const serviceCode = codes.find(code => serviceErrors.has(code))
    if (serviceCode || (!response.ok && !(response.status === 400 && codes.some(code => retryableTokenErrors.has(code))))) {
      console.warn('Inquiry verification: provider rejected request', serviceCode || response.status)
      return {status: 503, error: TURNSTILE_UNAVAILABLE}
    }
    if (!response.ok || result.success !== true || result.action !== INQUIRY_ACTION || result.hostname !== options.expectedHostname) {
      return {status: 400, error: TURNSTILE_REQUIRED}
    }
    return null
  } catch (error) {
    console.warn('Inquiry verification: provider request failed', error?.name === 'AbortError' ? 'timeout' : 'request-error')
    return {status: 503, error: TURNSTILE_UNAVAILABLE}
  }
}
