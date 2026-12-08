import { useCallback, useEffect, useRef, useState } from 'react'
import { canTrash, downloadFile, driveFileUrl, formatDateTime, imageUrl, photoDate } from '../drive.js'
import DriveImage from './DriveImage.jsx'
import {
  IconChevronLeft, IconChevronRight, IconClose, IconDownload, IconExternal, IconTrash,
  IconReset, IconRotateLeft, IconRotateRight, IconZoomIn, IconZoomOut,
} from './Icons.jsx'

const MIN_SCALE = 1
const MAX_SCALE = 6
const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
const INITIAL = { scale: 1, rotate: 0, x: 0, y: 0 }

export default function Lightbox({ images, index, token, downloadToken, paused, onChange, onClose, onDelete }) {
  const img = images[index]
  const total = images.length
  const stripRef = useRef(null)
  const stageRef = useRef(null)

  const [view, setView] = useState(INITIAL)
  const [dragging, setDragging] = useState(false)
  const [downloading, setDownloading] = useState(false)

  // Hướng chuyển ảnh để chạy hiệu ứng trượt
  const prevIndex = useRef(index)
  const dir = index === prevIndex.current ? 0
    : (index > prevIndex.current && !(prevIndex.current === 0 && index === total - 1)) || (prevIndex.current === total - 1 && index === 0) ? 1 : -1
  useEffect(() => { prevIndex.current = index }, [index])
  const taken = photoDate(img)

  const download = async () => {
    if (downloading) return
    setDownloading(true)
    try { await downloadFile(img, downloadToken) } finally { setDownloading(false) }
  }
  const viewRef = useRef(view)
  viewRef.current = view

  // Trạng thái con trỏ (chuột / ngón tay) cho kéo, vuốt, pinch
  const pointers = useRef(new Map())
  const gesture = useRef(null)
  const moved = useRef(false)

  const prev = useCallback(() => onChange((index - 1 + total) % total), [index, total, onChange])
  const next = useCallback(() => onChange((index + 1) % total), [index, total, onChange])

  // Toạ độ điểm so với tâm stage
  const toStage = (clientX, clientY) => {
    const r = stageRef.current.getBoundingClientRect()
    return { x: clientX - (r.left + r.width / 2), y: clientY - (r.top + r.height / 2) }
  }

  // Zoom quanh một điểm (toạ độ so với tâm stage) để điểm đó đứng yên
  const zoomAt = useCallback((nextScale, point = { x: 0, y: 0 }) => {
    setView((v) => {
      const s = clamp(nextScale, MIN_SCALE, MAX_SCALE)
      if (s === 1) return { ...v, scale: 1, x: 0, y: 0 }
      const k = s / v.scale
      return { ...v, scale: s, x: point.x - (point.x - v.x) * k, y: point.y - (point.y - v.y) * k }
    })
  }, [])

  const zoomBy = useCallback((factor) => zoomAt(viewRef.current.scale * factor), [zoomAt])
  const rotateBy = useCallback((deg) => setView((v) => ({ ...v, rotate: v.rotate + deg })), [])
  const reset = useCallback(() => setView(INITIAL), [])

  // Đổi ảnh -> reset zoom/xoay
  useEffect(() => { setView(INITIAL) }, [index])

  // Bàn phím
  useEffect(() => {
    if (paused) return
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
      else if (e.key === 'ArrowLeft') prev()
      else if (e.key === 'ArrowRight') next()
      else if (e.key === '+' || e.key === '=') zoomBy(1.4)
      else if (e.key === '-' || e.key === '_') zoomBy(1 / 1.4)
      else if (e.key === '0') reset()
      else if (e.key === 'r') rotateBy(90)
      else if (e.key === 'R') rotateBy(-90)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [paused, onClose, prev, next, zoomBy, reset, rotateBy])

  useEffect(() => {
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = '' }
  }, [])

  // Lăn chuột để zoom (cần passive: false để chặn cuộn trang)
  useEffect(() => {
    const el = stageRef.current
    const onWheel = (e) => {
      e.preventDefault()
      const factor = Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0025))
      zoomAt(viewRef.current.scale * factor, toStage(e.clientX, e.clientY))
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [zoomAt])

  // Đo kích thước stage để ảnh xoay 90° vẫn vừa khung
  useEffect(() => {
    const el = stageRef.current
    const ro = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect
      el.style.setProperty('--stage-w', `${width}px`)
      el.style.setProperty('--stage-h', `${height}px`)
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  // Cuộn dải ảnh nhỏ + tải trước ảnh kế tiếp
  useEffect(() => {
    stripRef.current?.querySelector('.active')?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' })
    if (!token) {
      [images[(index + 1) % total], images[(index - 1 + total) % total]].forEach((f) => {
        const p = new Image()
        p.referrerPolicy = 'no-referrer'
        p.src = imageUrl(f, 2400)
      })
    }
  }, [index])

  // ----- Pointer: kéo khi đã zoom, vuốt khi chưa zoom, pinch bằng 2 ngón -----
  const onPointerDown = (e) => {
    if (e.button !== undefined && e.button !== 0) return
    stageRef.current.setPointerCapture(e.pointerId)
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    moved.current = false
    const pts = [...pointers.current.values()]
    if (pts.length === 1) {
      gesture.current = { type: 'pan', startX: e.clientX, startY: e.clientY, origin: { ...viewRef.current } }
    } else if (pts.length === 2) {
      const [a, b] = pts
      const center = toStage((a.x + b.x) / 2, (a.y + b.y) / 2)
      gesture.current = { type: 'pinch', dist: Math.hypot(a.x - b.x, a.y - b.y), center, origin: { ...viewRef.current } }
    }
    setDragging(true)
  }

  const onPointerMove = (e) => {
    if (!pointers.current.has(e.pointerId)) return
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    const g = gesture.current
    if (!g) return
    if (g.type === 'pan') {
      const dx = e.clientX - g.startX
      const dy = e.clientY - g.startY
      if (Math.abs(dx) + Math.abs(dy) > 4) moved.current = true
      if (g.origin.scale > 1) setView((v) => ({ ...v, x: g.origin.x + dx, y: g.origin.y + dy }))
    } else if (g.type === 'pinch') {
      const [a, b] = [...pointers.current.values()]
      moved.current = true
      const s = clamp(g.origin.scale * (Math.hypot(a.x - b.x, a.y - b.y) / g.dist), MIN_SCALE, MAX_SCALE)
      const k = s / g.origin.scale
      setView((v) => ({
        ...v,
        scale: s,
        x: s === 1 ? 0 : g.center.x - (g.center.x - g.origin.x) * k,
        y: s === 1 ? 0 : g.center.y - (g.center.y - g.origin.y) * k,
      }))
    }
  }

  const onPointerUp = (e) => {
    const g = gesture.current
    pointers.current.delete(e.pointerId)
    // Vuốt ngang khi chưa zoom -> chuyển ảnh
    if (g?.type === 'pan' && g.origin.scale === 1 && e.pointerType !== 'mouse') {
      const dx = e.clientX - g.startX
      if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(e.clientY - g.startY)) (dx > 0 ? prev : next)()
    }
    if (pointers.current.size === 0) {
      gesture.current = null
      setDragging(false)
    } else {
      // Còn 1 ngón sau pinch -> chuyển sang kéo
      const [p] = [...pointers.current.values()]
      gesture.current = { type: 'pan', startX: p.x, startY: p.y, origin: { ...viewRef.current } }
    }
  }

  // Bấm vào vùng trống (không kéo) -> đóng
  const onStageClick = (e) => {
    if (moved.current) return
    if (e.target === stageRef.current) onClose()
  }

  const onDoubleClick = (e) => {
    if (viewRef.current.scale > 1) reset()
    else zoomAt(2.5, toStage(e.clientX, e.clientY))
  }

  const odd = Math.abs(view.rotate / 90) % 2 === 1
  const zoomed = view.scale > 1

  return (
    <div className="lightbox" role="dialog" aria-modal="true">
      <div className="lb-backdrop" onClick={onClose} />
      <div className="lb-ambient" aria-hidden="true">
        <img key={img.id} src={imageUrl(img, 64)} alt="" referrerPolicy="no-referrer" />
      </div>

      <div className="lb-top">
        <span className="lb-counter">{index + 1} / {total}</span>
        <span className="lb-name">
          <b>{img.name}</b>
          {taken && <span className="lb-date">{formatDateTime(taken)}</span>}
        </span>
        <div className="lb-actions">
          <button className={`lb-icon ${downloading ? 'is-busy' : ''}`} onClick={download} title="Tải ảnh gốc về máy">
            <IconDownload />
          </button>
          {onDelete && canTrash(img) && (
            <button className="lb-icon lb-icon-danger" onClick={() => onDelete(img)} title="Xoá ảnh">
              <IconTrash />
            </button>
          )}
          <a className="lb-icon" href={driveFileUrl(img.id)} target="_blank" rel="noreferrer" title="Mở trên Drive">
            <IconExternal />
          </a>
          <button className="lb-icon" onClick={onClose} title="Đóng (Esc)"><IconClose /></button>
        </div>
      </div>

      <div
        ref={stageRef}
        className={`lb-stage ${zoomed ? 'is-zoomed' : ''} ${dragging ? 'is-dragging' : ''}`}
        onClick={onStageClick}
        onDoubleClick={onDoubleClick}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        <div
          className={`lb-transform ${odd ? 'rot-odd' : ''}`}
          style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.scale}) rotate(${view.rotate}deg)` }}
        >
          <div key={img.id} className={`lb-slide ${dir > 0 ? 'from-right' : dir < 0 ? 'from-left' : ''}`}>
            <DriveImage file={img} size={2400} token={token} className="lb-img" />
          </div>
        </div>
      </div>

      {total > 1 && !zoomed && (
        <>
          <button className="lb-nav lb-prev" onClick={prev} aria-label="Ảnh trước"><IconChevronLeft width={26} height={26} /></button>
          <button className="lb-nav lb-next" onClick={next} aria-label="Ảnh sau"><IconChevronRight width={26} height={26} /></button>
        </>
      )}

      <div className="lb-toolbar">
        <button className="lb-tool" onClick={() => zoomBy(1 / 1.4)} disabled={view.scale <= MIN_SCALE} title="Thu nhỏ (−)">
          <IconZoomOut />
        </button>
        <button className="lb-zoom-label" onClick={reset} title="Về 100% (0)">{Math.round(view.scale * 100)}%</button>
        <button className="lb-tool" onClick={() => zoomBy(1.4)} disabled={view.scale >= MAX_SCALE} title="Phóng to (+)">
          <IconZoomIn />
        </button>
        <span className="lb-sep" />
        <button className="lb-tool" onClick={() => rotateBy(-90)} title="Xoay trái (Shift+R)"><IconRotateLeft /></button>
        <button className="lb-tool" onClick={() => rotateBy(90)} title="Xoay phải (R)"><IconRotateRight /></button>
        <span className="lb-sep" />
        <button className="lb-tool" onClick={reset} disabled={view.scale === 1 && view.rotate === 0} title="Khôi phục (0)">
          <IconReset />
        </button>
      </div>

      {total > 1 && (
        <div className="lb-strip" ref={stripRef}>
          {images.map((f, i) => (
            <button key={f.id} className={`lb-thumb ${i === index ? 'active' : ''}`} onClick={() => onChange(i)}>
              <DriveImage file={f} size={160} token={token} loading="lazy" />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
