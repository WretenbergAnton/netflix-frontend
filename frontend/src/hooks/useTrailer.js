import { createLookup } from './useLookup.js'
import { findTrailer } from '../lib/tmdb.js'

const useTrailerLookup = createLookup(findTrailer)

// Given a TMDB movie ID, returns a YouTube video key (or null if no trailer was found)
export function useTrailer(tmdbId) {
  return useTrailerLookup(tmdbId ?? null)
}
