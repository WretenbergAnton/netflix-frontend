import { useState } from 'react'
import { useQuery } from '@apollo/client/react'
import { SEARCH_MOVIES } from '../graphql/queries.js'
import { useTMDB } from '../hooks/useTMDB.js'
import MovieModal from './MovieModal.jsx'
import Icon from './Icon.jsx'

const FEATURED = [
  { title: 'Inception', releaseYear: 2010 },
  { title: 'Interstellar', releaseYear: 2014 },
  { title: 'The Dark Knight', releaseYear: 2008 },
  { title: 'Avengers: Endgame', releaseYear: 2019 },
  { title: 'Gladiator', releaseYear: 2000 },
]

// One featured movie per visit, picked when the page loads
const PICK = FEATURED[Math.floor(Math.random() * FEATURED.length)]

// Full-width banner at the top of the home page: backdrop, title, overview and two actions
export default function HeroBanner() {
  // 'trailer' or 'info' while the detail view is open, otherwise null
  const [open, setOpen] = useState(null)
  const tmdb = useTMDB(PICK.title, PICK.releaseYear)

  // Fetch the movie's own record from the API, so that the detail view has its id, genres and cast
  const { data } = useQuery(SEARCH_MOVIES, { variables: { title: PICK.title } })
  const record = data?.searchMovies?.find((m) => m.title === PICK.title && m.releaseYear === PICK.releaseYear)
  const movie = record ?? { ...PICK, id: `featured-${PICK.title}`, genres: [], actors: [] }
  const genres = movie.genres.slice(0, 3).map((g) => g.name).join(' · ')

  return (
    <header className="relative h-[clamp(26rem,62vw,40rem)] w-full overflow-hidden">
      {tmdb?.backdropLarge && (
        <img src={tmdb.backdropLarge} alt="" className="absolute inset-0 h-full w-full object-cover object-top animate-fade" />
      )}
      <div className="absolute inset-0 bg-gradient-to-r from-ink via-ink/60 to-transparent" />
      <div className="absolute inset-0 bg-gradient-to-t from-ink via-transparent to-ink/40" />

      <div className="absolute inset-x-4 bottom-10 max-w-xl sm:inset-x-12 sm:bottom-20">
        <p className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-accent-strong">Featured</p>
        <h1 className="text-4xl font-black leading-[1.05] tracking-tight text-white drop-shadow-lg sm:text-6xl">{movie.title}</h1>

        <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-white/80">
          {tmdb?.rating != null && (
            <span className="flex items-center gap-1.5 font-semibold text-gold">
              <Icon name="star" size={15} /> {tmdb.rating.toFixed(1)}
            </span>
          )}
          <span>{movie.releaseYear}</span>
          {genres && <span>{genres}</span>}
        </div>

        {tmdb?.overview && <p className="mt-4 text-sm leading-relaxed text-white/80 line-clamp-3 sm:text-base">{tmdb.overview}</p>}

        <div className="mt-6 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => setOpen('trailer')}
            className="inline-flex items-center gap-2.5 rounded-lg bg-white px-6 py-3 text-sm font-semibold text-black transition hover:bg-white/85"
          >
            <Icon name="play" size={18} /> Watch trailer
          </button>
          <button
            type="button"
            onClick={() => setOpen('info')}
            className="inline-flex items-center gap-2.5 rounded-lg bg-white/15 px-6 py-3 text-sm font-semibold text-white ring-1 ring-white/20 backdrop-blur-md transition hover:bg-white/25"
          >
            <Icon name="info" size={18} /> More info
          </button>
        </div>
      </div>

      {open && <MovieModal movie={movie} startWithTrailer={open === 'trailer'} onClose={() => setOpen(null)} />}
    </header>
  )
}
