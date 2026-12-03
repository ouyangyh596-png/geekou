const safeError = /^(?:Please confirm the inquiry privacy notice\.|Please complete the security verification and submit again\.|Security verification is temporarily unavailable\. Please try again later\.|Invalid inquiry payload\.|Please complete all required fields\.|Please provide a valid email address\.|Request body is too large\.|Too many inquiry attempts\. Please try again later\.|Method not allowed\.|Inquiry mail is not configured\. Set RESEND_API_KEY or SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, MAIL_FROM, and MAIL_TO\.|SMTP sending requires a Node server\. Set RESEND_API_KEY for this host\.|Unable to save the inquiry\. Please try again later\.|Unable to send the inquiry email\. Please try again later\.|(?:name|email|phone|subject|message) must be (?:text\.|\d+ characters or fewer\.))$/

export function safeInquiryError(payload, fallback) {
  const error = typeof payload?.error === 'string' ? payload.error.trim() : ''
  return error.length <= 200 && safeError.test(error) ? error : fallback
}

export async function readInquiryError(response, fallback) {
  try {
    return safeInquiryError(await response.json(), fallback)
  } catch {
    return fallback
  }
}

export function localizeInquiryError(error, language) {
  if (language !== 'zh') return error;
  const messages = {
    'Please confirm the inquiry privacy notice.': '请勾选确认询盘隐私说明。',
    'Please complete the security verification and submit again.': '请完成人机验证后再提交。',
    'Security verification is temporarily unavailable. Please try again later.': '暂时无法进行人机验证，请稍后再试。',
    'Invalid inquiry payload.': '咨询内容格式无效。',
    'Please complete all required fields.': '请填写所有必填项。',
    'Please provide a valid email address.': '请输入有效的电子邮箱地址。',
    'Request body is too large.': '提交的内容过大。',
    'Too many inquiry attempts. Please try again later.': '咨询提交过于频繁，请稍后再试。',
    'Method not allowed.': '不支持该请求方法。',
    'Inquiry mail is not configured. Set RESEND_API_KEY or SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, MAIL_FROM, and MAIL_TO.': '询盘邮件尚未配置。请设置 RESEND_API_KEY，或设置 SMTP_HOST、SMTP_PORT、SMTP_USER、SMTP_PASS、MAIL_FROM 和 MAIL_TO。',
    'SMTP sending requires a Node server. Set RESEND_API_KEY for this host.': 'SMTP 发送需要 Node 服务器。请在此环境设置 RESEND_API_KEY。',
    'Unable to save the inquiry. Please try again later.': '无法保存询盘，请稍后再试。',
    'Unable to send the inquiry email. Please try again later.': '无法发送询盘邮件，请稍后再试。'
  };
  const match = error.match(/^(name|email|phone|subject|message) must be (text\.|(\d+) characters or fewer\.)$/);
  if (match) return `${{name:'姓名',email:'电子邮箱',phone:'电话',subject:'主题',message:'留言'}[match[1]]}${match[3] ? `不得超过 ${match[3]} 个字符。` : '必须为文本。'}`;
  return messages[error] || error;
}
