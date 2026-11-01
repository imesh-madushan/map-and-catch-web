import { useEffect, useSyncExternalStore } from 'react'
import { navigate } from './router.ts'
import { loadSession, subscribeSession } from './session.ts'
import type { Session } from './session.ts'

// The signed in player, or null while the page sends them to sign in.
export function useSession(): Session | null {
  const session = useSyncExternalStore(subscribeSession, loadSession)

  useEffect(() => {
    if (!session) {
      navigate('/login')
    }
  }, [session])

  return session
}
