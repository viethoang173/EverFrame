import { useState } from 'react'
import { aspectOf, imageUrl } from '../drive.js'
import DriveImage from './DriveImage.jsx'
import { IconCheck } from './Icons.jsx'

// Một ô ảnh: giữ sẵn chỗ đúng tỉ lệ, hiện bản mờ siêu nhỏ trước rồi ảnh nét hiện dần lên
export default function PhotoTile({ file, index, token, selecting, selected, onClick }) {
  const [ratio, setRatio] = useState(() => aspectOf(file))

  // Metadata đôi khi sai chiều xoay -> chỉnh lại theo kích thước thật khi ảnh tải xong
  const onLoad = (e) => {
    const { naturalWidth: w, naturalHeight: h } = e.currentTarget
    if (w && h && Math.abs(w / h - ratio) > 0.05) setRatio(w / h)
  }

  return (
    <button
      className={`tile ${selected ? 'is-selected' : ''}`}
      style={{ aspectRatio: ratio, animationDelay: `${Math.min(index, 16) * 35}ms` }}
      onClick={onClick}
      title={file.name}
    >
      <span className="tile-ph" style={{ backgroundImage: `url("${imageUrl(file, 48)}")` }} />
      <DriveImage file={file} size={720} token={token} loading="lazy" onLoad={onLoad} />
      {selecting && <span className="tile-check"><IconCheck width={14} height={14} /></span>}
    </button>
  )
}
