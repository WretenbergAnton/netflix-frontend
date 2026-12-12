import { gql } from '@apollo/client'

// The fields every movie card and detail view needs
export const MOVIE_FIELDS = gql`
  fragment MovieFields on Movie {
    id
    title
    releaseYear
    rating
    voteAverage
    popularity
    genres { name }
    actors { name character }
  }
`

// One page of the catalogue
export const MOVIES_PAGE = gql`
  query MoviesPage($limit: Int, $offset: Int) {
    movies(limit: $limit, offset: $offset) {
      totalCount
      movies { ...MovieFields }
    }
  }
  ${MOVIE_FIELDS}
`

// Movies whose title contains the search text
export const SEARCH_MOVIES = gql`
  query SearchMovies($title: String!) {
    searchMovies(title: $title) { ...MovieFields }
  }
  ${MOVIE_FIELDS}
`

// Looks up many titles in a single request by giving each search its own alias (t0, t1, ...)
export function titlesQuery(titles) {
  const searches = titles.map((title, i) => `t${i}: searchMovies(title: ${JSON.stringify(title)}) { ...MovieFields }`)
  return gql`
    query Titles {
      ${searches.join('\n')}
    }
    ${MOVIE_FIELDS}
  `
}

// A large, light page for the statistics: many movies, few fields
export const MOVIES_FOR_STATS = gql`
  query MoviesForStats($limit: Int, $offset: Int) {
    movies(limit: $limit, offset: $offset) {
      totalCount
      movies {
        id
        title
        releaseYear
        popularity
        genres { name }
      }
    }
  }
`

// The same kind of page for the quiz, which also needs to know who acts in each movie
export const MOVIES_FOR_QUIZ = gql`
  query MoviesForQuiz($limit: Int, $offset: Int) {
    movies(limit: $limit, offset: $offset) {
      movies {
        id
        title
        releaseYear
        actors { name character }
      }
    }
  }
`
