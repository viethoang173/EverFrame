import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useAuth } from '../auth.jsx'
import { canTrash, downloadZip, driveFolderUrl, extractFolderId, trashFiles } from '../drive.js'
import { useFolderImages } from '../useFolderImages.js'
import ConfirmDialog from './ConfirmDialog.jsx'
import DriveImage from './DriveImage.jsx'
import Lightbox from './Lightbox.jsx'
import { useToast } from './Toast.jsx'
import { IconArrowLeft, IconCheck, IconClose, IconDownload, IconExternal, IconLock, IconSelect, IconTrash } from './Icons.jsx'

const SKELETON_HEIGHTS = [220, 300, 180, 260, 340, 200, 280, 240, 320, 190, 270, 230]

export default function FolderView({ folders }) {
  const { index } = useParams()
  const folder = folders[Number(index)]
  const { token, email, signIn, signOut, requestWriteAccess } = useAuth()
  const { status, files, needsToken, error, removeFiles } = useFolderImages(folder?.link || '', token, email)
  const [open, setOpen] = useState(-1)
  const [signInError, setSignInError] = useState('')
  const [toastNode, showToast] = useToast()

  // Chế độ chọn nhiều ảnh
  const [selecting, setSelecting] = useState(false)
  const [selected, setSelected] = useState(() => new Set())
  const lastClicked = useRef(-1)

  // Xác nhận xoá: { ids: [] } ; tiến trình xoá
  const [confirm, setConfirm] = useState(null)
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState(null)
  const [zipping, setZipping] = useState(null) // { done, total } khi đang tải nhiều ảnh

  useEffect(() => { window.scrollTo(0, 0) }, [index])

  // Token hỏng/thiếu quyền -> đăng xuất để hiện lại nút đăng nhập
  useEffect(() => {
    if (status === 'token') {
      setSignInError(error)
      signOut()
    }
  }, [status])

  const manageable = useMemo(() => (files || []).filter(canTrash), [files])
  const canManage = manageable.length > 0

  const exitSelect = useCallback(() => {
    setSelecting(false)
    setSelected(new Set())
    lastClicked.current = -1
  }, [])

  useEffect(() => {
    if (!selecting || open >= 0 || confirm) return
    const onKey = (e) => e.key === 'Escape' && exitSelect()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [selecting, open, confirm, exitSelect])

  const doSignIn = () => {
    setSignInError('')
    signIn().catch((e) => setSignInError(e.message))
  }

  const onTileClick = (e, i) => {
    if (!selecting) return setOpen(i)
    const file = files[i]
    setSelected((prev) => {
      const next = new Set(prev)
      // Shift + click: chọn cả dải
      if (e.shiftKey && lastClicked.current >= 0) {
        const [a, b] = [Math.min(lastClicked.current, i), Math.max(lastClicked.current, i)]
        for (let k = a; k <= b; k++) next.add(files[k].id)
      } else if (next.has(file.id)) next.delete(file.id)
      else next.add(file.id)
      return next
    })
    lastClicked.current = i
  }

  const allSelected = selected.size > 0 && selected.size === (files?.length || 0)
  const toggleAll = () => setSelected(allSelected ? new Set() : new Set(files.map((f) => f.id)))
  const selectedTrashable = (files || []).filter((f) => selected.has(f.id) && canTrash(f))

  const runDownload = async () => {
    const list = files.filter((f) => selected.has(f.id))
    setZipping({ done: 0, total: list.length })
    try {
      const { ok, failed } = await downloadZip(list, token, {
        zipName: folder.folder,
        onProgress: (done, total) => setZipping({ done, total }),
      })
      if (failed.length) showToast(`Tải được ${ok} ảnh, lỗi ${failed.length} ảnh`, 'error')
      else if (list.length > 1) showToast(`Đã tải ${ok} ảnh (file .zip)`, 'success')
    } catch (e) {
      showToast(e.message, 'error')
    } finally {
      setZipping(null)
    }
  }

  const runDelete = async () => {
    const ids = confirm.ids
    setBusy(true)
    setProgress({ done: 0, total: ids.length })
    try {
      const writeToken = await requestWriteAccess()
      const { ok, failed } = await trashFiles(ids, writeToken, {
        onProgress: (done, total) => setProgress({ done, total }),
      })
      removeFiles(ok)
      // Điều chỉnh ảnh đang mở trong trình xem
      if (open >= 0) {
        const remaining = files.length - ok.length
        if (remaining <= 0) setOpen(-1)
        else setOpen((o) => Math.min(o, remaining - 1))
      }
      setSelected((prev) => {
        const next = new Set(prev)
        ok.forEach((id) => next.delete(id))
        return next
      })
      if (failed.length === 0) {
        showToast(`Đã chuyển ${ok.length} ảnh vào thùng rác Drive`, 'success')
        if (selecting) exitSelect()
      } else {
        showToast(`Xoá được ${ok.length} ảnh, lỗi ${failed.length} ảnh: ${failed[0].error}`, 'error')
      }
      setConfirm(null)
    } catch (e) {
      showToast(e.message, 'error')
      setConfirm(null)
    } finally {
      setBusy(false)
      setProgress(null)
    }
  }

  if (!folder) {
    return (
      <div className="notice notice-error">
        Không tìm thấy album. <Link to="/">Quay lại</Link>
      </div>
    )
  }

  const imgToken = needsToken ? token : null
  const folderId = extractFolderId(folder.link)

  return (
    <>
      <section className="album-head">
        {status === 'ok' && files[0] && (
          <div className="album-glow" aria-hidden="true">
            <DriveImage file={files[0]} size={200} token={imgToken} />
          </div>
        )}
        <Link to="/" className="back"><IconArrowLeft width={16} height={16} /> Tất cả album</Link>
        <h1>{folder.folder}</h1>
        <div className="album-sub">
          {status === 'ok' && <span>{files.length} ảnh</span>}
          {status === 'loading' && <span>Đang tải ảnh…</span>}
          {status === 'ok' && canManage && <span className="pill">Quản trị</span>}
          {status === 'ok' && folderId && (
            <a className="link-subtle" href={driveFolderUrl(folderId)} target="_blank" rel="noreferrer">
              Mở trên Drive <IconExternal width={14} height={14} />
            </a>
          )}
          {status === 'ok' && files.length > 0 && !selecting && (
            <button className="btn btn-ghost btn-sm album-select" onClick={() => setSelecting(true)}>
              <IconSelect width={16} height={16} /> Chọn ảnh
            </button>
          )}
        </div>
      </section>

      {(status === 'locked' || status === 'token') && (
        <div className="locked">
          <div className="locked-icon"><IconLock width={28} height={28} /></div>
          <h2>Album riêng tư</h2>
          {token ? (
            <>
              <p>Tài khoản <b>{email}</b> chưa được chia sẻ album này.</p>
              <button className="btn" onClick={doSignIn}>Đăng nhập bằng tài khoản khác</button>
            </>
          ) : (
            <>
              <p>Đăng nhập bằng email Google đã được chia sẻ để xem album này.</p>
              <button className="btn" onClick={doSignIn}>Đăng nhập Google</button>
            </>
          )}
          {signInError && <p className="locked-error">{signInError}</p>}
        </div>
      )}

      {status === 'error' && <div className="notice notice-error">{error}</div>}

      {status === 'loading' && (
        <div className="masonry">
          {SKELETON_HEIGHTS.map((h, i) => <div key={i} className="tile skeleton" style={{ height: h }} />)}
        </div>
      )}

      {status === 'ok' && files.length === 0 && <div className="notice">Album này chưa có ảnh.</div>}

      {status === 'ok' && files.length > 0 && (
        <div className={`masonry ${selecting ? 'is-selecting' : ''}`}>
          {files.map((img, i) => {
            const isSel = selected.has(img.id)
            return (
              <button
                key={img.id}
                className={`tile ${isSel ? 'is-selected' : ''}`}
                onClick={(e) => onTileClick(e, i)}
                title={img.name}
              >
                <DriveImage file={img} size={640} token={imgToken} loading="lazy" />
                {selecting && (
                  <span className="tile-check"><IconCheck width={14} height={14} /></span>
                )}
              </button>
            )
          })}
        </div>
      )}

      {selecting && (
        <div className="select-bar">
          <button className="lb-icon" onClick={exitSelect} disabled={!!zipping} title="Thoát chế độ chọn (Esc)"><IconClose /></button>
          <span className="select-count">
            {zipping
              ? <>Đang tải <b>{zipping.done}/{zipping.total}</b> ảnh…</>
              : selected.size > 0 ? <>Đã chọn <b>{selected.size}</b> ảnh</> : 'Bấm vào ảnh để chọn'}
          </span>
          <button className="btn btn-ghost btn-sm" onClick={toggleAll} disabled={!!zipping}>
            {allSelected ? 'Bỏ chọn tất cả' : 'Chọn tất cả'}
          </button>
          <button className="btn btn-sm" disabled={selected.size === 0 || !!zipping} onClick={runDownload}>
            <IconDownload width={16} height={16} /> Tải về
          </button>
          {canManage && (
            <button
              className="btn btn-danger btn-sm"
              disabled={selectedTrashable.length === 0 || !!zipping}
              title={selected.size > selectedTrashable.length ? 'Chỉ xoá được ảnh bạn có quyền' : ''}
              onClick={() => setConfirm({ ids: selectedTrashable.map((f) => f.id) })}
            >
              <IconTrash width={16} height={16} /> Xoá{selected.size > selectedTrashable.length && selectedTrashable.length > 0 ? ` (${selectedTrashable.length})` : ''}
            </button>
          )}
        </div>
      )}

      {open >= 0 && files && files[open] && (
        <Lightbox
          images={files}
          index={open}
          token={imgToken}
          downloadToken={token}
          paused={!!confirm}
          onChange={setOpen}
          onClose={() => setOpen(-1)}
          onDelete={(file) => setConfirm({ ids: [file.id] })}
        />
      )}

      {confirm && (
        <ConfirmDialog
          title={confirm.ids.length > 1 ? `Xoá ${confirm.ids.length} ảnh?` : 'Xoá ảnh này?'}
          message={
            <>
              Ảnh sẽ được chuyển vào <b>Thùng rác</b> của Google Drive và có thể khôi phục trong 30 ngày.
            </>
          }
          confirmLabel="Xoá"
          danger
          busy={busy}
          progress={confirm.ids.length > 1 ? progress : null}
          onConfirm={runDelete}
          onCancel={() => setConfirm(null)}
        />
      )}

      {toastNode}
    </>
  )
}
