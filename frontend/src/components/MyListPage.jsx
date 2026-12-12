import { useFavoritesContext } from '../context/FavoritesContext.jsx'
import MovieCard from './MovieCard.jsx'
import Icon from './Icon.jsx'

// Page that displays all movies the user has saved to their list
export default function MyListPage() {
  const { favorites } = useFavoritesContext()

  return (
    <main className="px-4 pb-16 pt-24 sm:px-12 sm:pt-32">
      <h1 className="text-3xl font-bold tracking-tight text-white">My List</h1>
      <p className="mb-8 mt-2 text-sm text-muted">
        {favorites.length === 0 ? 'Nothing saved yet' : `${favorites.length} saved ${favorites.length === 1 ? 'movie' : 'movies'}`}
      </p>

      {favorites.length === 0 ? (
        <div className="flex max-w-md items-start gap-4 rounded-2xl bg-surface p-6 ring-1 ring-white/10">
          <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-raised text-accent-strong">
            <Icon name="heart" size={18} />
          </span>
          <p className="text-sm leading-relaxed text-muted">
            Press the heart on a movie, or “Add to My List” in its detail view, and it will be kept here.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(8.25rem,1fr))] gap-3 sm:grid-cols-[repeat(auto-fill,minmax(11.75rem,1fr))] sm:gap-4">
          {favorites.map((m) => <MovieCard key={m.id} movie={m} fluid />)}
        </div>
      )}
    </main>
  )
}
