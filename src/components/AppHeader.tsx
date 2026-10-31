import { navigate } from '../router.ts'
import { clearSession } from '../session.ts'
import { DevBadge } from './DevBadge.tsx'
import { Link } from './Link.tsx'
import { Logo } from './Logo.tsx'

export function AppHeader({ displayName, username }: { displayName: string; username: string }) {
  const signOut = () => {
    clearSession()
    navigate('/login')
  }

  return (
    <header className="app-header">
      <Link to="/dashboard" className="app-logo" label="Map & Catch home">
        <Logo />
      </Link>
      <DevBadge />
      <div className="app-user">
        <span className="app-who">
          <span className="app-name">{displayName}</span>
          <span className="app-handle">@{username}</span>
        </span>
        <button className="button-small" type="button" onClick={signOut}>
          Sign out
        </button>
      </div>
    </header>
  )
}
