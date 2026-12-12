import { useEffect, useMemo, useRef, useState } from 'react'
import { useQuery } from '@apollo/client/react'
import { MOVIES_PAGE } from '../graphql/queries.js'
import MovieCard from './MovieCard.jsx'
import MovieRow from './MovieRow.jsx'
import PopularRow from './PopularRow.jsx'
import AddMovieModal from './AddMovieModal.jsx'
import Icon from './Icon.jsx'
import { useFavoritesContext } from '../context/FavoritesContext.jsx'
import { useCustomMovies } from '../context/CustomMoviesContext.jsx'
import { GENRES, HIDDEN_GENRES } from '../genres.js'

// How many movies one page of the catalogue holds (and how many are fetched per page)
const PAGE_SIZE = 200
const NO_FILTERS = { genre: '', minYear: '', maxYear: '', minRating: '' }
const THIS_YEAR = new Date().getFullYear()

// Titles written in Chinese, Japanese or Korean characters are left out of the rows
const CJK = /[぀-ヿ㐀-䶿一-鿿가-힯]/

// Takes a list of movies and groups them into { genre: [movies] }
function groupByGenre(movies) {
  const map = {}
  movies.forEach((m) => {
    m.genres.forEach((g) => {
      if (!map[g.name]) map[g.name] = []
      map[g.name].push(m)
    })
  })
  return map
}

// Keep the movies that pass the year and rating filters
function applyFilters(movies, filters) {
  return movies.filter((m) => {
    if (filters.minRating && (m.voteAverage ?? 0) < parseFloat(filters.minRating)) return false
    if (filters.minYear && parseInt(m.releaseYear) < parseInt(filters.minYear)) return false
    if (filters.maxYear && parseInt(m.releaseYear) > parseInt(filters.maxYear)) return false
    return true
  })
}

