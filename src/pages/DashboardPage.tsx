import { useEffect, useState } from 'react'
import { getLevels } from '../api/game.ts'
import type { LevelView } from '../api/game.ts'
import { AppHeader } from '../components/AppHeader.tsx'
import { Hearts } from '../components/Hearts.tsx'
import { Link } from '../components/Link.tsx'
import { formatTime } from '../format.ts'
import { navigate } from '../router.ts'
import { loadSession } from '../session.ts'

function actionLabel(level: LevelView) {
  return level.state === 'IN_PROGRESS' ? 'Continue' : 'Play'
}

function LevelCard({ level }: { level: LevelView }) {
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
      {done && <span className="level-status level-status-done">Completed</span>}
      {!locked && !done && (
        <Link to={`/play/${level.levelNo}`} className="button-play">
          {actionLabel(level)}
        </Link>
      )}
    </li>
  )
}

export function DashboardPage() {
  const [session] = useState(loadSession)
  const [levels, setLevels] = useState<LevelView[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    document.title = 'Levels · Map & Catch'

    if (!session) {
      navigate('/login')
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
    <div className="app">
      <AppHeader displayName={session.displayName} username={session.username} />
      <main className="app-main">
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
      </main>
    </div>
  )
}
