const API_KEY = import.meta.env.VITE_GOOGLE_API_KEY

// Lấy folder ID từ link Drive: /folders/<id>, ?id=<id>, hoặc chính là ID
export function extractFolderId(link = '') {
  const m = link.match(/\/folders\/([\w-]+)/) || link.match(/[?&]id=([\w-]+)/)
  if (m) return m[1]
  return /^[\w-]{10,}$/.test(link.trim()) ? link.trim() : null
}

// Link ảnh theo kích thước: ưu tiên thumbnailLink do API trả về, nếu không có thì dùng link thumbnail công khai
export function imageUrl(file, size = 400) {
  if (file.thumbnailLink) return file.thumbnailLink.replace(/=s\d+(-[\w-]+)?$/, `=s${size}`)
  return `https://drive.google.com/thumbnail?id=${file.id}&sz=w${size}`
}

// Tải ảnh qua API bằng token (dùng khi link thumbnail không mở được với folder hạn chế)
export async function fetchImageBlobUrl(fileId, token, signal) {
  const res = await fetch(`https://www.googleapis.com/drive/v3/files/${fileId}?alt=media`, {
    headers: { Authorization: `Bearer ${token}` },
    signal,
  })
  if (!res.ok) throw new Error(`Không tải được ảnh (${res.status})`)
  return URL.createObjectURL(await res.blob())
}

export class DriveAccessError extends Error {}
export class TokenError extends Error {}

async function listWith(folderId, { token, signal }) {
  const files = []
  let pageToken = ''
  do {
    const params = new URLSearchParams({
      q: `'${folderId}' in parents and mimeType contains 'image/' and trashed = false`,
      fields: 'nextPageToken, files(id, name, mimeType, thumbnailLink, createdTime, imageMediaMetadata(width, height, rotation, time), capabilities/canTrash)',
      orderBy: 'name',
      pageSize: '1000',
      supportsAllDrives: 'true',
      includeItemsFromAllDrives: 'true',
    })
    if (!token) params.set('key', API_KEY)
    if (pageToken) params.set('pageToken', pageToken)
    const res = await fetch(`https://www.googleapis.com/drive/v3/files?${params}`, {
      signal,
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    })
    const data = await res.json()
    if (!res.ok) {
      if ([401, 403, 404].includes(res.status)) throw new DriveAccessError(data?.error?.message)
      throw new Error(data?.error?.message || `Lỗi Drive API (${res.status})`)
    }
    files.push(...data.files)
    pageToken = data.nextPageToken
  } while (pageToken)
  return files
}

// Folder công khai: Drive trả 404 khi đọc ẩn danh folder hạn chế, nhưng với folder rỗng thì trả danh sách rỗng.
// Vì vậy kiểm tra quyền đọc folder trước, rồi mới liệt kê ảnh.
// Trả về null nếu đọc được, ngược lại trả về { status, message } của lỗi
async function checkFolder(folderId, { token, signal }) {
  const params = new URLSearchParams({ fields: 'id', supportsAllDrives: 'true' })
  if (!token) params.set('key', API_KEY)
  const res = await fetch(`https://www.googleapis.com/drive/v3/files/${folderId}?${params}`, {
    signal,
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  })
  if (res.ok) return null
  const data = await res.json().catch(() => ({}))
  return { status: res.status, message: data?.error?.message || '' }
}

