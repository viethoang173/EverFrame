import { useEffect, useRef, useState } from 'react'
import { Routes, Route, Link, useLocation } from 'react-router-dom'
import FolderList from './components/FolderList.jsx'
import FolderView from './components/FolderView.jsx'
import { IconArrowUp, IconLogo, IconMoon, IconSun } from './components/Icons.jsx'
import { loadFolders } from './folders.js'
import { useAuth } from './auth.jsx'
import { useTheme } from './theme.js'

function Account() {
  const { token, email, signIn, signOut } = useAuth()
  const [open, setOpen] = useState(false)
  const ref = useRef(null)

  useEffect(() => {
    const close = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false)
    document.addEventListener('click', close)
    return () => document.removeEventListener('click', close)
  }, [])

  if (!token) {
    return (
      <button className="btn btn-ghost btn-sm" onClick={() => signIn().catch((e) => alert(e.message))}>
        Đăng nhập
      </button>
    )
  }
  return (
    <div className="account" ref={ref}>
      <button className="avatar" onClick={() => setOpen((o) => !o)} title={email}>
        {(email[0] || '?').toUpperCase()}
      </button>
      {open && (
        <div className="menu">
          <div className="menu-label">Đang đăng nhập</div>
          <div className="menu-email">{email}</div>
          <button className="menu-item" onClick={() => { setOpen(false); signOut() }}>Đăng xuất</button>
        </div>
      )}
    </div>
  )
}

function ThemeToggle() {
  const [theme, toggle] = useTheme()
  const dark = theme === 'dark'
  return (
    <button
      className={`theme-toggle ${dark ? 'is-dark' : 'is-light'}`}
      onClick={toggle}
      title={dark ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'}
      aria-label="Đổi giao diện sáng/tối"
    >
      <span className="theme-knob">
        <IconSun className="theme-ico sun" width={14} height={14} />
        <IconMoon className="theme-ico moon" width={14} height={14} />
      </span>
    </button>
  )
}

function BackToTop() {
  const [show, setShow] = useState(false)
  useEffect(() => {
    const onScroll = () => setShow(window.scrollY > 800)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])
  return (
    <button
      className={`to-top ${show ? 'is-visible' : ''}`}
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      aria-label="Lên đầu trang"
    >
      <IconArrowUp width={18} height={18} />
    </button>
  )
}

export default function App() {
  const [folders, setFolders] = useState(null)
  const [error, setError] = useState('')
  const [scrolled, setScrolled] = useState(false)
  const location = useLocation()

  useEffect(() => {
    loadFolders()
      .then(setFolders)
      .catch((e) => setError(e.message))
  }, [])

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <div className="app">
      <div className="ambient" aria-hidden="true"><span /><span /><span /></div>
      <header className={`topbar ${scrolled ? 'is-scrolled' : ''}`}>
        <Link to="/" className="brand">
          <IconLogo className="brand-mark" />
          <span>EverFrame</span>
        </Link>
        <div className="topbar-right">
          <ThemeToggle />
          <Account />
        </div>
      </header>
      <main key={location.pathname} className="page">
        {error && <div className="notice notice-error">{error}</div>}
        {!folders && !error && <div className="page-loader"><span /></div>}
        {folders && (
          <Routes location={location}>
            <Route path="/" element={<FolderList folders={folders} />} />
            <Route path="/folder/:index" element={<FolderView folders={folders} />} />
          </Routes>
        )}
      </main>
      <footer className="footer">EverFrame · Hoàng Ngân</footer>
      <BackToTop />
    </div>
  )
}
