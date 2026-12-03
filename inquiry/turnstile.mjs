export const PRIVACY_REQUIRED = 'Please confirm the inquiry privacy notice.'
export const TURNSTILE_REQUIRED = 'Please complete the security verification and submit again.'
export const TURNSTILE_UNAVAILABLE = 'Security verification is temporarily unavailable. Please try again later.'
export const INQUIRY_ACTION = 'inquiry'

export async function verifyInquiryTurnstile(token, env, options) {
  const secret = typeof env.TURNSTILE_SECRET_KEY === 'string' ? env.TURNSTILE_SECRET_KEY.trim() : ''
  const required = Boolean(secret) || env.SOFINE_REQUIRE_TURNSTILE === 'true' || Boolean(env.VITE_TURNSTILE_SITE_KEY)
  if (!required) return null
  if (!secret) return {status: 503, error: TURNSTILE_UNAVAILABLE}
  if (typeof token !== 'string' || !token || token.length > 2048) return {status: 400, error: TURNSTILE_REQUIRED}
  try {
    const response = await (options.verifyFetch || globalThis.fetch)('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body: new URLSearchParams({secret, response: token}),
      redirect: 'error',
      signal: AbortSignal.timeout(5000)
    })
    if (!response.ok) return {status: 503, error: TURNSTILE_UNAVAILABLE}
    const result = await response.json()
    if (result.success !== true || result.action !== INQUIRY_ACTION || result.hostname !== options.expectedHostname) {
      return {status: 400, error: TURNSTILE_REQUIRED}
    }
    return null
  } catch {
    return {status: 503, error: TURNSTILE_UNAVAILABLE}
  }
}
