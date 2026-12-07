const KEY = 'folio_token'
export const auth = { get: () => localStorage.getItem(KEY), set: (t) => localStorage.setItem(KEY, t), clear: () => localStorage.removeItem(KEY) }

export async function api(path, { method = 'GET', body, admin = false, form } = {}) {
  const headers = {}
  if (admin && auth.get()) headers.Authorization = `Bearer ${auth.get()}`
  let payload
  if (form) payload = form
  else if (body !== undefined) { headers['Content-Type'] = 'application/json'; payload = JSON.stringify(body) }
  const res = await fetch(path, { method, headers, body: payload })
  const isJson = (res.headers.get('content-type') || '').includes('json')
  const data = isJson ? await res.json() : await res.text()
  if (!res.ok) {
    if (res.status === 401 && admin) { auth.clear(); window.dispatchEvent(new Event('folio:logout')) }
    throw new Error(data?.error || `Request failed (${res.status})`)
  }
  return data
}
export const adm = (path, opts = {}) => api(`/api/admin${path}`, { ...opts, admin: true })

/** Upload with progress. items: [{file, path}] (path = relative path for folder uploads). */
export function uploadFiles(items, { mode = 'library', orientation = 'auto', onProgress } = {}) {
  return new Promise((resolve, reject) => {
    const fd = new FormData()
    fd.append('mode', mode)
    fd.append('orientation', orientation)
    fd.append('paths', JSON.stringify(items.map((i) => i.path || i.file.name)))
    items.forEach((i) => fd.append('files', i.file, i.file.name))
    const xhr = new XMLHttpRequest()
    xhr.open('POST', '/api/admin/media/upload')
    xhr.setRequestHeader('Authorization', `Bearer ${auth.get()}`)
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress?.(e.loaded / e.total)
    xhr.onload = () => {
      let data = {}
      try { data = JSON.parse(xhr.responseText) } catch { /* noop */ }
      xhr.status < 300 ? resolve(data) : reject(new Error(data.error || `Upload failed (${xhr.status})`))
    }
    xhr.onerror = () => reject(new Error('Network error during upload'))
    xhr.send(fd)
  })
}

export const isVideo = (m) => m?.kind === 'video' || /\.(mp4|webm|mov|m4v)$/i.test(m?.url || '')
