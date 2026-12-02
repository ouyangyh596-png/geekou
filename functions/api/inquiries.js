import { getAdminToken, isAuthorizedToken } from '../../server/admin-auth.mjs'
import { handleInquiryRequest, jsonResponse } from '../../inquiry/handler.mjs'
import { storeFromEnv } from '../../inquiry/store.mjs'

function clientKey(request) {
  return request.headers.get('cf-connecting-ip')
    || request.headers.get('x-forwarded-for')?.split(',')[0]?.trim()
    || 'unknown'
}

function isAdmin(request, env) {
  const expected = getAdminToken(env)
  // Never fall back to the local dev token on Cloudflare.
  if (!env?.SOFINE_ADMIN_TOKEN) return false
  return isAuthorizedToken(request.headers.get('x-admin-token'), expected)
}

export function onRequestOptions() {
  return jsonResponse(204, null, { 'Access-Control-Allow-Headers': 'Content-Type, x-admin-token' })
}

export async function onRequestGet(context) {
  if (!isAdmin(context.request, context.env)) return jsonResponse(401, { ok: false, error: 'Unauthorized' })
  const store = storeFromEnv(context.env)
  if (!store) return jsonResponse(503, { ok: false, error: 'Inquiry store is not configured.' })
  const inquiries = await store.list()
  return jsonResponse(200, { ok: true, inquiries })
}

export function onRequestPost(context) {
  return handleInquiryRequest(context.request, context.env, { clientKey: clientKey(context.request) })
}
