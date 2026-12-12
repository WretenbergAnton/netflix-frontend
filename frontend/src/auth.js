// The signed-in session: a JWT for the GraphQL API plus the name and picture from Google.
// It is kept in localStorage so that a reload does not sign the user out.

const KEYS = { token: 'jwt', name: 'user_name', picture: 'user_picture' }

export const AUTH_SERVER = import.meta.env.VITE_AUTH_SERVER_URL ?? 'http://localhost:3001'

export function readSession() {
  const token = localStorage.getItem(KEYS.token)
  if (!token) return null
  return { token, name: localStorage.getItem(KEYS.name) ?? '', picture: localStorage.getItem(KEYS.picture) ?? '' }
}

export function saveSession({ token, name, picture }) {
  localStorage.setItem(KEYS.token, token)
  localStorage.setItem(KEYS.name, name)
  localStorage.setItem(KEYS.picture, picture)
}

export function clearSession() {
  Object.values(KEYS).forEach((key) => localStorage.removeItem(key))
}

// After Google sign-in the auth server sends the browser back here with the result in the
// address: the session after the # (which browsers never send to a server), or ?error=... if
// it failed. This reads the result, stores a session and cleans the address bar.
// Returns the error code, or null.
export function finishSignIn() {
  const fragment = new URLSearchParams(window.location.hash.slice(1))
  const query = new URLSearchParams(window.location.search)
  // Older links carried the session in the query string, so that form is still understood
  const params = fragment.has('token') ? fragment : query
  const token = params.get('token')
  const error = query.get('error')

  if (token) saveSession({ token, name: params.get('name') ?? '', picture: params.get('picture') ?? '' })
  if (token || error) window.history.replaceState({}, '', window.location.pathname)
  return error
}
