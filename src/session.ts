const KEY = 'mapandcatch.session'

export type Session = {
  token: string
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
      cachedSession = raw ? (JSON.parse(raw) as Session) : null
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
