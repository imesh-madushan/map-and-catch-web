import { useCallback, useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { getSessions, signOutOtherSessions, signOutSession } from '../api/account.ts'
import type { DeviceSession, SessionList } from '../api/account.ts'
import { formatAgo } from '../format.ts'
import { TextField } from './TextField.tsx'

// What the password box is for: one older device, or every other device.
type Target = { kind: 'one'; id: string } | { kind: 'others' }

const SHOWN_AT_FIRST = 3
const LOOPBACK = new Set(['127.0.0.1', '::1', '0:0:0:0:0:0:0:1'])

// A connection from the same machine or network has no useful address to show.
function whereOf(session: DeviceSession) {
  return LOOPBACK.has(session.ip) ? 'Local network' : `${session.location} · ${session.ip}`
}

function isPhone(device: string) {
  return device.includes('Android') || device.includes('iOS')
}

function DeviceIcon({ device }: { device: string }) {
  return (
    <svg className="device-icon" viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      {isPhone(device) ? (
        <>
          <rect x="7" y="2.5" width="10" height="19" rx="2.5" />
          <path d="M11 18.5h2" />
        </>
      ) : (
        <>
          <rect x="3" y="4.5" width="18" height="12" rx="2" />
          <path d="M8 20h8M12 16.5V20" />
        </>
      )}
    </svg>
  )
}

function PasswordBox({
  text,
  busy,
  error,
  onConfirm,
  onCancel,
}: {
  text: string
  busy: boolean
  error: string | null
  onConfirm: (password: string) => void
  onCancel: () => void
}) {
  const [password, setPassword] = useState('')

  const submit = (event: FormEvent) => {
    event.preventDefault()

    if (!busy && password !== '') {
      onConfirm(password)
    }
  }

  return (
    <form className="password-box" onSubmit={submit} noValidate>
      <p>{text}</p>
      <TextField id="sessions-password" label="Your password" type="password" value={password} autoComplete="current-password" autoFocus onChange={setPassword} />
      {error && (
        <p className="banner" role="alert">
          {error}
        </p>
      )}
      <div className="notice-actions">
        <button className="button-play" type="submit" disabled={busy || password === ''}>
          {busy ? 'Signing out…' : 'Confirm'}
        </button>
        <button className="button-small" type="button" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </form>
  )
}

// The sessions this account is signed in on, with a way to sign each one out.
export function SessionsCard() {
  const [list, setList] = useState<SessionList | null>(null)
  const [target, setTarget] = useState<Target | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [showAll, setShowAll] = useState(false)
  const [now, setNow] = useState(() => Date.now())

  const load = useCallback(() => {
    getSessions()
      .then(setList)
      .catch((reason: unknown) => setError(reason instanceof Error ? reason.message : 'Could not load your sessions.'))
  }, [])

  useEffect(() => {
    load()
    const timer = setInterval(() => setNow(Date.now()), 30000)
    return () => clearInterval(timer)
  }, [load])

  if (!list) {
    return (
      <section className="panel-card panel-wide">
        <p className="eyebrow">Active sessions</p>
        {error ? (
          <p className="banner" role="alert">
            {error}
          </p>
        ) : (
          <p className="muted">Loading your sessions…</p>
        )}
      </section>
    )
  }

  const current = list.sessions.find((session) => session.current)
  const unlocksAt = Date.parse(list.olderAllowedAt)
  const locked = now < unlocksAt
  const unlockTime = new Date(unlocksAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  const others = list.sessions.filter((session) => !session.current)
  const visible = showAll ? list.sessions : list.sessions.slice(0, SHOWN_AT_FIRST)

  // Sessions that started after this one can be signed out at once. Older ones need the password.
  const isNewer = (session: DeviceSession) => !!current && Date.parse(session.startedAt) > Date.parse(current.startedAt)

  const run = async (action: () => Promise<unknown>) => {
    setBusy(true)
    setError(null)

    try {
      await action()
      setTarget(null)
      load()
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Something went wrong. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  const cancel = () => {
    setTarget(null)
    setError(null)
  }

  const confirm = (password: string) => {
    if (!target) return
    void run(() => (target.kind === 'one' ? signOutSession(target.id, password) : signOutOtherSessions(password)))
  }

  return (
    <section className="panel-card panel-wide">
      <p className="eyebrow">Active sessions</p>
      <p className="muted device-intro">
        Each time you sign in starts a session. The one marked Current session is the one you are using now. If you see one
        you do not recognise, sign it out.
      </p>

      <ul className="devices">
        {visible.map((session) => {
          const newer = isNewer(session)
          const asking = target?.kind === 'one' && target.id === session.id

          return (
            <li key={session.id} className={session.current ? 'device device-current' : 'device'}>
              <div className="device-row">
                <DeviceIcon device={session.device} />
                <div className="device-info">
                  <strong>
                    {session.device}
                    {session.current && <span className="badge">Current session</span>}
                  </strong>
                  <span className="muted">{whereOf(session)}</span>
                  <span className="muted">
                    Signed in {formatAgo(session.startedAt)}
                    {session.current ? '' : ` · last active ${formatAgo(session.lastSeenAt)}`}
                  </span>
                </div>

                {!session.current && (
                  <button
                    className={newer || !locked ? 'button-small button-danger' : 'button-small'}
                    type="button"
                    disabled={busy || (!newer && locked)}
                    title={!newer && locked ? `Unlocks at ${unlockTime}` : undefined}
                    onClick={() => {
                      if (newer) {
                        void run(() => signOutSession(session.id))
                      } else {
                        setTarget({ kind: 'one', id: session.id })
                        setError(null)
                      }
                    }}
                  >
                    Sign out
                  </button>
                )}
              </div>

              {asking && (
                <PasswordBox text={`Enter your password to sign out ${session.device}.`} busy={busy} error={error} onConfirm={confirm} onCancel={cancel} />
              )}
            </li>
          )
        })}
      </ul>

      {list.sessions.length > SHOWN_AT_FIRST && (
        <button className="text-link" type="button" onClick={() => setShowAll(!showAll)}>
          {showAll ? 'Show fewer' : `Show ${list.sessions.length - SHOWN_AT_FIRST} more`}
        </button>
      )}

      {locked && others.length > 0 && (
        <p className="device-note">
          Older sessions unlock at <strong>{unlockTime}</strong>. Until then you can only sign out sessions that started after this one. This
          protects your account if someone else just got in.
        </p>
      )}

      {others.length > 0 &&
        (target?.kind === 'others' ? (
          <PasswordBox text="Enter your password to sign out every other session." busy={busy} error={error} onConfirm={confirm} onCancel={cancel} />
        ) : (
          <button
            className="button-small button-danger"
            type="button"
            disabled={busy || locked}
            title={locked ? `Unlocks at ${unlockTime}` : undefined}
            onClick={() => {
              setTarget({ kind: 'others' })
              setError(null)
            }}
          >
            Sign out all other sessions
          </button>
        ))}

      {error && !target && (
        <p className="banner" role="alert">
          {error}
        </p>
      )}
    </section>
  )
}
