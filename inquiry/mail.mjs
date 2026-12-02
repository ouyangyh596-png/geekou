const DEFAULT_MAIL_TO = 'admin@so-fine.com.cn'

export const MAIL_NOT_CONFIGURED = 'Inquiry mail is not configured. Set RESEND_API_KEY or SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, MAIL_FROM, and MAIL_TO.'
export const SMTP_REQUIRES_NODE = 'SMTP sending requires a Node server. Set RESEND_API_KEY for this host.'

const trim = value => typeof value === 'string' ? value.trim() : ''

export function mailConfig(env = {}) {
  const from = trim(env.MAIL_FROM)
  const to = trim(env.MAIL_TO) || DEFAULT_MAIL_TO
  const resendKey = trim(env.RESEND_API_KEY)
  const smtpHost = trim(env.SMTP_HOST)
  const smtpUser = trim(env.SMTP_USER)
  const smtpPass = env.SMTP_PASS == null ? '' : String(env.SMTP_PASS)
  return {
    from,
    to,
    resendKey,
    resend: Boolean(resendKey && from),
    smtp: Boolean(smtpHost && smtpUser && smtpPass && from),
    smtpHost,
    smtpUser,
    smtpPass,
    smtpPort: Number(env.SMTP_PORT || 587)
  }
}

export function isMailConfigured(env = {}, options = {}) {
  const config = mailConfig(env)
  if (config.resend) return true
  if (config.smtp && (options.sendMail || options.smtpAvailable)) return true
  return false
}

function inquiryText(inquiry) {
  const phone = inquiry.phone || '(not provided)'
  return [
    `Name: ${inquiry.name}`,
    `Email: ${inquiry.email}`,
    `Phone: ${phone}`,
    `Subject: ${inquiry.subject}`,
    '',
    inquiry.message
  ].join('\n')
}

async function sendWithResend(inquiry, config, fetchImpl) {
  const response = await fetchImpl('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${config.resendKey}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      from: config.from,
      to: [config.to],
      reply_to: inquiry.email,
      subject: `Website inquiry: ${inquiry.subject}`,
      text: inquiryText(inquiry)
    })
  })
  if (!response.ok) {
    const error = new Error('Unable to send the inquiry email. Please try again later.')
    error.status = 502
    throw error
  }
}

export async function sendInquiryMail(inquiry, env = {}, options = {}) {
  if (typeof options.sendMail === 'function') {
    await options.sendMail(inquiry, env)
    return
  }

  const config = mailConfig(env)
  const fetchImpl = options.fetch || globalThis.fetch

  if (config.resend) {
    await sendWithResend(inquiry, config, fetchImpl)
    return
  }

  if (config.smtp) {
    let smtp
    try {
      smtp = await import('./smtp-node.mjs')
    } catch (error) {
      const unavailable = new Error(SMTP_REQUIRES_NODE)
      unavailable.status = 503
      unavailable.cause = error
      throw unavailable
    }
    await smtp.sendInquirySmtp(inquiry, config)
    return
  }

  const error = new Error(MAIL_NOT_CONFIGURED)
  error.status = 503
  throw error
}
