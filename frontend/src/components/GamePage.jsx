import { useMemo, useState } from 'react'
import { useQuery } from '@apollo/client/react'
import { MOVIES_FOR_QUIZ } from '../graphql/queries.js'
import { useTMDB } from '../hooks/useTMDB.js'
import Poster from './Poster.jsx'
import Icon from './Icon.jsx'

// The quiz draws from the first three pages of 1,000 movies
const PAGE_SIZE = 1000
// How many movies a round shows, and how many of them the actor can be in at most
const OPTIONS = 4
const MAX_CORRECT = 2

// Returns a shuffled copy (Fisher–Yates)
function shuffle(list) {
  const copy = [...list]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

const pickRandom = (list) => list[Math.floor(Math.random() * list.length)]

// Look and wording for each state an answer can be in
const STATES = {
  default: { ring: 'ring-white/10', tint: '', badge: null },
  selected: { ring: 'ring-2 ring-white', tint: 'bg-white/10', badge: null },
  correct: { ring: 'ring-2 ring-emerald-400', tint: 'bg-emerald-400/25', badge: { icon: 'check', color: 'bg-emerald-400', text: 'correct' } },
  wrong: { ring: 'ring-2 ring-red-400', tint: 'bg-red-400/25', badge: { icon: 'close', color: 'bg-red-400', text: 'wrong' } },
  missed: { ring: 'ring-2 ring-amber-300', tint: 'bg-amber-300/20', badge: { icon: 'info', color: 'bg-amber-300', text: 'missed' } },
}

// A single movie poster shown as an answer option
function MovieOption({ movie, state, onClick, disabled }) {
  const tmdb = useTMDB(movie.title, movie.releaseYear)
  const { ring, tint, badge } = STATES[state]

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={state === 'selected'}
      className={`relative aspect-[2/3] w-[9rem] flex-shrink-0 overflow-hidden rounded-xl bg-surface text-left ring-1 transition duration-300 ease-soft enabled:hover:-translate-y-1 sm:w-[10.5rem] ${ring}`}
    >
      <Poster src={tmdb?.poster} title={movie.title} />
      <span className={`absolute inset-0 ${tint}`} />
      <span className="absolute inset-0 bg-gradient-to-t from-black/90 via-transparent to-transparent" />

      {badge && (
        <span className={`absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full text-black ${badge.color}`}>
          <Icon name={badge.icon} size={15} />
        </span>
      )}

      <span className="absolute inset-x-0 bottom-0 block p-2.5 text-center">
        <span className="text-xs font-semibold leading-tight text-white line-clamp-2">{movie.title}</span>
        <span className="block text-xs text-white/60">{movie.releaseYear}</span>
        {badge && <span className="sr-only">, {badge.text}</span>}
      </span>
    </button>
  )
}

