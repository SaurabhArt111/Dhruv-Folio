// Reads width/height straight from file headers, no native dependencies.
// Images: PNG, JPEG, GIF, WebP, AVIF/HEIC, SVG.  Video: MP4 / MOV / M4V (rotation aware).
// WebM and anything unknown return null; the browser reports those sizes later (see client lib/media.js).
import fs from 'fs'
import path from 'path'

const u32 = (b, o) => b.readUInt32BE(o)

function png(b) { return b.length > 24 && b.toString('latin1', 1, 4) === 'PNG' ? { width: u32(b, 16), height: u32(b, 20) } : null }
function gif(b) { return b.toString('latin1', 0, 3) === 'GIF' ? { width: b.readUInt16LE(6), height: b.readUInt16LE(8) } : null }

function jpeg(b) {
  if (b[0] !== 0xff || b[1] !== 0xd8) return null
  let o = 2, orient = 1
  while (o + 9 < b.length) {
    if (b[o] !== 0xff) { o++; continue }
    const m = b[o + 1]
    if (m === 0xff) { o++; continue }
    if (m === 0xd8 || (m >= 0xd0 && m <= 0xd7) || m === 0x01) { o += 2; continue }
    const len = b.readUInt16BE(o + 2)
    if (m === 0xe1 && b.toString('latin1', o + 4, o + 8) === 'Exif') { // EXIF orientation (5-8 means rotated 90°)
      const t = o + 10, le = b.toString('latin1', t, t + 2) === 'II'
      const r16 = (p) => (le ? b.readUInt16LE(p) : b.readUInt16BE(p)), r32 = (p) => (le ? b.readUInt32LE(p) : b.readUInt32BE(p))
      try {
        const n = r16(t + r32(t + 4))
        for (let i = 0; i < n; i++) { const e = t + r32(t + 4) + 2 + i * 12; if (r16(e) === 0x0112) orient = r16(e + 8) }
      } catch { /* ignore */ }
    }
    if ((m >= 0xc0 && m <= 0xcf) && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) {
      let height = b.readUInt16BE(o + 5), width = b.readUInt16BE(o + 7)
      if (orient >= 5 && orient <= 8) [width, height] = [height, width]
      return { width, height }
    }
    o += 2 + len
  }
  return null
}

function webp(b) {
  if (b.toString('latin1', 0, 4) !== 'RIFF' || b.toString('latin1', 8, 12) !== 'WEBP') return null
  const k = b.toString('latin1', 12, 16)
  if (k === 'VP8X') return { width: 1 + b.readUIntLE(24, 3), height: 1 + b.readUIntLE(27, 3) }
  if (k === 'VP8L') { const v = b.readUInt32LE(21); return { width: (v & 0x3fff) + 1, height: ((v >> 14) & 0x3fff) + 1 } }
  if (k === 'VP8 ') return { width: b.readUInt16LE(26) & 0x3fff, height: b.readUInt16LE(28) & 0x3fff }
  return null
}

function isobmffImage(b) { // AVIF / HEIC: find the first 'ispe' box
  if (b.toString('latin1', 4, 8) !== 'ftyp') return null
  const i = b.indexOf('ispe', 0, 'latin1')
  return i > 0 ? { width: u32(b, i + 8), height: u32(b, i + 12) } : null
}

function svg(b) {
  const t = b.toString('utf8', 0, Math.min(b.length, 4096))
  if (!/<svg[\s>]/i.test(t)) return null
  const tag = t.match(/<svg[^>]*>/i)?.[0] || ''
  const num = (a) => { const m = tag.match(new RegExp(`\\s${a}\\s*=\\s*["']\\s*([\\d.]+)\\s*(px)?\\s*["']`, 'i')); return m ? parseFloat(m[1]) : 0 }
  let width = num('width'), height = num('height')
  if (!width || !height) { const vb = tag.match(/viewBox\s*=\s*["']\s*[-\d.]+[\s,]+[-\d.]+[\s,]+([\d.]+)[\s,]+([\d.]+)/i); if (vb) { width = parseFloat(vb[1]); height = parseFloat(vb[2]) } }
  return width && height ? { width: Math.round(width), height: Math.round(height) } : null
}

/** Walk MP4 boxes on disk (moov may sit at the end of the file) and read the first video track's tkhd. */
function mp4(fd, size) {
  const head = Buffer.alloc(16)
  const read = (pos, len) => { const buf = Buffer.alloc(len); fs.readSync(fd, buf, 0, len, pos); return buf }
  const boxes = (start, end, cb) => {
    let pos = start
    while (pos + 8 <= end) {
      fs.readSync(fd, head, 0, 16, pos)
      let len = head.readUInt32BE(0), hdr = 8
      const type = head.toString('latin1', 4, 8)
      if (len === 1) { len = Number(head.readBigUInt64BE(8)); hdr = 16 } else if (len === 0) len = end - pos
      if (len < hdr) return
      if (cb(type, pos + hdr, pos + len) === true) return
      pos += len
    }
  }
  let out = null
  boxes(0, size, (type, s, e) => {
    if (type !== 'moov') return false
    boxes(s, e, (t2, s2, e2) => {
      if (t2 !== 'trak') return false
      boxes(s2, e2, (t3, s3) => {
        if (t3 !== 'tkhd') return false
        const ver = read(s3, 1)[0]
        const off = ver === 1 ? 88 : 76 // matrix at 40 (v0) / 52 (v1), width/height right after it
        const d = read(s3, off + 8)
        const mat = ver === 1 ? 52 : 40
        const a = d.readInt32BE(mat), bb = d.readInt32BE(mat + 4)
        const w = d.readUInt32BE(off) / 65536, h = d.readUInt32BE(off + 4) / 65536
        if (w > 0 && h > 0) { out = Math.abs(bb) > Math.abs(a) ? { width: Math.round(h), height: Math.round(w) } : { width: Math.round(w), height: Math.round(h) }; return true }
        return false
      })
      return !!out
    })
    return true
  })
  return out
}

/** -> { width, height } or null */
export function probeFile(file) {
  let fd
  try {
    fd = fs.openSync(file, 'r')
    const size = fs.fstatSync(fd).size
    const ext = path.extname(file).toLowerCase()
    if (['.mp4', '.mov', '.m4v'].includes(ext)) return mp4(fd, size)
    const buf = Buffer.alloc(Math.min(size, 1024 * 1024))
    fs.readSync(fd, buf, 0, buf.length, 0)
    return png(buf) || jpeg(buf) || gif(buf) || webp(buf) || isobmffImage(buf) || svg(buf) || null
  } catch { return null } finally { if (fd !== undefined) try { fs.closeSync(fd) } catch { /* noop */ } }
}

export const ORIENTATIONS = ['landscape', 'portrait', 'square']
/** width/height → 'landscape' | 'portrait' | 'square' ('' when unknown) */
export function orientationOf(width, height) {
  if (!width || !height) return ''
  const r = width / height
  return r > 1.08 ? 'landscape' : r < 0.92 ? 'portrait' : 'square'
}
