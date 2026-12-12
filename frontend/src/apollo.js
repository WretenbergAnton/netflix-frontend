import { ApolloClient, InMemoryCache, createHttpLink } from '@apollo/client'
import { setContext } from '@apollo/client/link/context'
import { onError } from '@apollo/client/link/error'
import { clearSession, readSession } from './auth.js'

const httpLink = createHttpLink({
  uri: import.meta.env.VITE_GRAPHQL_URL,
})

// Attach the JWT token to every request
const authLink = setContext((_, { headers }) => {
  const token = readSession()?.token
  return {
    headers: {
      ...headers,
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
  }
})

// If the API returns an auth error, clear the session and reload so the user sees the login page
const errorLink = onError(({ graphQLErrors, networkError }) => {
  const isAuthError =
    graphQLErrors?.some((e) => e.message.toLowerCase().includes('unauthorized') || e.extensions?.code === 'UNAUTHENTICATED') ||
    networkError?.statusCode === 401

  if (isAuthError) {
    clearSession()
    window.location.reload()
  }
})

const client = new ApolloClient({
  link: errorLink.concat(authLink).concat(httpLink),
  cache: new InMemoryCache({
    typePolicies: {
      // A page of movies has no id of its own. Two queries for the same page (the statistics and
      // the quiz ask for different fields) are merged instead of one replacing the other.
      MovieConnection: { merge: true },
    },
  }),
})

export default client