// Đã đăng nhập: đọc bằng tài khoản (để biết quyền xoá từng ảnh), lỗi thì thử đọc công khai bằng API key.
// Chưa đăng nhập: chỉ đọc công khai.
// Trả về { files, needsToken } — needsToken = true nghĩa là ảnh tải bằng token.
export async function listImages(folderId, { token, signal } = {}) {
  if (!API_KEY) throw new Error('Chưa cấu hình VITE_GOOGLE_API_KEY trong file .env')
  if (token) {
    const err = await checkFolder(folderId, { token, signal })
    if (!err) return { files: await listWith(folderId, { token, signal }), needsToken: true }
    if (err.status === 401 || /insufficient authentication scopes/i.test(err.message)) {
      throw new TokenError('Phiên đăng nhập thiếu quyền Drive hoặc đã hết hạn, vui lòng đăng nhập lại')
    }
    if (err.status !== 404) throw new Error(`Lỗi Google Drive (${err.status}): ${err.message}`)
  }
  const anonErr = await checkFolder(folderId, { signal })
  if (!anonErr) return { files: await listWith(folderId, { signal }), needsToken: false }
  // Folder riêng tư trả 404; 403 nghĩa là API key bị chặn (sai domain / chưa bật Drive API)
  if (anonErr.status === 403) throw new Error(`Lỗi API key: ${anonErr.message}`)
  throw new DriveAccessError(token ? 'Tài khoản này không có quyền xem thư mục' : 'Thư mục này bị giới hạn quyền truy cập')
}

// Cache kết quả theo folder + người dùng để trang chủ và trang thư mục không gọi lại API
const cache = new Map()
export function listImagesCached(folderId, token, userKey = '') {
  const key = `${folderId}|${token ? userKey || 'user' : ''}`
  if (!cache.has(key)) {
    const p = listImages(folderId, { token }).catch((e) => {
      cache.delete(key)
      throw e
    })
    cache.set(key, p)
  }
  return cache.get(key)
}

// Bỏ các ảnh đã xoá khỏi cache của folder
export function removeFromCache(folderId, ids) {
  const set = new Set(ids)
  for (const [key, p] of cache) {
    if (key.startsWith(`${folderId}|`)) {
      cache.set(key, p.then((r) => ({ ...r, files: r.files.filter((f) => !set.has(f.id)) })))
    }
  }
}

export function canTrash(file) {
  return !!file.capabilities?.canTrash
}

// Chuyển ảnh vào thùng rác Drive (khôi phục được trong 30 ngày)
export async function trashFile(fileId, token) {
  const res = await fetch(`https://www.googleapis.com/drive/v3/files/${fileId}?supportsAllDrives=true`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ trashed: true }),
  })
  if (!res.ok) {
    const data = await res.json().catch(() => ({}))
    throw new Error(data?.error?.message || `Không xoá được (${res.status})`)
  }
}

// Xoá nhiều ảnh, chạy song song tối đa `concurrency` request. Trả về { ok: [ids], failed: [{id, error}] }
export async function trashFiles(ids, token, { concurrency = 5, onProgress } = {}) {
  const ok = []
  const failed = []
  let i = 0
  let done = 0
  const worker = async () => {
    while (i < ids.length) {
      const id = ids[i++]
      try {
        await trashFile(id, token)
        ok.push(id)
      } catch (e) {
        failed.push({ id, error: e.message })
      }
      onProgress?.(++done, ids.length)
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, ids.length) }, worker))
  return { ok, failed }
}

// Tải nội dung file gốc (Blob) qua Drive API
export async function fetchFileBlob(file, token, signal) {
  const url = `https://www.googleapis.com/drive/v3/files/${file.id}?alt=media&supportsAllDrives=true${token ? '' : `&key=${API_KEY}`}`
  const res = await fetch(url, { signal, headers: token ? { Authorization: `Bearer ${token}` } : {} })
  if (!res.ok) throw new Error(`Không tải được ${file.name} (${res.status})`)
  return res.blob()
}

function saveBlob(blob, name) {
  const blobUrl = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = blobUrl
  a.download = name
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(blobUrl), 30_000)
}

// Tải 1 ảnh gốc về máy. Ưu tiên tải qua API (giữ đúng tên file), lỗi thì mở link tải của Drive.
export async function downloadFile(file, token) {
  try {
    saveBlob(await fetchFileBlob(file, token), file.name)
  } catch {
    window.open(`https://drive.google.com/uc?export=download&id=${file.id}`, '_blank', 'noopener')
  }
}

