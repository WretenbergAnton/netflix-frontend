# Movie Browser

A web app for exploring a catalogue of more than 16,000 movies: browse by genre, search by title, filter by year and rating, read the statistics and play an actor quiz. The app is the front end of a two-part project. The data comes from a [GraphQL API](https://github.com/WretenbergAnton/netflix-graphql-api) that I built first; this repository is the React app on top of it.

**[Open the app](https://netflix-frontend-production.up.railway.app)** (sign in with a Google account)

![The home page: a featured movie above a row of popular movies](docs/home.webp)

## What you can do

| | |
|---|---|
| ![Detail view for a movie, with trailer button, rating, overview and cast](docs/detail.webp) | ![Search results shown in a panel below the search field](docs/search.webp) |
| **Open a movie** to see its trailer, rating, overview and cast. Save it to your own list with one click. | **Search** all titles as you type. Results appear after 300 ms of quiet, so the API is not asked on every keystroke. |
| ![Statistics page with key numbers, a line chart and two bar charts](docs/stats.webp) | ![Actor quiz with four movie posters, two of them marked as correct](docs/quiz.webp) |
| **Read the statistics**: releases per year, the biggest genres and the most popular movies. Clicking a genre bar opens that genre on the home page. | **Play the actor quiz**: pick an actor or let chance decide, then mark the movies they appear in. |

It also works on a phone:

<p>
  <img src="docs/phone-home.webp" width="30%" alt="The home page on a phone">
  <img src="docs/phone-detail.webp" width="30%" alt="A movie's detail view on a phone">
  <img src="docs/phone-stats.webp" width="30%" alt="The statistics page on a phone">
</p>

Other things worth knowing about:

- **Filters** for genre, year range and minimum rating, in one row above the genre rows.
- **Your own movies**: add a title that is missing from the catalogue. It is stored in your browser and gets a row of its own.
- **Keyboard and screen reader support**: every card and control can be reached with Tab, dialogs keep focus inside and give it back when they close, and each chart carries its numbers as a table for screen readers.

## How it fits together

```mermaid
flowchart LR
    B["Browser<br/>React app"]
    S["Express server<br/>serves the app, handles sign-in"]
    G["Google"]
    A["GraphQL API<br/>Apollo Server, Prisma"]
    D[("PostgreSQL<br/>16,000 movies")]
    T["TMDB"]

    B -- "movies, search (GraphQL + JWT)" --> A
    A --> D
    B -- "posters, trailers, actor photos" --> T
    B -- "sign in" --> S
    S -- "OAuth 2.0" --> G
    S -- "log in or register the user" --> A
```

**Movie data** comes from the GraphQL API through Apollo Client, which caches every page it has fetched. **Pictures** are not part of that data set, so posters, backdrops, trailers and actor photos are looked up at [TMDB](https://www.themoviedb.org/) by title and year.

**Sign-in** goes through a small Express server. It sends the browser to Google, and when Google sends it back the server logs the user in to the GraphQL API (or registers them on their first visit) and receives a JWT. The browser gets that token in the part of the address after the `#`, which browsers never send to a server, stores it and attaches it to every API request. The server keeps nothing afterwards: no sessions and no cookies.

## Decisions worth pointing out

**Posters are fetched only for cards you can see.** The home page holds several hundred cards, most of them outside the window. Each card waits until it is about to scroll into view before it asks TMDB for its poster, identical questions share one request, and answers are cached for the rest of the visit. On a 1440 × 900 window the page makes around ten TMDB requests while loading, where it used to make more than 400.

**One request instead of many.** The "Popular" row is built from about 70 hand-picked titles. They are looked up in a single GraphQL request, where each title is a field with its own alias, in place of one request per title.

**Charts that read as one system.** Each chart shows a single series in a single colour. Bars carry their value at the tip, so they need no value axis. The line chart snaps to the nearest year, and the bar charts respond to the whole row and not only the painted bar.

**Less JavaScript up front.** Chart.js is only needed on the statistics page, so that page and the quiz are loaded when first opened. The JavaScript needed to show the first page went from 614 kB to 429 kB (193 kB to 132 kB compressed).

**One place for colours.** All colours, the font stack and the animations are design tokens in [`index.css`](frontend/src/index.css) and are used through Tailwind classes.

## Built with

| Part | Technology |
|---|---|
| Interface | React 19, Tailwind CSS 4, Vite 8 |
| Data | Apollo Client 4 against a GraphQL API |
| Charts | Chart.js 4 with react-chartjs-2 |
| Sign-in | Express 5, Passport, Google OAuth 2.0 |
| Hosting | Docker image on Railway |

## Run it yourself

You need Node.js 20.19 or later, a [Google OAuth client](https://console.cloud.google.com/apis/credentials) and a TMDB API read access token.

```bash
cd frontend
cp .env.example .env     # then fill in the values
npm install
npm run dev              # the app on http://localhost:5173, the sign-in server on :3001
```

In the Google OAuth client, add `http://localhost:3001/auth/google/callback` as an authorised redirect URI.

| Variable | Used by | What it is |
|---|---|---|
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | server | The Google OAuth client |
| `GOOGLE_CALLBACK_URL` | server | Where Google sends the browser after sign-in |
| `OAUTH_USER_PASSWORD` | server | Password the server uses for Google users in the GraphQL API |
| `CLIENT_URL` | server | Where the app is served, for the redirect after sign-in |
| `PORT` | server | Port to listen on (3001 by default) |
| `VITE_GRAPHQL_URL` | browser | Address of the GraphQL API |
| `VITE_AUTH_SERVER_URL` | browser | Address of the sign-in server |
| `VITE_TMDB_TOKEN` | browser | TMDB API read access token |

Variables that start with `VITE_` are built into the page, so every visitor can read them. That is why the TMDB token must be a read access token, and why everything secret belongs to the server.

| Command | What it does |
|---|---|
| `npm run dev` | Starts Vite and the sign-in server together |
| `npm run build` | Builds the app into `dist/` |
| `npm start` | Serves `dist/` and handles sign-in (what runs in production) |
| `npm run lint` | Checks the code with ESLint |

## Where things are

```
frontend/
├── server/index.js        Express: serves the built app, Google sign-in
├── src/
│   ├── App.jsx            Sign-in gate, page switching, footer
│   ├── auth.js            The session in localStorage, the sign-in redirect
│   ├── apollo.js          Apollo Client: token on every request, cache rules
│   ├── index.css          Design tokens
│   ├── graphql/           The queries, shared by all pages
│   ├── lib/tmdb.js        TMDB client with a request queue
│   ├── hooks/             Cached lookups, in-view detection, dialog behaviour, favourites
│   ├── context/           My List and the user's own movies
│   └── components/        Pages and their parts
├── Dockerfile             Builds the app and starts the server
└── .env.example           Every variable the app needs
```

## What I would do next

- Compute the statistics in the API. Today the browser downloads the 3,000 highest-rated of the 16,000 movies and counts them itself.
- Let the API accept a verified Google identity directly. Today the server holds one password for all Google users.
- Send the TMDB requests through the server, so that the token is no longer part of the page.
- Add automated tests for the sign-in flow and the filters.

## Credits

- Posters, backdrops, trailers and actor photos come from [TMDB](https://www.themoviedb.org/). This product uses the TMDB API but is not endorsed or certified by TMDB.
- Icons are adapted from [Feather](https://feathericons.com/) (MIT licence).
- The project started as a course assignment in web development for data science. The repository is named after the Netflix data set the catalogue was built from; the app is not affiliated with Netflix.
