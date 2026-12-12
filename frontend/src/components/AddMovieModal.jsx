import { useId, useState } from 'react'
import { createPortal } from 'react-dom'
import { useDialog } from '../hooks/useDialog.js'
import Icon from './Icon.jsx'
import { GENRES, HIDDEN_GENRES } from '../genres.js'

// A movie of your own may belong to any genre, also the ones without a row on the home page
const GENRE_OPTIONS = [...GENRES, ...HIDDEN_GENRES].sort()

// Modal form that lets the user add a custom movie with title, year, rating, and genres
export default function AddMovieModal({ onClose, onAdd }) {
  const [title, setTitle] = useState('')
  const [year, setYear] = useState('')
  const [genres, setGenres] = useState([])
  const [rating, setRating] = useState('')
  const [error, setError] = useState('')
  const dialog = useDialog(onClose)
  const id = useId()

  // Add a genre to the selection, or remove it if already selected
  function toggleGenre(g) {
    setGenres((gs) => gs.includes(g) ? gs.filter((x) => x !== g) : [...gs, g])
  }

  // Validate the form, build a movie object, and pass it to the parent
  function handleSubmit(e) {
    e.preventDefault()
    if (!title.trim()) { setError('Title is required'); return }
    onAdd({
      title: title.trim(),
      releaseYear: year ? parseInt(year) : null,
      genres: genres.map((name) => ({ name })),
      rating: null,
      voteAverage: rating ? parseFloat(rating) : null,
      popularity: 0,
      actors: [],
    })
    onClose()
  }

  const label = 'mb-1.5 block text-xs font-semibold uppercase tracking-widest text-faint'
  const input = 'w-full rounded-lg bg-raised px-3 py-2.5 text-base text-white outline-none ring-1 ring-white/10 transition placeholder:text-faint focus:ring-2 focus:ring-accent sm:text-sm'

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 backdrop-blur-sm animate-fade sm:items-center sm:p-6"
      onClick={onClose}
    >
      <div
        ref={dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${id}-heading`}
        tabIndex={-1}
        className="relative max-h-[92dvh] w-full overflow-y-auto rounded-t-2xl bg-surface shadow-2xl ring-1 ring-white/10 outline-none animate-rise sm:max-w-md sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 pt-7 sm:px-8">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full bg-raised text-muted transition hover:text-white"
          >
            <Icon name="close" size={17} />
          </button>
          <h2 id={`${id}-heading`} className="text-xl font-bold tracking-tight text-white">Add a movie</h2>
          <p className="mt-1 text-sm text-muted">It will appear in My Movies on the home page</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 px-6 pb-7 pt-6 sm:px-8" noValidate>
          <div>
            <label htmlFor={`${id}-title`} className={label}>Title *</label>
            <input
              id={`${id}-title`}
              type="text"
              value={title}
              onChange={(e) => { setTitle(e.target.value); setError('') }}
              placeholder="e.g. The Dark Knight"
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? `${id}-error` : undefined}
              className={input}
              autoFocus
            />
            {error && <p id={`${id}-error`} className="mt-1.5 text-xs text-accent-strong" role="alert">{error}</p>}
          </div>

          {/* Year + Rating side by side */}
          <div className="flex gap-4">
            <div className="flex-1">
              <label htmlFor={`${id}-year`} className={label}>Year</label>
              <input
                id={`${id}-year`}
                type="number"
                inputMode="numeric"
                value={year}
                onChange={(e) => setYear(e.target.value)}
                placeholder="2008"
                min="1900"
                max="2099"
                className={input}
              />
            </div>
            <div className="flex-1">
              <label htmlFor={`${id}-rating`} className={label}>Rating (0–10)</label>
              <input
                id={`${id}-rating`}
                type="number"
                inputMode="decimal"
                value={rating}
                onChange={(e) => setRating(e.target.value)}
                placeholder="8.5"
                min="0"
                max="10"
                step="0.1"
                className={input}
              />
            </div>
          </div>

          <fieldset>
            <legend className={label}>Genres</legend>
            <div className="flex flex-wrap gap-2">
              {GENRE_OPTIONS.map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => toggleGenre(g)}
                  aria-pressed={genres.includes(g)}
                  className={`rounded-full px-3 py-1 text-xs font-medium transition ${genres.includes(g) ? 'bg-white text-black' : 'bg-raised text-muted ring-1 ring-white/10 hover:text-white'}`}
                >
                  {g}
                </button>
              ))}
            </div>
          </fieldset>

          <button
            type="submit"
            className="w-full rounded-lg bg-accent py-3 text-sm font-semibold text-white transition hover:bg-accent-strong"
          >
            Add movie
          </button>
        </form>
      </div>
    </div>,
    document.body,
  )
}
