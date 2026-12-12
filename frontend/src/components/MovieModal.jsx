import { useId, useState } from 'react'
import { createPortal } from 'react-dom'
import { useTMDB } from '../hooks/useTMDB.js'
import { useTrailer } from '../hooks/useTrailer.js'
import { useActorImage } from '../hooks/useActorImage.js'
import { useDialog } from '../hooks/useDialog.js'
import { useFavoritesContext } from '../context/FavoritesContext.jsx'
import Icon from './Icon.jsx'

// Round actor portrait from TMDB that links to a search for the actor on IMDb
function ActorCard({ actor }) {
  const person = useActorImage(actor.name)
  return (
    <a
      href={`https://www.imdb.com/find/?q=${encodeURIComponent(actor.name)}&s=nm`}
      target="_blank"
      rel="noopener noreferrer"
      className="group/actor flex w-20 flex-shrink-0 flex-col items-center gap-2 rounded-lg"
    >
      <span className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-full bg-raised ring-1 ring-white/10 transition group-hover/actor:ring-white/40">
        {person?.image
          ? <img src={person.image} alt="" className="h-full w-full object-cover" loading="lazy" />
          : <span className="text-lg font-semibold text-faint">{actor.name[0]}</span>}
      </span>
      <span className="text-center text-xs font-medium leading-tight text-white line-clamp-2">{actor.name}</span>
      {actor.character && <span className="-mt-1.5 text-center text-xs text-faint line-clamp-1">{actor.character}</span>}
    </a>
  )
}

// Detail view for one movie: backdrop or trailer, rating, genres, overview, cast and actions.
// Rendered on top of the page (in a portal) so that it is never clipped by a scrolling row.
export default function MovieModal({ movie, onClose, onRemove, startWithTrailer = false }) {
  const tmdb = useTMDB(movie.title, movie.releaseYear)
  const trailerKey = useTrailer(tmdb?.tmdbId)
  const [wantsTrailer, setWantsTrailer] = useState(startWithTrailer)
  const { toggle, isSaved } = useFavoritesContext()
  const dialog = useDialog(onClose)
  const titleId = useId()

  const saved = isSaved(movie.id)
  const playing = wantsTrailer && Boolean(trailerKey)
  const picture = tmdb?.backdropLarge ?? tmdb?.poster
  const score = tmdb?.rating ?? movie.voteAverage
  const whereToWatch = `https://www.google.com/search?q=${encodeURIComponent(`watch ${movie.title} ${movie.releaseYear ?? ''}`.trim())}`

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 backdrop-blur-sm animate-fade sm:items-center sm:p-6"
      onClick={onClose}
    >
      <div
        ref={dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className="relative max-h-[92dvh] w-full overflow-y-auto rounded-t-2xl bg-surface shadow-2xl ring-1 ring-white/10 outline-none animate-rise no-scrollbar sm:max-w-3xl sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Backdrop, or the trailer once it has been started */}
        <div className="relative aspect-video bg-black">
          {playing ? (
            <iframe
              title={`Trailer for ${movie.title}`}
              src={`https://www.youtube-nocookie.com/embed/${trailerKey}?autoplay=1&rel=0`}
              className="absolute inset-0 h-full w-full"
              allow="autoplay; encrypted-media; picture-in-picture"
              allowFullScreen
            />
          ) : (
            <>
              {picture && <img src={picture} alt="" className="absolute inset-0 h-full w-full object-cover animate-fade" />}
              <div className="absolute inset-0 bg-gradient-to-t from-surface via-surface/10 to-transparent" />
              {trailerKey && (
                <button
                  type="button"
                  onClick={() => setWantsTrailer(true)}
                  className="absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 items-center gap-2.5 rounded-full bg-black/55 py-2.5 pl-4 pr-5 text-sm font-semibold text-white ring-1 ring-white/30 backdrop-blur-md transition hover:scale-105 hover:bg-black/70"
                >
                  <Icon name="play" size={18} /> Watch trailer
                </button>
              )}
            </>
          )}
          {playing && (
            <button
              type="button"
              onClick={() => setWantsTrailer(false)}
              className="absolute left-3 top-3 rounded-full bg-black/60 px-3.5 py-1.5 text-xs font-medium text-white backdrop-blur-md transition hover:bg-black/80"
            >
              Stop trailer
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-black/60 text-white backdrop-blur-md transition hover:bg-black/80"
          >
            <Icon name="close" size={18} />
          </button>
        </div>

        <div className={`relative px-5 pb-7 sm:px-8 sm:pb-8 ${playing ? 'pt-6' : '-mt-12 sm:-mt-16'}`}>
          <h2 id={titleId} className="text-2xl font-bold tracking-tight text-white sm:text-3xl">{movie.title}</h2>

          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted">
            {score != null && (
              <span className="flex items-center gap-1.5 font-semibold text-gold">
                <Icon name="star" size={15} /> {score.toFixed(1)}
              </span>
            )}
            {tmdb?.voteCount && <span>{tmdb.voteCount.toLocaleString('en-US')} votes</span>}
            {movie.releaseYear && <span>{movie.releaseYear}</span>}
            {movie.isCustom && <span className="rounded-full bg-raised px-2.5 py-0.5 text-xs text-white">Added by you</span>}
          </div>

          {movie.genres?.length > 0 && (
            <ul className="mt-4 flex flex-wrap gap-2">
              {movie.genres.map((g) => (
                <li key={g.name} className="rounded-full bg-raised px-3 py-1 text-xs text-muted ring-1 ring-white/5">{g.name}</li>
              ))}
            </ul>
          )}

          {tmdb?.overview && <p className="mt-5 max-w-prose text-[15px] leading-relaxed text-white/85">{tmdb.overview}</p>}

          {movie.actors?.length > 0 && (
            <section className="mt-7">
              <h3 className="mb-3 text-xs font-semibold uppercase tracking-widest text-faint">Cast</h3>
              <div className="-mx-1 flex gap-3 overflow-x-auto px-1 py-1 no-scrollbar">
                {movie.actors.slice(0, 10).map((actor, i) => <ActorCard key={`${actor.name}-${i}`} actor={actor} />)}
              </div>
            </section>
          )}

          <div className="mt-7 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => toggle(movie)}
              aria-pressed={saved}
              className={`inline-flex items-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold transition ${saved ? 'bg-accent text-white hover:bg-accent-strong' : 'bg-white text-black hover:bg-white/85'}`}
            >
              <Icon name={saved ? 'check' : 'heart'} size={17} /> {saved ? 'In My List' : 'Add to My List'}
            </button>
            <a
              href={whereToWatch}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-lg bg-raised px-5 py-2.5 text-sm font-semibold text-white ring-1 ring-white/10 transition hover:bg-line"
            >
              Where to watch <Icon name="external" size={15} />
            </a>
            {onRemove && (
              <button
                type="button"
                onClick={() => { onRemove(movie.id); onClose() }}
                className="inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold text-muted transition hover:bg-raised hover:text-white"
              >
                <Icon name="trash" size={16} /> Remove
              </button>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body,
  )
}
