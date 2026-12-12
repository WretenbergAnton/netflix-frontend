import { useMemo } from 'react'
import { useQuery } from '@apollo/client/react'
import { titlesQuery } from '../graphql/queries.js'
import MovieCard from './MovieCard.jsx'
import MovieRow from './MovieRow.jsx'

const POPULAR_TITLES = [
  'Avengers: Endgame',
  'Avengers: Infinity War',
  'Iron Man',
  'Captain America: The Winter Soldier',
  'Spider-Man: No Way Home',
  'The Dark Knight',
  'The Batman',
  'Black Panther',
  'Deadpool',
  'Logan',

  'Interstellar',
  'Inception',
  'Dune',
  'Dune: Part Two',
  'The Matrix',
  'Blade Runner 2049',
  'Arrival',
  'Gravity',
  'Tenet',
  'Edge of Tomorrow',

  'Gladiator',
  'Mad Max: Fury Road',
  'John Wick',
  'John Wick: Chapter 4',
  'Mission: Impossible - Fallout',
  'Mission: Impossible - Dead Reckoning',
  'Top Gun: Maverick',
  'Pirates of the Caribbean: The Curse of the Black Pearl',

  'The Lord of the Rings: The Fellowship of the Ring',
  'The Lord of the Rings: The Two Towers',
  'The Lord of the Rings: The Return of the King',
  'Harry Potter and the Sorcerer’s Stone',
  'Harry Potter and the Deathly Hallows Part 2',
  'The Hobbit: An Unexpected Journey',

  'Oppenheimer',
  'The Shawshank Redemption',
  'Forrest Gump',
  'Fight Club',
  'The Social Network',
  'Whiplash',
  'Parasite',
  'Joker',

  'The Wolf of Wall Street',
  'Goodfellas',
  'The Godfather',
  'The Godfather Part II',
  'Scarface',
  'The Departed',

  'Superbad',
  'Step Brothers',
  'The Hangover',
  '21 Jump Street',
  'Mean Girls',

  'Titanic',
  'La La Land',
  'The Notebook',
  'Pride & Prejudice',

  'The Conjuring',
  'Get Out',
  'A Quiet Place',
  'It',
  'Hereditary',
  'The Nun',

  'Barbie',
  'Everything Everywhere All at Once',
  'The Menu',
  'Glass Onion: A Knives Out Mystery',
  'No Time to Die',
  'Doctor Strange in the Multiverse of Madness',
]

// All titles are looked up in one request instead of one request per title
const POPULAR_QUERY = titlesQuery(POPULAR_TITLES)

// A title search also matches sequels and unrelated movies that contain the words, so the
// row keeps only the most popular results
const ROW_LENGTH = 40

// Row of hand-picked crowd favourites at the top of the home page
export default function PopularRow() {
  const { data } = useQuery(POPULAR_QUERY)

  const movies = useMemo(() => {
    const seen = new Set()
    return Object.values(data ?? {})
      .flat()
      .filter((m) => m?.id != null && !seen.has(m.id) && seen.add(m.id))
      .sort((a, b) => (b.popularity ?? 0) - (a.popularity ?? 0))
      .slice(0, ROW_LENGTH)
  }, [data])

  if (movies.length === 0) return null

  return (
    <MovieRow title="Popular">
      {movies.map((m) => <MovieCard key={m.id} movie={m} />)}
    </MovieRow>
  )
}
