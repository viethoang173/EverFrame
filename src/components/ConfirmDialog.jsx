import { useEffect } from 'react'

export default function ConfirmDialog({ title, message, confirmLabel = 'Đồng ý', danger, busy, progress, onConfirm, onCancel }) {
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape' && !busy) { e.stopImmediatePropagation(); onCancel() }
      if (e.key === 'Enter' && !busy) { e.stopImmediatePropagation(); onConfirm() }
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [busy, onCancel, onConfirm])

  return (
    <div className="dialog-wrap" role="alertdialog" aria-modal="true">
      <div className="dialog-backdrop" onClick={() => !busy && onCancel()} />
      <div className="dialog">
        <h3>{title}</h3>
        <div className="dialog-msg">{message}</div>
        {busy && progress && (
          <div className="progress">
            <div className="progress-bar" style={{ width: `${(progress.done / progress.total) * 100}%` }} />
            <span>{progress.done}/{progress.total}</span>
          </div>
        )}
        <div className="dialog-actions">
          <button className="btn btn-ghost" onClick={onCancel} disabled={busy}>Huỷ</button>
          <button className={`btn ${danger ? 'btn-danger' : ''}`} onClick={onConfirm} disabled={busy}>
            {busy ? 'Đang xử lý…' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
