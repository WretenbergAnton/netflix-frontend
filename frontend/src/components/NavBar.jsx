import { useEffect, useState } from 'react'
import SearchBar from './SearchBar.jsx'
import ProfileMenu from './ProfileMenu.jsx'
import Logo from './Logo.jsx'
import Icon from './Icon.jsx'

const LINKS = [
  { label: 'Home', target: 'home' },
  { label: 'Stats', target: 'stats' },
  { label: 'Game', target: 'game' },
  { label: 'My List', target: 'mylist' },
]

// Small red counter next to "My List"
function Count({ value }) {
  if (!value) return null
  return <span className="rounded-full bg-accent px-1.5 py-0.5 text-[11px] font-bold leading-none text-white">{value}</span>
}

// Fixed header: logo, page links, search and the profile menu. On phones the links move
// into a full-screen menu behind a hamburger button.
export default function NavBar({ page, onNavigate, user, onLogout, savedCount }) {
  const [scrolled, setScrolled] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)

  useEffect(() => {
    function onScroll() { setScrolled(window.scrollY > 10) }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // Navigate to a page and close the mobile menu
  function go(target) {
    onNavigate(target)
    setMenuOpen(false)
  }

  // Over the home page's banner the header is see-through until the page is scrolled
  const solid = scrolled || page !== 'home' || menuOpen
  const bar = 'block h-0.5 w-6 rounded bg-white transition duration-200'

  return (
    <>
      <nav
        aria-label="Main"
        className={`fixed inset-x-0 top-0 z-40 transition-colors duration-300 ${solid ? 'bg-ink/80 shadow-[inset_0_-1px_0_rgb(255_255_255/0.06)] backdrop-blur-xl' : 'bg-gradient-to-b from-black/70 to-transparent'}`}
      >
        <div className="flex items-center gap-4 px-4 py-3 sm:gap-8 sm:px-12">
          <button type="button" onClick={() => go('home')} className="flex-shrink-0 rounded-lg">
            <Logo /><span className="sr-only">, to the home page</span>
          </button>

          {/* Page links (wide screens) */}
          <div className="hidden flex-shrink-0 items-center gap-1 sm:flex">
            {LINKS.map(({ label, target }) => (
              <button
                key={target}
                type="button"
                onClick={() => go(target)}
                aria-current={page === target ? 'page' : undefined}
                className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-medium transition ${page === target ? 'bg-white/10 text-white' : 'text-muted hover:text-white'}`}
              >
                {label}
                {target === 'mylist' && <Count value={savedCount} />}
              </button>
            ))}
          </div>

          <div className="hidden flex-1 justify-center sm:flex">
            <SearchBar mobileOpen={searchOpen} onMobileClose={() => setSearchOpen(false)} />
          </div>

          <div className="hidden flex-shrink-0 sm:block">
            <ProfileMenu user={user} onLogout={onLogout} onSettings={() => go('settings')} />
          </div>

          {/* Phones: search and the menu button (the profile lives under Settings) */}
          <div className="ml-auto flex items-center gap-2 sm:hidden">
            <button
              type="button"
              onClick={() => { setSearchOpen(true); setMenuOpen(false) }}
              aria-label="Search"
              className="flex h-10 w-10 items-center justify-center rounded-full text-white"
            >
              <Icon name="search" size={20} />
            </button>
            <button
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              aria-label="Menu"
              aria-expanded={menuOpen}
              className="flex h-10 w-10 flex-col items-center justify-center gap-1.5"
            >
              <span className={`${bar} ${menuOpen ? 'translate-y-2 rotate-45' : ''}`} />
              <span className={`${bar} ${menuOpen ? 'opacity-0' : ''}`} />
              <span className={`${bar} ${menuOpen ? '-translate-y-2 -rotate-45' : ''}`} />
            </button>
          </div>
        </div>
      </nav>

      {/* Full-screen menu (phones) */}
      <div
        className={`fixed inset-0 z-30 flex flex-col items-center justify-center gap-7 bg-ink/95 backdrop-blur-xl transition duration-300 sm:hidden ${menuOpen ? 'opacity-100' : 'pointer-events-none invisible -translate-y-4 opacity-0'}`}
      >
        {[...LINKS, { label: 'Settings', target: 'settings' }].map(({ label, target }) => (
          <button
            key={target}
            type="button"
            onClick={() => go(target)}
            aria-current={page === target ? 'page' : undefined}
            className={`flex items-center gap-3 text-3xl font-bold tracking-tight transition-colors ${page === target ? 'text-accent-strong' : 'text-white'}`}
          >
            {label}
            {target === 'mylist' && <Count value={savedCount} />}
          </button>
        ))}
      </div>
    </>
  )
}
