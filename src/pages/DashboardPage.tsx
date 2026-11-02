import { useEffect, useState } from 'react'
import { getLevels, replayLevel } from '../api/game.ts'
import type { LevelView } from '../api/game.ts'
import { AppLayout } from '../components/AppLayout.tsx'
import { Hearts } from '../components/Hearts.tsx'
import { Link } from '../components/Link.tsx'
import { formatTime } from '../format.ts'
import { navigate } from '../router.ts'
import { useSession } from '../useSession.ts'

function actionLabel(level: LevelView) {
  return level.state === 'IN_PROGRESS' ? 'Continue' : 'Play'
}

function LevelCard({ level }: { level: LevelView }) {
  const [asking, setAsking] = useState(false)
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState<string | null>(null)

  const replay = async () => {
    setBusy(true)
    setProblem(null)

    try {
      await replayLevel(level.levelNo)
      navigate(`/play/${level.levelNo}`)
    } catch (reason) {
      setProblem(reason instanceof Error ? reason.message : 'Something went wrong. Please try again.')
      setBusy(false)
    }
  }

  const locked = level.state === 'LOCKED'
  const done = level.state === 'COMPLETED'
  // An older server does not send the progress fields, so show nothing rather than blanks.
  const started = (level.state === 'IN_PROGRESS' || done) && typeof level.heartsRemaining === 'number'

  return (
    <li className={locked ? 'level level-locked' : done ? 'level level-done' : 'level'}>
      <span className="level-number">{done ? '✓' : level.levelNo}</span>
      <div className="level-body">
        <h3 className="level-title">Level {level.levelNo}</h3>
        <p className="level-rule">
          Get {level.requiredCorrect} right · {level.secondsPerRound}s each
        </p>
        {started && (
          <>
            <Hearts left={level.heartsRemaining} total={level.startingHearts} />
            <dl className="level-stats">
              <div>
                <dt>Points</dt>
                <dd>{level.points}</dd>
              </div>
              <div>
                <dt>Correct</dt>
                <dd>
                  {level.correctCount}/{level.requiredCorrect}
                </dd>
              </div>
              <div>
                <dt>Mistakes</dt>
                <dd>{level.mistakes}</dd>
              </div>
              <div>
                <dt>Time</dt>
                <dd>{formatTime(level.totalTimeSec)}</dd>
              </div>
            </dl>
          </>
        )}
      </div>
      {locked && <span className="level-status">Locked</span>}
      {done && (
        <div className="level-side">
          <span className="level-status level-status-done">Completed</span>
          {!asking && (
            <button className="button-small" type="button" onClick={() => setAsking(true)}>
              Replay
            </button>
          )}
        </div>
      )}
      {!locked && !done && (
        <Link to={`/play/${level.levelNo}`} className="button-play">
          {actionLabel(level)}
        </Link>
      )}
      {asking && (
        <div className="leave-box level-replay">
          <p>
            <strong>Play Level {level.levelNo} again?</strong> Your points for this level are removed now. Only your new play counts.
          </p>
          {problem && (
            <p className="banner" role="alert">
              {problem}
            </p>
          )}
          <div className="notice-actions">
            <button className="button-small button-danger" type="button" disabled={busy} onClick={() => void replay()}>
              Clear my points and replay
            </button>
            <button className="button-small" type="button" disabled={busy} onClick={() => setAsking(false)}>
              Keep my score
            </button>
          </div>
        </div>
      )}
    </li>
  )
}

export function DashboardPage() {
  const session = useSession()
  const [levels, setLevels] = useState<LevelView[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    document.title = 'Levels · Map & Catch'

    if (!session) {
      return
    }

    let cancelled = false

    getLevels()
      .then((result) => {
        if (!cancelled) setLevels(result)
      })
      .catch((reason: unknown) => {
        if (!cancelled) setError(reason instanceof Error ? reason.message : 'Could not load your levels.')
      })

    return () => {
      cancelled = true
    }
  }, [session])

  if (!session) {
    return null
  }

  return (
    <AppLayout session={session}>
      <p className="eyebrow">Welcome back</p>
      <h1 className="page-title">Hi {session.displayName}, pick your level</h1>
      <p className="page-subtitle">Guess the place before the timer ends. Finish a level to unlock the next one.</p>

      {error && (
        <p className="banner" role="alert">
          {error}
        </p>
      )}
      {!levels && !error && <p className="muted">Loading levels…</p>}
      {levels && (
        <ul className="levels">
          {levels.map((level) => (
            <LevelCard key={level.levelNo} level={level} />
          ))}
        </ul>
      )}
    </AppLayout>
  )
}
