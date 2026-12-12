import express from 'express'
import { fileURLToPath } from 'url'
import { dirname, join } from 'path'
import passport from 'passport'
import { Strategy as GoogleStrategy } from 'passport-google-oauth20'

// This server does two things: it serves the built React app, and it handles sign-in with
// Google. After a successful sign-in it fetches a JWT for the user from the GraphQL API and
// hands it to the app. Nothing is kept on the server afterwards, so there are no sessions.

const app = express()
const PORT = process.env.PORT || 3001
const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173'
const GRAPHQL_URL = process.env.VITE_GRAPHQL_URL || 'https://netflix-graphql-api-production.up.railway.app/graphql'

// Send a GraphQL request to the API and return the parsed JSON response
async function graphql(query, variables = {}) {
  const res = await fetch(GRAPHQL_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, variables }),
  })
  return res.json()
}

// Try to log in the user — if no account exists yet, register one and return the JWT
async function loginOrRegister(email, name) {
  const password = process.env.OAUTH_USER_PASSWORD
  const login = await graphql(
    `mutation Login($email: String!, $password: String!) { loginUser(email: $email, password: $password) { token } }`,
    { email, password }
  )
  if (login.data?.loginUser?.token) return login.data.loginUser.token

  const register = await graphql(
    `mutation Register($email: String!, $password: String!, $name: String) { registerUser(email: $email, password: $password, name: $name) { token } }`,
    { email, password, name }
  )
  return register.data?.registerUser?.token
}

passport.use(new GoogleStrategy(
  {
    clientID: process.env.GOOGLE_CLIENT_ID,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    callbackURL: process.env.GOOGLE_CALLBACK_URL,
  },
  async (accessToken, refreshToken, profile, done) => {
    try {
      const email = profile.emails?.[0]?.value
      const jwt = email ? await loginOrRegister(email, profile.displayName) : null
      // Without an email address or a token the sign-in counts as failed
      if (!jwt) return done(null, false)
      done(null, { jwt, name: profile.displayName ?? '', picture: profile.photos?.[0]?.value ?? '' })
    } catch (error) {
      done(error)
    }
  }
))

app.use(passport.initialize())

// Where the browser is sent when sign-in fails
const failureUrl = () => {
  const url = new URL(CLIENT_URL)
  url.searchParams.set('error', 'auth_failed')
  return url.href
}

// Where the browser is sent after a successful sign-in. The session travels after the #,
// a part of the address that browsers keep to themselves: it is never sent to a server and
// so never ends up in an access log.
const successUrl = ({ jwt, name, picture }) => {
  const url = new URL(CLIENT_URL)
  url.hash = new URLSearchParams({ token: jwt, name, picture }).toString()
  return url.href
}

app.get('/auth/google', passport.authenticate('google', { scope: ['profile', 'email'], session: false }))

app.get('/auth/google/callback',
  passport.authenticate('google', { session: false, failureRedirect: failureUrl() }),
  (req, res) => res.redirect(successUrl(req.user)),
  // Errors on the way (an expired code, the API being down) also end at the sign-in screen
  (error, req, res, next) => { // eslint-disable-line no-unused-vars
    console.error('Sign-in failed:', error.message)
    res.redirect(failureUrl())
  }
)

const distPath = join(dirname(fileURLToPath(import.meta.url)), '../dist')
// Built assets have a hash in their file name, so browsers may keep them for a long time
app.use('/assets', express.static(join(distPath, 'assets'), { immutable: true, maxAge: '1y' }))
app.use(express.static(distPath))
app.get('/{*splat}', (req, res) => res.sendFile(join(distPath, 'index.html')))

app.listen(PORT, '0.0.0.0', () => console.log(`Server running on port ${PORT}`))
