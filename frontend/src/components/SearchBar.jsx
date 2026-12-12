import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useLazyQuery } from '@apollo/client/react'
import { SEARCH_MOVIES } from '../graphql/queries.js'
import MovieCard from './MovieCard.jsx'
import Icon from './Icon.jsx'

const MIN_LENGTH = 2

// What to show under the search field: a hint, a status line or the matching movies
function Results({ query, loading, results, columns }) {
  if (query.trim().length < MIN_LENGTH) return <p className="text-sm text-muted">Type at least {MIN_LENGTH} characters to search</p>
  if (loading) return <p className="text-sm text-muted">Searching…</p>
  if (results.length === 0) return <p className="text-sm text-muted">No results for “{query}”</p>
  return (
    <>
      <p className="mb-3 text-sm text-muted" role="status">{results.length} {results.length === 1 ? 'result' : 'results'} for “{query}”</p>
      <div className={`grid gap-3 ${columns}`}>
        {results.map((m) => <MovieCard key={m.id} movie={m} fluid />)}
      </div>
    </>
  )
}

// Title search. On wide screens it is a field in the header with a panel of results below it;
// on phones it is a full-screen view that the header opens.
// mobileOpen — whether the full-screen view is showing
// onMobileClose — called when the user leaves that view
export default function SearchBar({ mobileOpen = false, onMobileClose = () => {} }) {
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const box = useRef(null)
  const timer = useRef(null)

  const [search, { data, loading }] = useLazyQuery(SEARCH_MOVIES)
  const results = data?.searchMovies ?? []
  const long = query.trim().length >= MIN_LENGTH

  // Close the desktop panel on a click outside it or on Escape. While a movie's detail view is
  // open on top of the panel, clicks and Escape belong to that view, so the panel stays.
  useEffect(() => {
    const dialogOpen = () => document.querySelector('[aria-modal="true"]') !== null
    function onPointer(e) {
      if (dialogOpen()) return
      if (box.current && !box.current.contains(e.target)) setOpen(false)
    }
    function onKey(e) {
      if (e.key === 'Escape' && !dialogOpen()) setOpen(false)
    }
    document.addEventListener('mousedown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [])

  useEffect(() => () => clearTimeout(timer.current), [])

  // Search 300 ms after the user stops typing
  function handleChange(e) {
    const value = e.target.value
    setQuery(value)
    clearTimeout(timer.current)
    if (value.trim().length >= MIN_LENGTH) {
      setOpen(true)
      timer.current = setTimeout(() => search({ variables: { title: value.trim() } }), 300)
    } else {
      setOpen(false)
    }
  }

  function closeMobile() {
    setQuery('')
    setOpen(false)
    onMobileClose()
  }

  const field = 'w-full rounded-full bg-white/10 py-2 pl-10 pr-4 text-base text-white outline-none ring-1 ring-white/10 backdrop-blur-md transition placeholder:text-white/50 focus:bg-black/60 focus:ring-white/40 sm:text-sm'

  return (
    <>
      {/* Wide screens: field in the header, results in a panel below */}
      <div ref={box} className="relative hidden w-full max-w-md sm:block">
        <Icon name="search" size={16} className="pointer-events-none absolute left-3.5 top-1/2 z-10 -translate-y-1/2 text-white/60" />
        <input
          type="search"
          value={query}
          onChange={handleChange}
          onFocus={() => { if (long) setOpen(true) }}
          placeholder="Search movies"
          aria-label="Search movies"
          className={field}
        />
        {open && long && (
          <div className="absolute left-1/2 top-full z-50 mt-3 max-h-[78vh] w-[min(46rem,92vw)] -translate-x-1/2 overflow-y-auto rounded-2xl bg-surface p-5 shadow-2xl ring-1 ring-white/10 animate-fade">
            <Results query={query} loading={loading} results={results} columns="grid-cols-4" />
          </div>
        )}
      </div>

      {/* Phones: full-screen search */}
      {mobileOpen && createPortal(
        <div className="fixed inset-0 z-50 flex flex-col bg-ink animate-fade sm:hidden" role="dialog" aria-modal="true" aria-label="Search">
          <div className="flex items-center gap-3 border-b border-line bg-surface px-4 py-3">
            <div className="relative flex-1">
              <Icon name="search" size={16} className="pointer-events-none absolute left-3.5 top-1/2 z-10 -translate-y-1/2 text-white/60" />
              <input
                autoFocus
                type="search"
                value={query}
                onChange={handleChange}
                placeholder="Search movies"
                aria-label="Search movies"
                className={field}
              />
            </div>
            <button type="button" onClick={closeMobile} className="flex-shrink-0 text-sm font-medium text-muted">Cancel</button>
          </div>
          <div className="flex-1 overflow-y-auto px-4 py-4">
            <Results query={query} loading={loading} results={results} columns="grid-cols-3" />
          </div>
        </div>,
        document.body,
      )}
    </>
  )
}
