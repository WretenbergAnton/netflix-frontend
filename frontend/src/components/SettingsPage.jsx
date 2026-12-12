import { Avatar } from './ProfileMenu.jsx'
import Icon from './Icon.jsx'

// Settings page showing the user's profile info and a sign-out button
export default function SettingsPage({ user, onLogout }) {
  return (
    <main className="mx-auto w-full max-w-md px-4 pb-16 pt-24 sm:pt-32">
      <h1 className="mb-8 text-3xl font-bold tracking-tight text-white">Settings</h1>

      <section className="mb-4 rounded-2xl bg-surface p-6 ring-1 ring-white/10">
        <h2 className="mb-4 text-xs font-semibold uppercase tracking-widest text-faint">Account</h2>
        <div className="flex items-center gap-4">
          <Avatar user={user} size="h-14 w-14 text-xl" />
          <div className="min-w-0">
            <p className="truncate font-semibold text-white">{user?.name}</p>
            <p className="text-sm text-faint">Signed in with Google</p>
          </div>
        </div>
      </section>

      <button
        type="button"
        onClick={onLogout}
        className="flex w-full items-center gap-3 rounded-2xl bg-surface px-6 py-4 text-left text-sm font-medium text-accent-strong ring-1 ring-white/10 transition hover:bg-raised"
      >
        <Icon name="signout" size={17} /> Sign out
      </button>
    </main>
  )
}