// Placeholder rows shown while a page of movies loads
function RowsSkeleton() {
  return (
    <div className="space-y-9" aria-hidden="true">
      {[0, 1, 2].map((row) => (
        <div key={row}>
          <div className="mb-4 h-5 w-36 rounded skeleton" />
          <div className="flex gap-3 overflow-hidden">
            {[0, 1, 2, 3, 4, 5, 6, 7].map((card) => (
              <div key={card} className="aspect-[2/3] w-[132px] flex-shrink-0 rounded-lg skeleton sm:w-[188px]" />
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}

// Horizontally scrollable filter bar: genre pills, a year range and a minimum rating
function FilterBar({ filters, onChange }) {
  const pill = (on) => `flex-shrink-0 rounded-full px-4 py-1.5 text-sm font-medium transition ${on ? 'bg-white text-black' : 'bg-raised text-muted ring-1 ring-white/5 hover:bg-line hover:text-white'}`
  const hasFilters = filters.genre || filters.minYear || filters.maxYear || filters.minRating
  const yearInput = 'w-14 bg-transparent text-center text-base text-white outline-none placeholder:text-faint sm:text-sm [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none'

  return (
    <div className="-mx-4 mb-7 flex items-center gap-2 overflow-x-auto px-4 py-1 no-scrollbar sm:-mx-12 sm:px-12" role="group" aria-label="Filters">
      <button type="button" className={pill(!filters.genre)} aria-pressed={!filters.genre} onClick={() => onChange({ ...filters, genre: '' })}>All</button>
      {GENRES.map((g) => (
        <button
          key={g}
          type="button"
          className={pill(filters.genre === g)}
          aria-pressed={filters.genre === g}
          onClick={() => onChange({ ...filters, genre: filters.genre === g ? '' : g })}
        >
          {g}
        </button>
      ))}

      <div className="mx-1 h-5 w-px flex-shrink-0 bg-line" />

      {/* Year range */}
      <div className={`flex flex-shrink-0 items-center rounded-full bg-raised px-2 py-1.5 ring-1 ${filters.minYear || filters.maxYear ? 'ring-accent' : 'ring-white/5'}`}>
        <input
          type="number"
          inputMode="numeric"
          aria-label="From year"
          placeholder="From"
          min="1900"
          max={THIS_YEAR}
          value={filters.minYear}
          onChange={(e) => onChange({ ...filters, minYear: e.target.value })}
          className={yearInput}
        />
        <span className="text-faint">–</span>
        <input
          type="number"
          inputMode="numeric"
          aria-label="To year"
          placeholder="To"
          min="1900"
          max={THIS_YEAR}
          value={filters.maxYear}
          onChange={(e) => onChange({ ...filters, maxYear: e.target.value })}
          className={yearInput}
        />
      </div>

      {/* Minimum rating */}
      <div className="flex flex-shrink-0 items-center overflow-hidden rounded-full bg-raised p-0.5 ring-1 ring-white/5" role="group" aria-label="Minimum rating">
        {['', '5', '6', '7', '8'].map((v) => (
          <button
            key={v}
            type="button"
            aria-pressed={filters.minRating === v}
            onClick={() => onChange({ ...filters, minRating: v })}
            className={`flex items-center gap-1 rounded-full px-3 py-1 text-sm transition ${filters.minRating === v ? 'bg-white font-medium text-black' : 'text-muted hover:text-white'}`}
          >
            {v === '' ? <><Icon name="star" size={12} /> Any</> : `${v}+`}
          </button>
        ))}
      </div>

      {hasFilters && (
        <button
          type="button"
          onClick={() => onChange(NO_FILTERS)}
          className="flex flex-shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-sm text-muted transition hover:text-white"
        >
          <Icon name="close" size={14} /> Clear
        </button>
      )}
    </div>
  )
}

// The home page below the banner: popular row, the user's own rows, filters, one row per genre
// and paging through the whole catalogue
export default function MovieList({ initialGenre = '', onGenreUsed }) {
  const [offset, setOffset] = useState(0)
  const [filters, setFilters] = useState({ ...NO_FILTERS, genre: initialGenre })
  const [adding, setAdding] = useState(false)
  const top = useRef(null)

  const { data, error } = useQuery(MOVIES_PAGE, { variables: { limit: PAGE_SIZE, offset } })
  const { favorites } = useFavoritesContext()
  const { customMovies, addMovie, removeMovie } = useCustomMovies()

  // A genre passed in from the statistics page has now been applied, so let the parent forget it
  useEffect(() => {
    if (initialGenre) onGenreUsed?.()
  }, [initialGenre, onGenreUsed])

  const totalCount = data?.movies?.totalCount ?? 0
  const page = data?.movies?.movies

  // One row per genre, biggest genre first
  const rows = useMemo(() => {
    if (!page) return []
    const movies = page
      .filter((m) => !CJK.test(m.title))
      .sort((a, b) => (b.popularity ?? 0) - (a.popularity ?? 0))

    return Object.entries(groupByGenre(movies))
      .filter(([genre]) => !HIDDEN_GENRES.includes(genre))
      .filter(([genre]) => !filters.genre || genre === filters.genre)
      .map(([genre, ms]) => [genre, applyFilters(ms, filters)])
      .filter(([, ms]) => ms.length >= 4)
      .sort((a, b) => b[1].length - a[1].length)
      .slice(0, filters.genre ? 1 : 10)
  }, [page, filters])

  const myList = useMemo(() => applyFilters(favorites, filters), [favorites, filters])

  // Change page and bring the top of the list back into view
  function goTo(nextOffset) {
    setOffset(nextOffset)
    top.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <div>
      {!filters.genre && <PopularRow />}
      {customMovies.length > 0 && !filters.genre && (
        <MovieRow title="My Movies">
          {customMovies.map((m) => <MovieCard key={m.id} movie={m} onRemove={removeMovie} />)}
        </MovieRow>
      )}

      <div ref={top} className="scroll-mt-20">
        <FilterBar filters={filters} onChange={setFilters} />
      </div>

      {error && <p className="py-8 text-sm text-accent-strong" role="alert">Could not load movies. Please try again.</p>}
      {!error && !page && <RowsSkeleton />}

      {page && (
        <>
          {myList.length > 0 && !filters.genre && (
            <MovieRow title="My List">
              {myList.map((m) => <MovieCard key={m.id} movie={m} />)}
            </MovieRow>
          )}
          {rows.map(([genre, ms]) => (
            <MovieRow key={genre} title={genre}>
              {ms.map((m) => <MovieCard key={m.id} movie={m} />)}
            </MovieRow>
          ))}
          {rows.length === 0 && <p className="py-8 text-sm text-muted">No movies match your filters.</p>}
        </>
      )}

      {/* Paging through the catalogue */}
      <nav className="mt-6 flex items-center justify-center gap-4 py-6 sm:gap-6" aria-label="Catalogue pages">
        <button
          type="button"
          onClick={() => goTo(Math.max(0, offset - PAGE_SIZE))}
          disabled={offset === 0}
          className="inline-flex items-center gap-1.5 rounded-lg bg-raised py-2 pl-3 pr-4 text-sm font-medium text-white ring-1 ring-white/10 transition hover:bg-line disabled:opacity-30"
        >
          <Icon name="left" size={16} /> Previous
        </button>
        {totalCount > 0 && (
          <span className="text-center text-sm text-muted">
            {(offset + 1).toLocaleString('en-US')}–{Math.min(offset + PAGE_SIZE, totalCount).toLocaleString('en-US')} of {totalCount.toLocaleString('en-US')} movies
          </span>
        )}
        <button
          type="button"
          onClick={() => goTo(offset + PAGE_SIZE)}
          disabled={offset + PAGE_SIZE >= totalCount}
          className="inline-flex items-center gap-1.5 rounded-lg bg-raised py-2 pl-4 pr-3 text-sm font-medium text-white ring-1 ring-white/10 transition hover:bg-line disabled:opacity-30"
        >
          Next <Icon name="right" size={16} />
        </button>
      </nav>

      {/* Floating button to add a movie of your own */}
      <button
        type="button"
        onClick={() => setAdding(true)}
        aria-label="Add a movie"
        className="fixed bottom-6 right-6 z-30 flex h-14 w-14 items-center justify-center rounded-full bg-accent text-white shadow-xl shadow-accent/30 transition hover:scale-110 hover:bg-accent-strong sm:bottom-8 sm:right-8"
      >
        <Icon name="plus" size={24} />
      </button>

      {adding && <AddMovieModal onClose={() => setAdding(false)} onAdd={addMovie} />}
    </div>
  )
}
