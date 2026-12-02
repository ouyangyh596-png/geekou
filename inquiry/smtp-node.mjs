import { connect as netConnect } from 'node:net'
import { connect as tlsConnect } from 'node:tls'

function encodeLogin(value) {
  return Buffer.from(String(value), 'utf8').toString('base64')
}

function inquiryRawMessage(inquiry, { from, to }) {
  const subject = `Website inquiry: ${inquiry.subject}`.replace(/[\r\n]+/g, ' ')
  const phone = inquiry.phone || '(not provided)'
  const body = [
    `Name: ${inquiry.name}`,
    `Email: ${inquiry.email}`,
    `Phone: ${phone}`,
    `Subject: ${inquiry.subject}`,
    '',
    inquiry.message
  ].join('\r\n')
  return [
    `From: ${from}`,
    `To: ${to}`,
    `Reply-To: ${inquiry.email}`,
    `Subject: ${subject}`,
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=utf-8',
    '',
    body
  ].join('\r\n')
}

function connectSocket({ host, port, implicitTls }) {
  return new Promise((resolve, reject) => {
    const socket = implicitTls
      ? tlsConnect({ host, port, servername: host })
      : netConnect({ host, port })
    const fail = error => {
      socket.destroy()
      reject(error)
    }
    socket.setTimeout(20000, () => fail(new Error('SMTP connection timed out.')))
    socket.once('error', fail)
    socket.once(implicitTls ? 'secureConnect' : 'connect', () => {
      socket.removeListener('error', fail)
      resolve(socket)
    })
  })
}

function attachReader(socket) {
  let buffer = ''
  const lines = []
  let waiter = null

  const consume = () => {
    if (!waiter) return
    const { resolve, reject } = waiter
    const end = buffer.indexOf('\r\n')
    if (end === -1) return
    // Wait until a complete SMTP reply (last line has a space after the code).
    const chunks = []
    let rest = buffer
    while (true) {
      const index = rest.indexOf('\r\n')
      if (index === -1) return
      const line = rest.slice(0, index)
      chunks.push(line)
      rest = rest.slice(index + 2)
      if (/^\d{3}[ ]/.test(line)) break
      if (!/^\d{3}-/.test(line)) return
    }
    buffer = rest
    waiter = null
    const last = chunks[chunks.length - 1]
    const code = Number(last.slice(0, 3))
    const text = chunks.join('\n')
    if (code >= 400) reject(Object.assign(new Error(text), { status: 502 }))
    else resolve({ code, text })
  }

  socket.on('data', chunk => {
    buffer += chunk.toString('utf8')
    consume()
  })

  return {
    read() {
      return new Promise((resolve, reject) => {
        waiter = { resolve, reject }
        consume()
      })
    },
    write(command) {
      socket.write(command + '\r\n')
    },
    async command(command, expected) {
      if (command !== null) this.write(command)
      const reply = await this.read()
      if (expected && !expected.includes(reply.code)) {
        throw Object.assign(new Error(reply.text), { status: 502 })
      }
      return reply
    }
  }
}

function upgradeToTls(socket, host) {
  return new Promise((resolve, reject) => {
    const secure = tlsConnect({ socket, servername: host })
    const fail = error => {
      secure.destroy()
      reject(error)
    }
    secure.setTimeout(20000, () => fail(new Error('SMTP TLS timed out.')))
    secure.once('error', fail)
    secure.once('secureConnect', () => {
      secure.removeListener('error', fail)
      resolve(secure)
    })
  })
}

export async function sendInquirySmtp(inquiry, config) {
  const implicitTls = config.smtpPort === 465
  let socket = await connectSocket({ host: config.smtpHost, port: config.smtpPort, implicitTls })
  let session = attachReader(socket)

  try {
    await session.command(null, [220])
    await session.command(`EHLO so-fine.com.cn`, [250])
    if (!implicitTls) {
      await session.command('STARTTLS', [220])
      socket = await upgradeToTls(socket, config.smtpHost)
      session = attachReader(socket)
      await session.command(`EHLO so-fine.com.cn`, [250])
    }
    await session.command('AUTH LOGIN', [334])
    await session.command(encodeLogin(config.smtpUser), [334])
    await session.command(encodeLogin(config.smtpPass), [235])
    await session.command(`MAIL FROM:<${config.from}>`, [250])
    await session.command(`RCPT TO:<${config.to}>`, [250, 251])
    await session.command('DATA', [354])
    socket.write(inquiryRawMessage(inquiry, config).replace(/\r?\n\\./g, '\r\n..') + '\r\n.\r\n')
    await session.command(null, [250])
    await session.command('QUIT', [221]).catch(() => {})
  } finally {
    socket.end()
  }
}
