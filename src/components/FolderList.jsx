import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../auth.jsx'
import { useFolderImages } from '../useFolderImages.js'
import DriveImage from './DriveImage.jsx'
import { IconArrowRight, IconImage, IconLock, IconSearch } from './Icons.jsx'

function FolderCard({ folder, index }) {
  const { token, email } = useAuth()
  const { status, files, needsToken } = useFolderImages(folder.link, token, email)
  const covers = files?.slice(0, 3) || []
  const imgToken = needsToken ? token : null
  const locked = status === 'locked' || status === 'token'

  return (
    <Link
      to={`/folder/${index}`}
      className={`folder-card ${locked ? 'is-locked' : ''}`}
      style={{ animationDelay: `${Math.min(index, 12) * 70}ms` }}
    >
      <div className={`cover cover-${Math.max(covers.length, 1)}`}>
        {status === 'loading' && <div className="shimmer" />}
        {status === 'ok' && covers.map((f) => (
          <DriveImage key={f.id} file={f} size={700} token={imgToken} loading="lazy" />
        ))}
        {status === 'ok' && covers.length === 0 && (
          <div className="cover-empty"><IconImage width={34} height={34} /><span>Album trống</span></div>
        )}
        {locked && (
          <div className="cover-locked">
            <span className="cover-lock-badge"><IconLock width={24} height={24} /></span>
            <span>{token ? 'Bạn chưa được chia sẻ' : 'Đăng nhập để xem'}</span>
          </div>
        )}
        {status === 'error' && <div className="cover-empty">Không tải được album</div>}

        <span className="cover-chip">
          {status === 'ok' && <><IconImage width={13} height={13} /> {files.length}</>}
          {status === 'loading' && '…'}
          {locked && <><IconLock width={12} height={12} /> Riêng tư</>}
          {status === 'error' && 'Lỗi'}
        </span>

        <div className="cover-caption">
          <h3>{folder.folder}</h3>
          <span className="cover-cta">Xem album <IconArrowRight width={14} height={14} /></span>
        </div>
      </div>
    </Link>
  )
}

// Đọc ảnh của một album (dùng chung cache với thẻ album) rồi báo lên cho chồng polaroid
function CollageSource({ folder, index, onReady }) {
  const { token, email } = useAuth()
  const { status, files, needsToken } = useFolderImages(folder.link, token, email)
  useEffect(() => {
    if (status === 'ok' && files.length) onReady(index, { files: files.slice(0, 4), imgToken: needsToken ? token : null })
    else if (status !== 'loading') onReady(index, null)
  }, [status, files, needsToken, token])
  return null
}

// Chồng ảnh polaroid ở phần mở đầu, lấy từ album đầu tiên xem được
function HeroCollage({ folders }) {
  const [sources, setSources] = useState({})
  const onReady = useCallback((i, v) => setSources((s) => (s[i] === v ? s : { ...s, [i]: v })), [])
  const candidates = folders.slice(0, 6)
  const pick = candidates.map((_, i) => sources[i]).find(Boolean)
  const picks = pick?.files || []

  return (
    <div className="collage" aria-hidden="true">
      {candidates.map((f, i) => <CollageSource key={i} folder={f} index={i} onReady={onReady} />)}
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className={`polaroid p${i}`}>
          <div className="polaroid-img">
            {picks[i] ? (
              <DriveImage file={picks[i]} size={600} token={pick.imgToken} />
            ) : (
              <div className="polaroid-blank" />
            )}
          </div>
        </div>
      ))}
    </div>
  )
}

export default function FolderList({ folders }) {
  const [query, setQuery] = useState('')
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return folders
      .map((f, i) => ({ ...f, index: i }))
      .filter((f) => !q || f.folder.toLowerCase().includes(q))
  }, [folders, query])

  return (
    <>
      <section className="hero">
        <div className="hero-text">
          <p className="eyebrow"><span className="eyebrow-dot" /> Bộ sưu tập ảnh</p>
          <h1>Những khoảnh khắc <em>đáng nhớ</em></h1>
          <p className="hero-sub">
            Mỗi album là một câu chuyện. Chọn một album để xem lại, tải về hoặc chia sẻ những bức ảnh yêu thích.
          </p>
          <div className="hero-stats">
            <div><b>{folders.length}</b><span>album</span></div>
            <div className="hero-stats-sep" />
            <div><b>Drive</b><span>lưu trữ</span></div>
          </div>
        </div>
        <HeroCollage folders={folders} />
      </section>

      <div className="section-head">
        <h2>Tất cả album</h2>
        {folders.length > 4 && (
          <label className="search">
            <IconSearch width={18} height={18} />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Tìm album…" />
          </label>
        )}
      </div>

      {folders.length === 0 && <div className="notice">Chưa có album nào trong danh sách.</div>}
      {folders.length > 0 && filtered.length === 0 && <div className="notice">Không tìm thấy album phù hợp.</div>}

      <div className="folder-grid">
        {filtered.map((f) => <FolderCard key={f.index} folder={f} index={f.index} />)}
      </div>
    </>
  )
}
