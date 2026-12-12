import { createLookup } from './useLookup.js'
import { findPerson } from '../lib/tmdb.js'

const usePersonLookup = createLookup(findPerson)

// Given an actor's name, returns { name, image } with their profile photo from TMDB
export function useActorImage(name) {
  return usePersonLookup(name || null)
}