// Actor quiz: pick an actor (or a random one) and mark the movies they appear in
export default function GamePage() {
  const first = useQuery(MOVIES_FOR_QUIZ, { variables: { limit: PAGE_SIZE, offset: 0 } })
  const second = useQuery(MOVIES_FOR_QUIZ, { variables: { limit: PAGE_SIZE, offset: PAGE_SIZE } })
  const third = useQuery(MOVIES_FOR_QUIZ, { variables: { limit: PAGE_SIZE, offset: 2 * PAGE_SIZE } })

  // round: { actor, actorMovies, options: [{ movie, isCorrect }], random }
  const [round, setRound] = useState(null)
  const [selected, setSelected] = useState(() => new Set())
  const [revealed, setRevealed] = useState(false)
  const [score, setScore] = useState(0)
  const [streak, setStreak] = useState(0)
  const [best, setBest] = useState(() => Number(localStorage.getItem('actor_best') ?? 0))
  const [search, setSearch] = useState('')

  // All movies in the pool, and a list of [actor, their movies]
  const { movies, actors } = useMemo(() => {
    if (!first.data || !second.data || !third.data) return { movies: [], actors: [] }
    const pool = [first.data, second.data, third.data].flatMap((d) => d.movies.movies)
    const map = new Map()
    pool.forEach((m) => {
      m.actors?.forEach((a) => {
        if (!map.has(a.name)) map.set(a.name, [])
        map.get(a.name).push(m)
      })
    })
    return { movies: pool, actors: [...map.entries()] }
  }, [first.data, second.data, third.data])

  // Search suggestions (shown after 2 characters)
  const suggestions = search.trim().length >= 2
    ? actors.filter(([name]) => name.toLowerCase().includes(search.trim().toLowerCase())).slice(0, 6)
    : []

  // Build a round: some of the actor's movies, filled up with movies they are not in
  function startRound(actor, actorMovies, random) {
    const correct = shuffle(actorMovies).slice(0, MAX_CORRECT)
    const theirs = new Set(actorMovies.map((m) => m.id))
    const wrong = shuffle(movies.filter((m) => !theirs.has(m.id))).slice(0, OPTIONS - correct.length)
    setRound({
      actor,
      actorMovies,
      random,
      options: shuffle([
        ...correct.map((movie) => ({ movie, isCorrect: true })),
        ...wrong.map((movie) => ({ movie, isCorrect: false })),
      ]),
    })
    setSelected(new Set())
    setRevealed(false)
    setSearch('')
  }

  // A random actor, preferring those with more than one movie so the rounds vary
  function startRandom() {
    const busy = actors.filter(([, ms]) => ms.length >= 2)
    const [name, actorMovies] = pickRandom(busy.length > 0 ? busy : actors)
    startRound(name, actorMovies, true)
  }

  // After a random actor comes another random actor; a chosen actor gets a new set of movies
  function next() {
    if (round.random) startRandom()
    else startRound(round.actor, round.actorMovies, false)
  }

  function toggleSelect(id) {
    if (revealed) return
    setSelected((prev) => {
      const set = new Set(prev)
      if (!set.delete(id)) set.add(id)
      return set
    })
  }

  const correctIds = new Set(round?.options.filter((o) => o.isCorrect).map((o) => o.movie.id))
  const allRight = selected.size === correctIds.size && [...selected].every((id) => correctIds.has(id))

  function submit() {
    if (selected.size === 0 || revealed) return
    setRevealed(true)
    if (allRight) {
      const newScore = score + 1
      setScore(newScore)
      setStreak(streak + 1)
      if (newScore > best) {
        setBest(newScore)
        localStorage.setItem('actor_best', newScore)
      }
    } else {
      setStreak(0)
    }
  }

  function stateOf(option) {
    const picked = selected.has(option.movie.id)
    if (!revealed) return picked ? 'selected' : 'default'
    if (option.isCorrect) return picked ? 'correct' : 'missed'
    return picked ? 'wrong' : 'default'
  }

  const centred = 'flex min-h-dvh flex-col items-center justify-center gap-6 px-4'
  const primary = 'inline-flex items-center gap-2 rounded-xl bg-accent px-7 py-3 text-sm font-semibold text-white transition hover:bg-accent-strong disabled:opacity-30'

  if (first.error || second.error || third.error) {
    return <main className={centred}><p className="text-sm text-accent-strong" role="alert">Could not load game data. Please try again.</p></main>
  }

  if (movies.length === 0) {
    return <main className={centred} aria-busy="true"><p className="text-sm text-muted" role="status">Loading game…</p></main>
  }

  // Actor picker screen
  if (!round) {
    return (
      <main className={centred}>
        <div className="text-center">
          <h1 className="text-4xl font-black tracking-tight text-white">Actor Quiz</h1>
          <p className="mt-3 text-sm text-muted">Search for an actor or let chance pick one</p>
        </div>

        <div className="relative w-full max-w-sm">
          <Icon name="search" size={16} className="pointer-events-none absolute left-4 top-1/2 z-10 -translate-y-1/2 text-white/50" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search actor"
            aria-label="Search actor"
            className="w-full rounded-xl bg-raised py-3 pl-11 pr-4 text-base text-white outline-none ring-1 ring-white/10 transition placeholder:text-faint focus:ring-2 focus:ring-accent sm:text-sm"
          />
          {suggestions.length > 0 && (
            <ul className="absolute inset-x-0 top-full z-10 mt-2 overflow-hidden rounded-xl bg-surface shadow-2xl ring-1 ring-white/10">
              {suggestions.map(([name, ms]) => (
                <li key={name}>
                  <button
                    type="button"
                    onClick={() => startRound(name, ms, false)}
                    className="flex w-full justify-between gap-4 px-4 py-3 text-left text-sm text-white transition hover:bg-white/10"
                  >
                    <span className="truncate">{name}</span>
                    <span className="flex-shrink-0 text-faint">{ms.length} {ms.length === 1 ? 'movie' : 'movies'}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <button type="button" onClick={startRandom} className={primary}>
          <Icon name="shuffle" size={17} /> Random actor
        </button>
      </main>
    )
  }

  return (
    <main className="flex min-h-dvh flex-col items-center gap-7 px-4 pb-16 pt-24 sm:gap-8 sm:pt-28">
      {/* Score / Streak / Best */}
      <dl className="flex divide-x divide-line overflow-hidden rounded-2xl bg-surface ring-1 ring-white/10">
        {[['Score', score, 'text-white'], ['Streak', streak, 'text-orange-400'], ['Best', best, 'text-gold']].map(([label, value, color]) => (
          <div key={label} className="flex flex-col-reverse items-center px-7 py-4 sm:px-10">
            <dd className={`text-3xl font-black ${color}`}>{value}</dd>
            <dt className="mb-1 text-xs font-semibold uppercase tracking-widest text-faint">{label}</dt>
          </div>
        ))}
      </dl>

      {/* Current actor */}
      <div className="w-full max-w-md rounded-2xl bg-surface px-6 py-5 text-center ring-1 ring-white/10">
        <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-faint">Which of these movies is this actor in?</p>
        <h1 className="text-3xl font-black tracking-tight text-white">{round.actor}</h1>
      </div>

      {/* Answer options */}
      <div className="flex max-w-3xl flex-wrap justify-center gap-4">
        {round.options.map((o) => (
          <MovieOption key={o.movie.id} movie={o.movie} state={stateOf(o)} disabled={revealed} onClick={() => toggleSelect(o.movie.id)} />
        ))}
      </div>

      <p className={`min-h-7 text-lg font-bold ${allRight ? 'text-emerald-400' : 'text-red-400'}`} role="status">
        {revealed && (allRight ? 'Correct!' : 'Not quite. The yellow ones are movies you missed.')}
      </p>

      {/* Action buttons */}
      <div className="flex flex-wrap justify-center gap-3">
        {!revealed ? (
          <button type="button" onClick={submit} disabled={selected.size === 0} className={primary}>Submit</button>
        ) : (
          <>
            <button type="button" onClick={next} className={primary}>Next <Icon name="right" size={17} /></button>
            <button
              type="button"
              onClick={() => setRound(null)}
              className="rounded-xl bg-raised px-6 py-3 text-sm font-semibold text-white ring-1 ring-white/10 transition hover:bg-line"
            >
              Change actor
            </button>
          </>
        )}
      </div>
    </main>
  )
}
