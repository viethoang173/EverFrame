import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'

const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID
export const READ_SCOPE = 'https://www.googleapis.com/auth/drive.readonly'
// Quyền sửa Drive: chỉ xin khi chủ sở hữu thực hiện xoá ảnh
export const WRITE_SCOPE = 'https://www.googleapis.com/auth/drive'
const BASE_SCOPE = `${READ_SCOPE} openid email`
const STORAGE_KEY = 'everframe_auth_v2'

const AuthContext = createContext(null)

function loadSaved() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY))
    // Chỉ dùng lại token còn hạn và có quyền Drive
    if (saved && saved.expiresAt > Date.now() + 60_000 && saved.scope?.includes(READ_SCOPE)) return saved
    localStorage.removeItem(STORAGE_KEY)
  } catch {}
  return null
}

localStorage.removeItem('everframe_auth') // dọn token phiên bản cũ

const hasScope = (auth, scope) => !!auth?.scope?.split(' ').includes(scope)

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(loadSaved) // { token, expiresAt, email, scope }
  const authRef = useRef(auth)
  authRef.current = auth
  const clientRef = useRef(null)
  const pendingRef = useRef(null) // { resolve, reject, required }

  const getClient = useCallback(() => {
    if (clientRef.current) return clientRef.current
    if (!window.google?.accounts?.oauth2) throw new Error('Chưa tải xong Google Sign-In, thử lại sau giây lát')
    clientRef.current = window.google.accounts.oauth2.initTokenClient({
      client_id: CLIENT_ID,
      scope: BASE_SCOPE,
      callback: async (resp) => {
        const pending = pendingRef.current
        pendingRef.current = null
        if (resp.error) return pending?.reject(new Error(resp.error_description || resp.error))
        const required = pending?.required || READ_SCOPE
        if (!window.google.accounts.oauth2.hasGrantedAllScopes(resp, required)) {
          return pending?.reject(
            new Error(
              required === WRITE_SCOPE
                ? 'Bạn chưa cấp quyền chỉnh sửa Google Drive nên không thể xoá ảnh.'
                : 'Bạn chưa cấp quyền xem Google Drive. Hãy đăng nhập lại và tick ô "Xem tất cả các tệp trên Google Drive".'
            )
          )
        }
        let email = authRef.current?.email || ''
        try {
          const r = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
            headers: { Authorization: `Bearer ${resp.access_token}` },
          })
          email = (await r.json()).email || email
        } catch {}
        const next = { token: resp.access_token, expiresAt: Date.now() + resp.expires_in * 1000, email, scope: resp.scope }
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
        setAuth(next)
        pending?.resolve(next)
      },
      error_callback: (err) => {
        pendingRef.current?.reject(new Error(err.message || 'Đăng nhập bị huỷ'))
        pendingRef.current = null
      },
    })
    return clientRef.current
  }, [])

  const request = useCallback((required, config) => {
    if (!CLIENT_ID) return Promise.reject(new Error('Chưa cấu hình VITE_GOOGLE_CLIENT_ID trong file .env'))
    return new Promise((resolve, reject) => {
      pendingRef.current = { resolve, reject, required }
      try {
        getClient().requestAccessToken(config)
      } catch (e) {
        pendingRef.current = null
        reject(e)
      }
    })
  }, [getClient])

  const signIn = useCallback(
    () => request(READ_SCOPE, { prompt: 'consent select_account' }),
    [request]
  )

  // Bảo đảm token có quyền sửa Drive (xin thêm nếu chưa có). Trả về token.
  const requestWriteAccess = useCallback(async () => {
    const cur = authRef.current
    if (cur && hasScope(cur, WRITE_SCOPE) && cur.expiresAt > Date.now() + 60_000) return cur.token
    const next = await request(WRITE_SCOPE, {
      scope: `${BASE_SCOPE} ${WRITE_SCOPE}`,
      prompt: 'consent',
      login_hint: cur?.email,
    })
    return next.token
  }, [request])

  const signOut = useCallback(() => {
    if (authRef.current?.token) window.google?.accounts?.oauth2?.revoke(authRef.current.token)
    localStorage.removeItem(STORAGE_KEY)
    setAuth(null)
  }, [])

  // Xoá token khi hết hạn
  useEffect(() => {
    if (!auth) return
    const t = setTimeout(() => {
      localStorage.removeItem(STORAGE_KEY)
      setAuth(null)
    }, auth.expiresAt - Date.now())
    return () => clearTimeout(t)
  }, [auth])

  return (
    <AuthContext.Provider
      value={{
        token: auth?.token || null,
        email: auth?.email || '',
        canWrite: hasScope(auth, WRITE_SCOPE),
        signIn,
        signOut,
        requestWriteAccess,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
