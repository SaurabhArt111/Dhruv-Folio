/**
 * Minimal server-sent-events reader over fetch (so we can POST a body or send an auth header,
 * keeping private tokens out of URLs). Reconnects with back-off until closed.
 *
 *   const stop = liveStream('/api/x', { method: 'POST', body }, { onEvent(name, data), onState(up) })
 */
export function liveStream(url, init = {}, { onEvent, onState } = {}) {
  let stopped = false
  let ctrl = null
  let wait = 1500
  let timer = 0

  const run = async () => {
    if (stopped) return
    ctrl = new AbortController()
    try {
      const headers = { Accept: 'text/event-stream', ...(init.headers || {}) }
      let body
      if (init.body !== undefined) { headers['Content-Type'] = 'application/json'; body = JSON.stringify(init.body) }
      const res = await fetch(url, { method: init.method || 'GET', headers, body, signal: ctrl.signal, cache: 'no-store' })
      if (!res.ok || !res.body) {
        // 4xx (other than rate limiting) means "nothing to follow": stop retrying
        if (res.status >= 400 && res.status < 500 && res.status !== 429) { onState?.(false); return }
        throw new Error(`stream ${res.status}`)
      }
      onState?.(true)
      wait = 1500
      const reader = res.body.getReader()
      const dec = new TextDecoder()
      let buf = ''
      for (;;) {
        const { value, done } = await reader.read()
        if (done) break
        buf += dec.decode(value, { stream: true })
        let i
        while ((i = buf.indexOf('\n\n')) >= 0) {
          const chunk = buf.slice(0, i); buf = buf.slice(i + 2)
          let name = 'message'; const data = []
          for (const line of chunk.split('\n')) {
            if (line.startsWith('event:')) name = line.slice(6).trim()
            else if (line.startsWith('data:')) data.push(line.slice(5).trimStart())
          }
          if (!data.length) continue
          try { onEvent?.(name, JSON.parse(data.join('\n'))) } catch { /* bad frame */ }
        }
      }
      throw new Error('stream ended')
    } catch {
      if (stopped) return
      onState?.(false)
      timer = setTimeout(run, wait)
      wait = Math.min(wait * 2, 30000)
    }
  }
  run()
  return () => { stopped = true; clearTimeout(timer); ctrl?.abort() }
}

/** Calls fn at most once every `ms` (leading edge). */
export function throttle(fn, ms) {
  let last = 0
  return (...a) => { const n = Date.now(); if (n - last >= ms) { last = n; fn(...a) } }
}
