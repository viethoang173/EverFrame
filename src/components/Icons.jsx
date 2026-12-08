const base = { width: 20, height: 20, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round' }

export const IconLock = (p) => (<svg {...base} {...p}><rect x="4" y="11" width="16" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></svg>)
export const IconSearch = (p) => (<svg {...base} {...p}><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>)
export const IconArrowLeft = (p) => (<svg {...base} {...p}><path d="M19 12H5M12 19l-7-7 7-7" /></svg>)
export const IconChevronLeft = (p) => (<svg {...base} {...p}><path d="m15 18-6-6 6-6" /></svg>)
export const IconChevronRight = (p) => (<svg {...base} {...p}><path d="m9 18 6-6-6-6" /></svg>)
export const IconClose = (p) => (<svg {...base} {...p}><path d="M18 6 6 18M6 6l12 12" /></svg>)
export const IconExternal = (p) => (<svg {...base} {...p}><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" /></svg>)
export const IconImage = (p) => (<svg {...base} {...p}><rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="9" cy="9" r="2" /><path d="m21 15-5-5L5 21" /></svg>)
export const IconLogo = (p) => (
  <svg width="28" height="28" viewBox="0 0 32 32" {...p}>
    <rect x="3" y="3" width="26" height="26" rx="7" fill="none" stroke="currentColor" strokeWidth="2" />
    <rect x="8" y="8" width="16" height="16" rx="3" fill="currentColor" opacity=".9" />
  </svg>
)
export const IconZoomIn = (p) => (<svg {...base} {...p}><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5M11 8v6M8 11h6" /></svg>)
export const IconZoomOut = (p) => (<svg {...base} {...p}><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5M8 11h6" /></svg>)
export const IconRotateLeft = (p) => (<svg {...base} {...p}><path d="M3 4v6h6" /><path d="M3.5 10A9 9 0 1 1 6 17.5" /></svg>)
export const IconRotateRight = (p) => (<svg {...base} {...p}><path d="M21 4v6h-6" /><path d="M20.5 10A9 9 0 1 0 18 17.5" /></svg>)
export const IconReset = (p) => (<svg {...base} {...p}><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" /></svg>)
export const IconDownload = (p) => (<svg {...base} {...p}><path d="M12 4v11M7 10l5 5 5-5M5 20h14" /></svg>)
export const IconTrash = (p) => (<svg {...base} {...p}><path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3" /></svg>)
export const IconCheck = (p) => (<svg {...base} strokeWidth={2.6} {...p}><path d="m5 12 5 5 9-10" /></svg>)
export const IconSelect = (p) => (<svg {...base} {...p}><rect x="3" y="3" width="18" height="18" rx="4" /><path d="m8 12 3 3 5-6" /></svg>)
export const IconSun = (p) => (<svg {...base} {...p}><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></svg>)
export const IconMoon = (p) => (<svg {...base} {...p}><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z" /></svg>)
export const IconArrowUp = (p) => (<svg {...base} {...p}><path d="M12 19V5M5 12l7-7 7 7" /></svg>)
export const IconArrowRight = (p) => (<svg {...base} {...p}><path d="M5 12h14M12 5l7 7-7 7" /></svg>)
export const IconCalendar = (p) => (<svg {...base} {...p}><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4" /></svg>)
