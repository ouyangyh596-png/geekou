import { getAdminToken, isAuthorizedToken } from '../../../server/admin-auth.mjs'
import { jsonResponse } from '../../../inquiry/handler.mjs'
import { storeFromEnv } from '../../../inquiry/store.mjs'

function isAdmin(request, env) {
  const expected = getAdminToken(env)
  if (!env?.SOFINE_ADMIN_TOKEN) return false
  return isAuthorizedToken(request.headers.get('x-admin-token'), expected)
}

export function onRequestOptions() {
  return jsonResponse(204, null, { 'Access-Control-Allow-Headers': 'Content-Type, x-admin-token' })
}

export async function onRequestPatch(context) {
  if (!isAdmin(context.request, context.env)) return jsonResponse(401, { ok: false, error: 'Unauthorized' })
  const store = storeFromEnv(context.env)
  if (!store) return jsonResponse(503, { ok: false, error: 'Inquiry store is not configured.' })
  let data
  try {
    data = await context.request.json()
  } catch {
    return jsonResponse(400, { ok: false, error: 'Invalid JSON.' })
  }
  await store.updateStatus(context.params.id, data?.status)
  return jsonResponse(200, { ok: true })
}
