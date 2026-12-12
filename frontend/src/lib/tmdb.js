// Client for The Movie Database (TMDB), which supplies posters, backdrops, trailers and actor photos.
// The movie data itself comes from the GraphQL API; TMDB only adds the pictures around it.

const TOKEN = import.meta.env.VITE_TMDB_TOKEN
const API = 'https://api.themoviedb.org/3'
const IMAGES = 'https://image.tmdb.org/t/p'

// TMDB rate-limits bursts, so only a handful of requests are allowed to run at the same time
const MAX_CONCURRENT = 8
let running = 0
const waiting = []

async function request(path, params) {
  const res = await fetch(`${API}${path}?${new URLSearchParams(params)}`, {
    headers: { Authorization: `Bearer ${TOKEN}` },
  })
  if (!res.ok) throw new Error(`TMDB answered ${res.status} for ${path}`)
  return res.json()
}

function runNext() {
  while (running < MAX_CONCURRENT && waiting.length > 0) {
    const { path, params, resolve, reject } = waiting.shift()
    running++
    request(path, params).then(resolve, reject).finally(() => {
      running--
      runNext()
    })
  }
}

// Put a request in the queue and resolve with its JSON once it has had its turn
function get(path, params = {}) {
  return new Promise((resolve, reject) => {
    waiting.push({ path, params, resolve, reject })
    runNext()
  })
}

const image = (size, path) => (path ? `${IMAGES}/${size}${path}` : null)

const NOT_FOUND = {
  tmdbId: null, poster: null, backdrop: null, backdropLarge: null, rating: null, voteCount: null, overview: null,
}

// Find a movie by title. Tries title + year first, then the title alone, then the part
// before a colon or dash ("Avengers: Endgame" becomes "Avengers").
export async function findMovie(title, year) {
  const attempts = []
  if (year) attempts.push({ query: title, year })
  attempts.push({ query: title })
  const short = title.split(/[:\-–]/)[0].trim()
  if (short && short !== title) attempts.push({ query: short })

  for (const params of attempts) {
    const data = await get('/search/movie', params)
    const hit = data.results?.[0]
    if (hit) {
      return {
        tmdbId: hit.id,
        poster: image('w342', hit.poster_path),
        backdrop: image('w780', hit.backdrop_path),
        backdropLarge: image('w1280', hit.backdrop_path),
        rating: hit.vote_count > 0 ? hit.vote_average : null,
        voteCount: hit.vote_count || null,
        overview: hit.overview || null,
      }
    }
  }
  return NOT_FOUND
}

// The YouTube key of a movie's trailer (or teaser, if there is no trailer), or null
export async function findTrailer(tmdbId) {
  const data = await get(`/movie/${tmdbId}/videos`)
  const videos = (data.results ?? []).filter((v) => v.site === 'YouTube')
  const pick = videos.find((v) => v.type === 'Trailer') ?? videos.find((v) => v.type === 'Teaser')
  return pick?.key ?? null
}

// An actor's profile photo, looked up by name
export async function findPerson(name) {
  const data = await get('/search/person', { query: name })
  const person = data.results?.[0]
  return { name: person?.name ?? name, image: image('w185', person?.profile_path) }
}
