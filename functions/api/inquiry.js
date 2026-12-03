import { handleInquiryRequest } from '../../inquiry/handler.mjs'

function clientKey(request) {
  return request.headers.get('cf-connecting-ip')
    || request.headers.get('x-forwarded-for')?.split(',')[0]?.trim()
    || 'unknown'
}

export function onRequestOptions() {
  return handleInquiryRequest(new Request('https://so-fine.local/api/inquiry', { method: 'OPTIONS' }), {})
}

export function onRequestPost(context) {
  return handleInquiryRequest(context.request, context.env, { clientKey: clientKey(context.request), requirePrivacy: true })
}

export function onRequest() {
  return handleInquiryRequest(new Request('https://so-fine.local/api/inquiry', { method: 'GET' }), {})
}
