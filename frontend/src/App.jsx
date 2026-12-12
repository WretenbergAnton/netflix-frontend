import { lazy, Suspense, useState } from 'react'
import NavBar from './components/NavBar.jsx'
import HeroBanner from './components/HeroBanner.jsx'
import MovieList from './components/MovieList.jsx'
import MyListPage from './components/MyListPage.jsx'
import SettingsPage from './components/SettingsPage.jsx'
import LoginScreen from './components/LoginScreen.jsx'
import { useFavoritesContext } from './context/FavoritesContext.jsx'
import { clearSession, finishSignIn, readSession } from './auth.js'
import { APP_NAME } from './brand.js'

// The statistics and the quiz are loaded when first opened, which keeps Chart.js out of the first download
const ChartsPage = lazy(() => import('./components/ChartsPage.jsx'))
const GamePage = lazy(() => import('./components/GamePage.jsx'))

// If the browser has just come back from Google sign-in, take the result out of the address
// before anything renders
const signInError = finishSignIn()

function PageLoading() {
  return <p className="px-4 pt-32 text-sm text-muted sm:px-12" role="status">Loading…</p>
}

// Main layout with nav bar and page routing once the user is logged in
function AppContent({ user, logout }) {
  const [page, setPage] = useState('home')
  const [homeGenre, setHomeGenre] = useState('')
  const { favorites } = useFavoritesContext()

  // Show a page from its top
  function go(target) {
    setPage(target)
    window.scrollTo(0, 0)
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <NavBar page={page} onNavigate={go} user={user} onLogout={logout} savedCount={favorites.length} />

      <div className="flex-1">
        {page === 'home' && (
          <>
            <HeroBanner />
            <main className="relative -mt-6 px-4 pb-12 sm:px-12">
              <MovieList initialGenre={homeGenre} onGenreUsed={() => setHomeGenre('')} />
            </main>
          </>
        )}

        {page === 'mylist' && <MyListPage />}
        {page === 'settings' && <SettingsPage user={user} onLogout={logout} />}

        <Suspense fallback={<PageLoading />}>
          {page === 'stats' && <ChartsPage onGenreClick={(genre) => { setHomeGenre(genre); go('home') }} />}
          {page === 'game' && <GamePage />}
        </Suspense>
      </div>

      <footer className="border-t border-white/5 px-4 py-8 text-xs leading-relaxed text-faint sm:px-12">
        <p>
          {APP_NAME} is a student project. Movie data comes from its own GraphQL API; posters, trailers and actor photos come from TMDB.
        </p>
        <p className="mt-1">This product uses the TMDB API but is not endorsed or certified by TMDB.</p>
      </footer>
    </div>
  )
}

// Root component: shows the sign-in screen until there is a session, then the app
function App() {
  const [session, setSession] = useState(readSession)

  // Clear all stored auth data and return to the login screen
  function logout() {
    clearSession()
    setSession(null)
  }

  if (!session) return <LoginScreen error={signInError} />

  return <AppContent user={session} logout={logout} />
}

export default App
