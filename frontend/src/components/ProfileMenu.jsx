import { useEffect, useRef, useState } from 'react'
import Icon from './Icon.jsx'

// The user's Google picture, or their initial when there is none
export function Avatar({ user, size = 'h-9 w-9 text-sm' }) {
  return user?.picture
    ? <img src={user.picture} alt="" referrerPolicy="no-referrer" className={`${size} rounded-full object-cover`} />
    : (
      <span className={`${size} flex items-center justify-center rounded-full bg-gradient-to-br from-raised to-line font-semibold text-white`}>
        {user?.name?.[0]?.toUpperCase() ?? '?'}
      </span>
    )
}

// Dropdown profile menu showing the user's avatar, a settings link, and a sign-out button
export default function ProfileMenu({ user, onLogout, onSettings }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)

  // Close the menu on a click outside it or on Escape
  useEffect(() => {
    function onPointer(e) {
      if (!ref.current?.contains(e.target)) setOpen(false)
    }
    function onKey(e) {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [])

  const item = 'flex w-full items-center gap-3 px-4 py-3 text-left text-sm text-muted transition hover:bg-white/5 hover:text-white'

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label="Account menu"
        aria-expanded={open}
        className="block rounded-full ring-1 ring-white/15 transition hover:ring-2 hover:ring-white/60"
      >
        <Avatar user={user} />
      </button>

      {open && (
        <div className="absolute right-0 z-50 mt-3 w-60 overflow-hidden rounded-2xl bg-surface shadow-2xl ring-1 ring-white/10 animate-fade">
          <div className="flex items-center gap-3 border-b border-line px-4 py-4">
            <Avatar user={user} size="h-10 w-10 text-base" />
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-white">{user?.name}</p>
              <p className="text-xs text-faint">Google account</p>
            </div>
          </div>
          <button type="button" onClick={() => { onSettings?.(); setOpen(false) }} className={item}>
            <Icon name="sliders" size={16} /> Settings
          </button>
          <button type="button" onClick={onLogout} className={`${item} border-t border-line`}>
            <Icon name="signout" size={16} /> Sign out
          </button>
        </div>
      )}
    </div>
  )
}
