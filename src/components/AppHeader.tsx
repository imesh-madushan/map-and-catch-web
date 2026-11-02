import { logout } from '../api/auth.ts'
import { navigate, usePath } from '../router.ts'
import { clearSession } from '../session.ts'
import { Link } from './Link.tsx'
import { Logo } from './Logo.tsx'

const LINKS = [
  ['/dashboard', 'Levels'],
  ['/leaderboard', 'Leaderboard'],
  ['/profile', 'Profile'],
]

function initials(name: string) {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((word) => word[0].toUpperCase())
      .join('') || '?'
  )
}

export function AppHeader({ displayName, username }: { displayName: string; username: string }) {
  const path = usePath()

  // The server ends the session and clears the cookie. The page signs out even if the server cannot be reached.
  const signOut = async () => {
    try {
      await logout()
    } catch {
      // The cookie then simply expires on its own.
    }

    clearSession()
    navigate('/login')
  }

  return (
    <header className="app-header">
      <Link to="/dashboard" className="app-logo" label="Map & Catch home">
        <Logo />
      </Link>
      <nav className="app-nav" aria-label="Main">
        {LINKS.map(([to, label]) => (
          <Link key={to} to={to} className={path.startsWith(to) ? 'app-nav-link app-nav-active' : 'app-nav-link'}>
            {label}
          </Link>
        ))}
      </nav>
      <div className="app-user">
        <Link to="/profile" className="app-profile" label="Open your profile">
          <span className="avatar" aria-hidden="true">
            {initials(displayName)}
          </span>
          <span className="app-who">
            <span className="app-name">{displayName}</span>
            <span className="app-handle">@{username}</span>
          </span>
        </Link>
        <button className="button-small" type="button" onClick={signOut}>
          Sign out
        </button>
      </div>
    </header>
  )
}
