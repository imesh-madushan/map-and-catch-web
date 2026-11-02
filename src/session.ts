const KEY = 'mapandcatch.session'

// Only who the player is. The login itself lives in an httpOnly cookie that this code cannot read.
export type Session = {
  playerId: number
  username: string
  displayName: string
}

const listeners = new Set<() => void>()
let cachedRaw: string | null = null
let cachedSession: Session | null = null

function notify() {
  listeners.forEach((listener) => listener())
}

// Lets a component re-render when the session changes, for example after the display name is saved.
export function subscribeSession(listener: () => void) {
  listeners.add(listener)
  window.addEventListener('storage', listener)

  return () => {
    listeners.delete(listener)
    window.removeEventListener('storage', listener)
  }
}

export function saveSession(session: Session) {
  try {
    localStorage.setItem(KEY, JSON.stringify(session))
  } catch {
    // Private windows can block storage. The player just has to sign in again later.
  }

  notify()
}

// The same object comes back until the stored value changes, so React can compare it safely.
export function loadSession(): Session | null {
  let raw: string | null

  try {
    raw = localStorage.getItem(KEY)
  } catch {
    return cachedSession
  }

  if (raw !== cachedRaw) {
    cachedRaw = raw

    try {
      const stored = raw ? (JSON.parse(raw) as Session & { token?: string }) : null

      // An older version kept the token here. It is removed so that no script can read it.
      if (stored && 'token' in stored) {
        delete stored.token
        localStorage.setItem(KEY, JSON.stringify(stored))
        cachedRaw = JSON.stringify(stored)
      }

      cachedSession = stored
    } catch {
      cachedSession = null
    }
  }

  return cachedSession
}

export function clearSession() {
  try {
    localStorage.removeItem(KEY)
  } catch {
    // Nothing to clear when storage is blocked.
  }

  notify()
}
