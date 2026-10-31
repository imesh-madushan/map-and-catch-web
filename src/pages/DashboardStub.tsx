import { useEffect } from 'react'
import { navigate } from '../router.ts'
import { clearSession, loadSession } from '../session.ts'

// Placeholder only, so a successful sign in has somewhere to land. The real dashboard comes later.
export function DashboardStub() {
  const session = loadSession()

  useEffect(() => {
    document.title = 'Map & Catch'

    if (!session) {
      navigate('/login')
    }
  }, [session])

  if (!session) {
    return null
  }

  const signOut = () => {
    clearSession()
    navigate('/login')
  }

  return (
    <div className="stub">
      <main className="card stub-card">
        <p className="eyebrow">You are signed in</p>
        <h1 className="title">Welcome, {session.displayName}.</h1>
        <p className="subtitle">The dashboard is the next screen to build.</p>
        <button className="button button-quiet" type="button" onClick={signOut}>
          Sign out
        </button>
      </main>
    </div>
  )
}
