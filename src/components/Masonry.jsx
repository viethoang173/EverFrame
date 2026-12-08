import { useEffect, useMemo, useRef, useState } from 'react'

// Số cột theo bề rộng khung
const colsFor = (w) => (w >= 1180 ? 4 : w >= 820 ? 3 : 2)

// Lưới masonry: xếp từng ảnh vào cột đang thấp nhất -> thứ tự đọc từ trái sang phải, trên xuống dưới
export default function Masonry({ items, getRatio, renderItem, className = '' }) {
  const ref = useRef(null)
  const [cols, setCols] = useState(() => colsFor(window.innerWidth - 80))

  useEffect(() => {
    const ro = new ResizeObserver(([entry]) => setCols(colsFor(entry.contentRect.width)))
    ro.observe(ref.current)
    return () => ro.disconnect()
  }, [])

  const columns = useMemo(() => {
    const out = Array.from({ length: cols }, () => ({ h: 0, items: [] }))
    items.forEach((item, i) => {
      const col = out.reduce((a, b) => (b.h < a.h - 0.01 ? b : a))
      col.items.push({ item, i })
      col.h += 1 / Math.max(getRatio(item), 0.2)
    })
    return out
  }, [items, cols, getRatio])

  return (
    <div ref={ref} className={`masonry ${className}`}>
      {columns.map((c, ci) => (
        <div className="masonry-col" key={ci}>
          {c.items.map(({ item, i }) => renderItem(item, i))}
        </div>
      ))}
    </div>
  )
}
