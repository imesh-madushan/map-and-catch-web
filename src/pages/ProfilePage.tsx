import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { getLeaderboard, getLogins, getProfile, updateDisplayName } from '../api/account.ts'
import type { LeaderboardEntry, Profile, SignIn } from '../api/account.ts'
import { getLevels } from '../api/game.ts'
import type { LevelView } from '../api/game.ts'
import { AppLayout } from '../components/AppLayout.tsx'
import { Link } from '../components/Link.tsx'
import { TextField } from '../components/TextField.tsx'
import { formatAgo } from '../format.ts'
import { navigate } from '../router.ts'
import { saveSession } from '../session.ts'
import type { Session } from '../session.ts'
import { useSession } from '../useSession.ts'
import { displayName as checkDisplayName } from '../validation.ts'

function DetailsForm({ profile, session }: { profile: Profile; session: Session }) {
  const [name, setName] = useState(profile.displayName)
  const [error, setError] = useState<string | undefined>()
  const [message, setMessage] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const submit = async (event: FormEvent) => {
    event.preventDefault()

    if (saving) {
      return
    }

    const problem = checkDisplayName(name)
    setError(problem)
    setMessage(null)

    if (problem) {
      return
    }

    setSaving(true)

    try {
      const saved = await updateDisplayName(name.trim())
      saveSession({ ...session, displayName: saved.displayName })
      setName(saved.displayName)
      setMessage('Saved. Other players now see your new name.')
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Something went wrong. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className="form" onSubmit={submit} noValidate>
      <TextField
        id="profile-name"
        label="Player name"
        value={name}
        autoComplete="nickname"
        error={error}
        hint="Other players see this on the leaderboard."
        onChange={(value) => {
          setName(value)
          setMessage(null)
          if (error) setError(checkDisplayName(value))
        }}
      />
      <TextField
        id="profile-username"
        label="Username"
        value={profile.username}
        disabled
        hint="Your username cannot be changed after registration."
        onChange={() => undefined}
      />
      {message && (
        <p className="notice-ok" role="status">
          {message}
        </p>
      )}
      <button className="button" type="submit" disabled={saving}>
        {saving ? 'Saving…' : 'Save changes'}
      </button>
    </form>
  )
}

export function ProfilePage() {
  const session = useSession()
  const [profile, setProfile] = useState<Profile | null>(null)
  const [levels, setLevels] = useState<LevelView[]>([])
  const [board, setBoard] = useState<LeaderboardEntry[] | null>(null)
  const [logins, setLogins] = useState<SignIn[]>([])
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    document.title = 'Profile · Map & Catch'

    if (!session) {
      return
    }

    let cancelled = false

    Promise.all([getProfile(), getLevels(), getLeaderboard(null), getLogins().catch(() => [] as SignIn[])])
      .then(([account, list, ranking, signIns]) => {
        if (cancelled) return
        setProfile(account)
        setLevels(list)
        setBoard(ranking)
        setLogins(signIns)
      })
      .catch((reason: unknown) => {
        if (!cancelled) setError(reason instanceof Error ? reason.message : 'Could not load your profile.')
      })

    return () => {
      cancelled = true
    }
  }, [session])

  if (!session) {
    return null
  }

  const mine = board?.find((entry) => entry.playerId === session.playerId)
  const played = levels.filter((item) => item.state === 'COMPLETED' || item.state === 'IN_PROGRESS')

  return (
    <AppLayout session={session}>
      <p className="eyebrow">Account / Profile</p>
      <h1 className="page-title">Your profile</h1>
      <p className="page-subtitle">Your identity and saved progress in one place.</p>

      {error && (
        <p className="banner" role="alert">
          {error}
        </p>
      )}
      {!profile && !error && <p className="muted">Loading your profile…</p>}

      {profile && (
        <div className="profile-grid">
          <section className="panel-card">
            <p className="eyebrow">Personal details</p>
            <DetailsForm profile={profile} session={session} />
          </section>

          <section className="panel-card">
            <p className="eyebrow">Your adventure</p>
            <div className="stats">
              <div className="stat">
                <span className="stat-value">{(mine?.points ?? 0).toLocaleString()}</span>
                <span className="stat-label">Total points</span>
              </div>
              <div className="stat">
                <span className="stat-value">{mine ? `#${mine.rank}` : '—'}</span>
                <span className="stat-label">{mine ? 'Overall rank' : 'Not ranked yet'}</span>
              </div>
            </div>
            {played.length === 0 ? (
              <p className="muted">Play a level to see your progress here.</p>
            ) : (
              <ul className="progress-list">
                {played.map((item) => (
                  <li key={item.levelNo}>
                    <strong>{item.points}</strong> Level {item.levelNo} ·{' '}
                    {item.state === 'COMPLETED' ? 'completed' : 'active'}
                  </li>
                ))}
              </ul>
            )}
            <Link to="/leaderboard" className="text-link">
              View leaderboard →
            </Link>
          </section>

          <section className="panel-card panel-wide">
            <p className="eyebrow">Recent sign-ins</p>
            {logins.length === 0 ? (
              <p className="muted">No sign-ins recorded yet.</p>
            ) : (
              <ul className="signins">
                {logins.map((signIn) => (
                  <li key={`${signIn.at}-${signIn.ip}`}>
                    <strong>{signIn.location}</strong>
                    <span className="muted">
                      {signIn.device} · {signIn.ip} · {formatAgo(signIn.at)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
            <p className="muted">If one of these is not you, change your password. That also signs out every other device.</p>
          </section>

          <section className="panel-card panel-wide">
            <p className="eyebrow">Account security</p>
            <h2 className="section-title">Keep your account secure</h2>
            <p className="muted">Change your password using your current password.</p>
            <button className="button-play" type="button" onClick={() => navigate('/profile/password')}>
              Change password
            </button>
          </section>
        </div>
      )}
    </AppLayout>
  )
}