// Tải nhiều ảnh, nén thành 1 file .zip. Trả về { ok, failed: [{file, error}] }
export async function downloadZip(files, token, { zipName = 'anh', concurrency = 4, onProgress } = {}) {
  if (files.length === 1) {
    await downloadFile(files[0], token)
    return { ok: 1, failed: [] }
  }
  const { zip } = await import('fflate')
  const entries = {}
  const used = new Map()
  // Tên trùng -> thêm (2), (3)...
  const uniqueName = (name) => {
    const n = (used.get(name) || 0) + 1
    used.set(name, n)
    if (n === 1) return name
    const dot = name.lastIndexOf('.')
    return dot > 0 ? `${name.slice(0, dot)} (${n})${name.slice(dot)}` : `${name} (${n})`
  }
  const failed = []
  let i = 0
  let done = 0
  const worker = async () => {
    while (i < files.length) {
      const file = files[i++]
      try {
        const buf = new Uint8Array(await (await fetchFileBlob(file, token)).arrayBuffer())
        entries[uniqueName(file.name)] = [buf, { level: 0 }] // ảnh đã nén sẵn, không nén lại cho nhanh
      } catch (e) {
        failed.push({ file, error: e.message })
      }
      onProgress?.(++done, files.length)
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, files.length) }, worker))
  const ok = Object.keys(entries).length
  if (ok > 0) {
    const data = await new Promise((resolve, reject) => zip(entries, (err, out) => (err ? reject(err) : resolve(out))))
    const safe = zipName.replace(/[\\/:*?"<>|]+/g, ' ').trim() || 'anh'
    saveBlob(new Blob([data], { type: 'application/zip' }), `${safe}.zip`)
  }
  return { ok, failed }
}

export function driveFileUrl(id) {
  return `https://drive.google.com/file/d/${id}/view`
}
export function driveFolderUrl(id) {
  return `https://drive.google.com/drive/folders/${id}`
}

// Tỉ lệ khung ảnh (rộng / cao) theo metadata; xoay 90°/270° thì đảo chiều
export function aspectOf(file) {
  const m = file.imageMediaMetadata
  if (!m?.width || !m?.height) return 1
  return m.rotation % 2 === 1 ? m.height / m.width : m.width / m.height
}

// Thời điểm chụp: ưu tiên EXIF ("2026:11:28 06:12:00"), không có thì lấy ngày tải lên Drive
export function photoDate(file) {
  const t = file.imageMediaMetadata?.time
  const m = t && t.match(/^(\d{4}):(\d{2}):(\d{2})(?: (\d{2}):(\d{2}))?/)
  if (m) return new Date(+m[1], +m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0))
  return file.createdTime ? new Date(file.createdTime) : null
}

const pad = (n) => String(n).padStart(2, '0')
export const formatDate = (d) => `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`
export const formatDateTime = (d) => `${formatDate(d)} · ${pad(d.getHours())}:${pad(d.getMinutes())}`

// Khoảng ngày của album: "28/11/2026", "28 – 29/11/2026" hoặc "30/11 – 02/12/2026"
export function formatDateRange(files) {
  const days = files.map(photoDate).filter(Boolean).map((d) => new Date(d.getFullYear(), d.getMonth(), d.getDate()))
  if (!days.length) return ''
  const min = new Date(Math.min(...days))
  const max = new Date(Math.max(...days))
  if (+min === +max) return formatDate(min)
  if (min.getFullYear() !== max.getFullYear()) return `${formatDate(min)} – ${formatDate(max)}`
  if (min.getMonth() === max.getMonth()) return `${pad(min.getDate())} – ${formatDate(max)}`
  return `${pad(min.getDate())}/${pad(min.getMonth() + 1)} – ${formatDate(max)}`
}
