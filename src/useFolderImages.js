import { useCallback, useEffect, useRef, useState } from 'react'
import { DriveAccessError, TokenError, extractFolderId, listImagesCached, removeFromCache } from './drive.js'

// status: loading | ok | locked | token | error
// Chỉ tải lại khi đổi folder, đổi người dùng hoặc đăng nhập/đăng xuất —
// không tải lại khi token được làm mới / nâng quyền.
export function useFolderImages(link, token, email = '') {
  const [state, setState] = useState({ status: 'loading' })
  const tokenRef = useRef(token)
  tokenRef.current = token
  const loggedIn = !!token
  const folderId = extractFolderId(link)

  useEffect(() => {
    if (!folderId) return setState({ status: 'error', error: 'Link Drive không hợp lệ' })
    let alive = true
    setState({ status: 'loading' })
    listImagesCached(folderId, tokenRef.current, email)
      .then((r) => alive && setState({ status: 'ok', files: r.files, needsToken: r.needsToken }))
      .catch((e) => {
        if (!alive) return
        if (e instanceof TokenError) setState({ status: 'token', error: e.message })
        else if (e instanceof DriveAccessError) setState({ status: 'locked', error: e.message })
        else setState({ status: 'error', error: e.message })
      })
    return () => { alive = false }
  }, [folderId, email, loggedIn])

  const removeFiles = useCallback((ids) => {
    const set = new Set(ids)
    removeFromCache(folderId, ids)
    setState((s) => (s.files ? { ...s, files: s.files.filter((f) => !set.has(f.id)) } : s))
  }, [folderId])

  return { ...state, removeFiles }
}
