import { AUTH_SERVER } from '../auth.js'
import Logo from './Logo.jsx'

// Google's "G", inlined so the sign-in button does not depend on an image from another site
function GoogleMark() {
  return (
    <svg viewBox="0 0 48 48" className="h-5 w-5" aria-hidden="true">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  )
}

// What the app shows before the user has signed in
export default function LoginScreen({ error }) {
  return (
    <main className="relative flex min-h-dvh items-center justify-center overflow-hidden px-4">
      {/* Two soft lights behind the card */}
      <div className="pointer-events-none absolute -left-40 -top-40 h-[34rem] w-[34rem] rounded-full bg-accent/25 blur-[120px]" />
      <div className="pointer-events-none absolute -bottom-52 -right-40 h-[36rem] w-[36rem] rounded-full bg-indigo-500/20 blur-[130px]" />

      <div className="relative w-full max-w-md rounded-3xl bg-surface/70 px-8 py-12 text-center shadow-2xl ring-1 ring-white/10 backdrop-blur-xl animate-rise sm:px-12">
        <h1><Logo large /></h1>
        <p className="mx-auto mt-6 max-w-xs text-base leading-relaxed text-muted">
          Search, filter and chart a catalogue of more than 16,000 movies.
        </p>

        <a
          href={`${AUTH_SERVER}/auth/google`}
          className="mt-9 inline-flex w-full items-center justify-center gap-3 rounded-xl bg-white px-6 py-3.5 text-sm font-semibold text-gray-900 transition hover:bg-gray-100"
        >
          <GoogleMark /> Sign in with Google
        </a>

        {error && (
          <p className="mt-5 text-sm text-accent-strong" role="alert">
            Signing in did not work this time. Please try again.
          </p>
        )}

        <p className="mt-8 text-xs leading-relaxed text-faint">
          Only your name and profile picture are used. Posters and trailers come from TMDB.
        </p>
      </div>
    </main>
  )
}
