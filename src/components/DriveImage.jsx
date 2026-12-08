import { useEffect, useState } from 'react'
import { fetchImageBlobUrl, imageUrl } from '../drive.js'

// Hiển thị ảnh Drive: thử link thumbnail trước, lỗi thì tải qua API bằng token. Ảnh hiện dần khi tải xong.
export default function DriveImage({ file, size, token, className = '', onLoad, ...props }) {
  const [src, setSrc] = useState(() => imageUrl(file, size))
  const [failed, setFailed] = useState(false)
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    setSrc(imageUrl(file, size))
    setFailed(false)
    setLoaded(false)
  }, [file, size])

  useEffect(() => {
    if (!failed) return
    if (!token) {
      const fallback = `https://drive.google.com/thumbnail?id=${file.id}&sz=w${size}`
      if (src !== fallback) setSrc(fallback)
      return
    }
    const ctrl = new AbortController()
    let blobUrl
    fetchImageBlobUrl(file.id, token, ctrl.signal)
      .then((u) => { blobUrl = u; setSrc(u) })
      .catch(() => {})
    return () => {
      ctrl.abort()
      if (blobUrl) URL.revokeObjectURL(blobUrl)
    }
  }, [failed, file, size, token])

  return (
    <img
      src={src}
      alt={file.name}
      referrerPolicy="no-referrer"
      draggable={false}
      className={`fade-img ${loaded ? 'is-loaded' : ''} ${className}`}
      onLoad={(e) => { setLoaded(true); onLoad?.(e) }}
      onError={() => setFailed(true)}
      {...props}
    />
  )
}
