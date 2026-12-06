import { EventEmitter } from 'events'

/**
 * In-process live channel for enquiry chat (server-sent events).
 * Events: { type: 'message' | 'typing' | 'status' | 'presence', id, from?, ... }
 * Single-process only: if you run several server instances, put Redis pub/sub behind `publish`.
 */
export const bus = new EventEmitter()
bus.setMaxListeners(0)
export const publish = (evt) => bus.emit('evt', { at: Date.now(), ...evt })

// how many visitor tabs are watching each enquiry right now
const watching = new Map()
export const isOnline = (id) => (watching.get(String(id)) || 0) > 0
function watch(ids, d) {
  for (const id of ids) {
    const before = isOnline(id)
    const n = (watching.get(id) || 0) + d
    n > 0 ? watching.set(id, n) : watching.delete(id)
    if (before !== isOnline(id)) publish({ type: 'presence', id, online: isOnline(id) })
  }
}

const perIp = new Map()
const MAX_PER_IP = 6

/** Open an SSE stream. `accept(evt)` returns the data to send for an event, or null to skip. */
export function openStream(req, res, { accept, visitorIds = [] }) {
  const ip = req.ip || 'x'
  if ((perIp.get(ip) || 0) >= MAX_PER_IP) return res.status(429).json({ error: 'Too many live connections.' })
  perIp.set(ip, (perIp.get(ip) || 0) + 1)
  res.status(200)
  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8')
  res.setHeader('Cache-Control', 'no-cache, no-transform')
  res.setHeader('Connection', 'keep-alive')
  res.setHeader('X-Accel-Buffering', 'no') // nginx: do not buffer
  res.flushHeaders?.()
  const send = (event, data) => { res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`); res.flush?.() }
  send('ready', { ok: true, retry: 3000 })
  const onEvt = async (evt) => {
    try { const out = await accept(evt); if (out) send(out.event || evt.type, out.data ?? evt) } catch { /* skip this event */ }
  }
  bus.on('evt', onEvt)
  watch(visitorIds, +1)
  const beat = setInterval(() => { res.write(': ping\n\n'); res.flush?.() }, 25000)
  const close = () => {
    clearInterval(beat); bus.off('evt', onEvt); watch(visitorIds, -1)
    const n = (perIp.get(ip) || 1) - 1; n > 0 ? perIp.set(ip, n) : perIp.delete(ip)
  }
  res.on('close', close) // not req: for POST requests req 'close' fires once the body is read
  return send
}
