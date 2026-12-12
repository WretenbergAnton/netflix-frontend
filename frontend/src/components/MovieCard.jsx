import { useState } from 'react'
import { useTMDB } from '../hooks/useTMDB.js'
import { useInView } from '../hooks/useInView.js'
import { useFavoritesContext } from '../context/FavoritesContext.jsx'
import MovieModal from './MovieModal.jsx'
import Poster from './Poster.jsx'
import Icon from './Icon.jsx'

// A poster card. Hovering or focusing it reveals rating, year and genres, and a click opens the
// detail view. The poster is only looked up once the card is close to being visible, so a page
// with hundreds of cards does not ask TMDB about all of them at once.
// `fluid` lets the card fill its grid cell instead of keeping the fixed width used in rows.
export default function MovieCard({ movie, onRemove, fluid = false }) {
  const [open, setOpen] = useState(false)
  const [ref, seen] = useInView()
  const tmdb = useTMDB(movie.title, movie.releaseYear, seen)
  const { toggle, isSaved } = useFavoritesContext()

  const saved = isSaved(movie.id)
  const score = tmdb?.rating ?? movie.voteAverage
  const genres = movie.genres?.slice(0, 2).map((g) => g.name).join(' · ')

  return (
    <div ref={ref} className={`group relative flex-shrink-0 snap-start ${fluid ? 'w-full' : 'w-[132px] sm:w-[188px]'}`}>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="relative block aspect-[2/3] w-full overflow-hidden rounded-lg bg-surface text-left ring-1 ring-white/10 transition duration-300 ease-soft group-hover:-translate-y-1.5 group-hover:shadow-2xl group-hover:shadow-black/70 group-hover:ring-white/35"
      >
        <Poster src={tmdb?.poster} title={movie.title} />
        <span className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/5 to-transparent" />
        <span className="absolute inset-0 bg-black/45 opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-within:opacity-100" />

        <span className="absolute inset-x-0 bottom-0 block p-3">
          <span className="text-sm font-semibold leading-tight text-white line-clamp-2">{movie.title}</span>
          {/* Extra details slide open below the title */}
          <span className="grid grid-rows-[0fr] transition-[grid-template-rows] duration-300 ease-soft group-hover:grid-rows-[1fr] group-focus-within:grid-rows-[1fr]">
            <span className="block overflow-hidden">
              <span className="flex items-center gap-2 pt-1.5 text-xs text-white/80">
                {score != null && (
                  <span className="flex items-center gap-1 font-semibold text-gold">
                    <Icon name="star" size={12} /> {score.toFixed(1)}
                  </span>
                )}
                {movie.releaseYear && <span>{movie.releaseYear}</span>}
              </span>
              {genres && <span className="block truncate pt-0.5 text-xs text-white/60">{genres}</span>}
            </span>
          </span>
        </span>
      </button>

      {/* Save to My List: always shown once saved, otherwise on hover or keyboard focus */}
      <button
        type="button"
        onClick={() => toggle(movie)}
        aria-pressed={saved}
        aria-label={saved ? `Remove ${movie.title} from My List` : `Add ${movie.title} to My List`}
        className={`absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full bg-black/65 backdrop-blur-md transition duration-300 ease-soft hover:scale-110 hover:bg-black/85 group-hover:-translate-y-1.5 ${saved ? 'text-accent-strong' : 'text-white opacity-0 focus-visible:opacity-100 group-hover:opacity-100'}`}
      >
        <Icon name="heart" size={15} filled={saved} />
      </button>

      {onRemove && (
        <button
          type="button"
          onClick={() => onRemove(movie.id)}
          aria-label={`Remove ${movie.title} from My Movies`}
          className="absolute left-2 top-2 flex h-8 w-8 items-center justify-center rounded-full bg-black/65 text-white opacity-0 backdrop-blur-md transition duration-300 ease-soft hover:scale-110 hover:bg-black/85 focus-visible:opacity-100 group-hover:-translate-y-1.5 group-hover:opacity-100"
        >
          <Icon name="trash" size={14} />
        </button>
      )}

      {open && <MovieModal movie={movie} onClose={() => setOpen(false)} onRemove={onRemove} />}
    </div>
  )
}
