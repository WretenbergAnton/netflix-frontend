import { createLookup } from './useLookup.js'
import { findMovie } from '../lib/tmdb.js'

const useMovieLookup = createLookup((key) => {
  const [title, year] = JSON.parse(key)
  return findMovie(title, year)
})

// Poster, backdrop, rating and overview for a movie. Pass enabled = false to wait
// (for example until a card has scrolled into view).
export function useTMDB(title, year, enabled = true) {
  return useMovieLookup(title ? JSON.stringify([title, year ?? null]) : null, enabled)
}
