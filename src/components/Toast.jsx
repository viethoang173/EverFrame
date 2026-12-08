import { useCallback, useEffect, useState } from 'react'

export function useToast() {
  const [toast, setToast] = useState(null) // { msg, type, id }
  const show = useCallback((msg, type = 'info') => setToast({ msg, type, id: Date.now() }), [])
  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(null), 4500)
    return () => clearTimeout(t)
  }, [toast])
  const node = toast ? <div key={toast.id} className={`toast toast-${toast.type}`}>{toast.msg}</div> : null
  return [node, show]
}
