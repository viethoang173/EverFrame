import { useCallback, useEffect, useState } from 'react'

const KEY = 'everframe_theme'

export function getInitialTheme() {
  const saved = localStorage.getItem(KEY)
  if (saved === 'light' || saved === 'dark') return saved
  return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark'
}

export function useTheme() {
  const [theme, setTheme] = useState(getInitialTheme)

  useEffect(() => {
    const root = document.documentElement
    root.dataset.theme = theme
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'light' ? '#f6f2ea' : '#0c0c0e')
  }, [theme])

  const toggle = useCallback(() => {
    const root = document.documentElement
    // Chuyển màu mượt trong lúc đổi theme
    root.classList.add('theme-anim')
    setTheme((t) => {
      const next = t === 'light' ? 'dark' : 'light'
      localStorage.setItem(KEY, next)
      return next
    })
    setTimeout(() => root.classList.remove('theme-anim'), 450)
  }, [])

  return [theme, toggle]
}
