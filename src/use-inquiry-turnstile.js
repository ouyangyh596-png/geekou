import { useEffect, useRef, useState } from 'react'

const SCRIPT = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
let loading
function loadWidget() {
  if (window.turnstile) return Promise.resolve(window.turnstile)
  if (loading) return loading
  loading = new Promise((resolve, reject) => {
    const script = Object.assign(document.createElement('script'), {src: SCRIPT, async: true})
    const fail = () => {
      clearTimeout(timeout)
      script.remove()
      reject(new Error('Turnstile unavailable'))
    }
    const timeout = setTimeout(fail, 12000)
    script.onerror = fail
    script.onload = () => {
      if (!window.turnstile) return fail()
      clearTimeout(timeout)
      resolve(window.turnstile)
    }
    document.head.append(script)
  }).catch(error => {
    loading = undefined
    throw error
  })
  return loading
}

export function useInquiryTurnstile(sitekey, lang) {
  const container = useRef(null)
  const widget = useRef(null)
  const [token, setToken] = useState('')
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    if (!sitekey) return
    let active = true
    setToken('')
    setFailed(false)
    loadWidget().then(api => {
      if (!active || !container.current) return
      widget.current = api.render(container.current, {
        sitekey, action: 'inquiry', language: lang === 'zh' ? 'zh-CN' : 'en',
        callback: value => { if (active) { setToken(value); setFailed(false) } },
        'expired-callback': () => { if (active) setToken('') },
        'error-callback': () => { if (active) { setToken(''); setFailed(true) } }
      })
    }).catch(() => { if (active) setFailed(true) })
    return () => {
      active = false
      if (widget.current !== null) window.turnstile?.remove(widget.current)
      widget.current = null
    }
  }, [sitekey, lang])
  function reset() {
    setToken('')
    if (widget.current !== null) window.turnstile?.reset(widget.current)
  }
  return { container, token, failed, reset }
}
