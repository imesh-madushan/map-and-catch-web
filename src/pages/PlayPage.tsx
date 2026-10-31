import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { answerWorld, getLevels, readyRound, resetLevel, skipBonus, startLevel } from '../api/game.ts'
import type { GameState, LevelView, Question } from '../api/game.ts'
import { Hearts } from '../components/Hearts.tsx'
import { Link } from '../components/Link.tsx'
import { formatTime } from '../format.ts'
import { navigate } from '../router.ts'
import { loadSession } from '../session.ts'
import { useSecondsLeft } from '../useSecondsLeft.ts'

type Feedback = { kind: 'correct'; points: number } | { kind: 'wrong' } | { kind: 'timeout' } | null

const message = (reason: unknown) => (reason instanceof Error ? reason.message : 'Something went wrong. Please try again.')

function Bar({ game, settings, left }: { game: GameState; settings: LevelView; left: number | null }) {
  const lowTime = left !== null && left <= 5

  return (
    <header className="play-bar">
      <Link to="/dashboard" className="button-small">
        ← Levels
      </Link>
      <span className="play-level">Level {game.levelNo}</span>
      <Hearts left={game.heartsRemaining} total={settings.startingHearts} />
      <span className="play-points">{game.points} pts</span>
      {left !== null && <span className={lowTime ? 'play-timer play-timer-low' : 'play-timer'}>{formatTime(left)}</span>}
    </header>
  )
}

function Progress({ game }: { game: GameState }) {
  const percent = Math.min(100, (game.correctCount / game.requiredCorrect) * 100)

  return (
    <div className="progress" aria-label={`${game.correctCount} of ${game.requiredCorrect} correct`}>
      <div className="progress-fill" style={{ width: `${percent}%` }} />
      <span className="progress-text">
        {game.correctCount} / {game.requiredCorrect} correct
      </span>
    </div>
  )
}

// The question is prepared without a timer. Ready stays off until the picture has loaded.
function ReadyScreen({ question, busy, onReady }: { question: Question; busy: boolean; onReady: () => void }) {
  const [loaded, setLoaded] = useState(false)
  const [failed, setFailed] = useState(false)
  const [slow, setSlow] = useState(false)
  const [attempt, setAttempt] = useState(0)

  // Never leave the player waiting forever on a picture that is stuck.
  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), 10000)
    return () => clearTimeout(timer)
  }, [attempt])

  const stuck = !loaded && (failed || slow)

  return (
    <div className="stage">
      <div className="picture picture-covered">
        <span className="picture-mark" aria-hidden="true">
          ?
        </span>
        <span className="picture-wait">
          {stuck ? 'The clue is taking too long to load.' : loaded ? 'Your clue is ready.' : 'Loading your clue…'}
        </span>
        {/* Loaded out of sight so the clue appears the moment the timer starts. */}
        {question.imageUrl && (
          <img
            key={attempt}
            ref={(image) => {
              // A picture the browser already has can finish before React listens for it.
              if (image?.complete && image.naturalWidth > 0) setLoaded(true)
            }}
            src={question.imageUrl}
            alt=""
            className="picture-image picture-hidden"
            onLoad={() => setLoaded(true)}
            onError={() => setFailed(true)}
          />
        )}
      </div>
      <p className="stage-hint">The clue is revealed and your timer starts when you press Ready.</p>
      {stuck ? (
        <button
          className="button"
          type="button"
          onClick={() => {
            setFailed(false)
            setSlow(false)
            setAttempt(attempt + 1)
          }}
        >
          Try again
        </button>
      ) : (
        <button className="button" type="button" disabled={!loaded || busy} onClick={onReady}>
          {loaded ? "Ready — show me the clue" : 'Getting ready…'}
        </button>
      )}
    </div>
  )
}

function QuestionScreen({
  question,
  busy,
  feedback,
  onChoose,
}: {
  question: Question
  busy: boolean
  feedback: Feedback
  onChoose: (choice: string) => void
}) {
  return (
    <div className="stage">
      {feedback?.kind === 'wrong' && (
        <p className="toast toast-bad" role="status">
          Not quite. You lost a heart, try again.
        </p>
      )}
      {question.imageUrl && (
        <div className="picture">
          <img src={question.imageUrl} alt="Clue for this question" className="picture-image" />
        </div>
      )}
      <h2 className="question">{question.prompt}</h2>
      <div className="options">
        {question.options.map((option) => (
          <button key={option} className="option" type="button" disabled={busy} onClick={() => onChoose(option)}>
            {option}
          </button>
        ))}
      </div>
    </div>
  )
}

function Result({
  tone,
  title,
  text,
  children,
}: {
  tone: 'good' | 'bad'
  title: string
  text: string
  children: ReactNode
}) {
  return (
    <div className={tone === 'good' ? 'result result-good' : 'result result-bad'}>
      <h2 className="result-title">{title}</h2>
      <p className="result-text">{text}</p>
      {children}
    </div>
  )
}

export function PlayPage({ level }: { level: number }) {
  const [session] = useState(loadSession)
  const [game, setGame] = useState<GameState | null>(null)
  const [settings, setSettings] = useState<LevelView | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<Feedback>(null)
  const [busy, setBusy] = useState(false)

  const question = game?.question ?? null
  const left = useSecondsLeft(question?.status === 'ACTIVE' ? question.deadlineAt : null)
  const roundId = question?.id

  useEffect(() => {
    document.title = `Level ${level} · Map & Catch`

    if (!session) {
      navigate('/login')
      return
    }

    let cancelled = false

    Promise.all([getLevels(), startLevel(level)])
      .then(([levels, state]) => {
        if (cancelled) return
        setSettings(levels.find((item) => item.levelNo === level) ?? null)
        setGame(state)
      })
      .catch((reason: unknown) => {
        if (!cancelled) setError(message(reason))
      })

    return () => {
      cancelled = true
    }
  }, [level, session])

  // When the deadline passes, ask the server what happened. It settles the lost heart once.
  useEffect(() => {
    if (left !== 0 || roundId === undefined) {
      return
    }

    startLevel(level)
      .then((state) => {
        setFeedback({ kind: 'timeout' })
        setGame(state)
      })
      .catch((reason: unknown) => setNotice(message(reason)))
  }, [left, roundId, level])

  const run = async (action: () => Promise<void>) => {
    setBusy(true)
    setNotice(null)

    try {
      await action()
    } catch (reason) {
      setNotice(message(reason))
    } finally {
      setBusy(false)
    }
  }

  const next = () =>
    run(async () => {
      setFeedback(null)
      setGame(await startLevel(level))
    })

  const ready = () =>
    run(async () => {
      if (question) setGame(await readyRound(question.id))
    })

  const choose = (choice: string) =>
    run(async () => {
      if (!question) return
      const result = await answerWorld(question.id, choice)
      setGame(result.state)
      setFeedback(result.correct ? { kind: 'correct', points: result.pointsEarned } : { kind: 'wrong' })
    })

  const skip = () =>
    run(async () => {
      setGame(await skipBonus(level))
    })

  const restart = () =>
    run(async () => {
      setFeedback(null)
      setGame(await resetLevel(level))
    })

  if (!session) {
    return null
  }

  if (error) {
    return (
      <div className="play">
        <Result tone="bad" title="We could not load this level" text={error}>
          <Link to="/dashboard" className="button-play">
            Back to levels
          </Link>
        </Result>
      </div>
    )
  }

  if (!game || !settings) {
    return (
      <div className="play">
        <p className="muted play-loading">Loading level {level}…</p>
      </div>
    )
  }

  let body: ReactNode

  if (game.status === 'COMPLETED') {
    body = (
      <Result
        tone="good"
        title="Level complete!"
        text={`You scored ${game.points} points in ${formatTime(game.totalTimeSec)} with ${game.mistakes} mistakes.`}
      >
        <Link to="/dashboard" className="button-play">
          Back to levels
        </Link>
      </Result>
    )
  } else if (game.heartsRemaining <= 0 || game.status === 'RESET') {
    body = (
      <Result tone="bad" title="Out of hearts" text="Don't worry, you can try this level again from the start.">
        <button className="button" type="button" disabled={busy} onClick={restart}>
          Restart level
        </button>
      </Result>
    )
  } else if (game.bonusStatus === 'PENDING' && !question) {
    body = (
      <Result
        tone="good"
        title="Fish bonus!"
        text="A bonus round is waiting. Skipping it costs nothing, and the Fish bonus game itself is coming soon."
      >
        <button className="button" type="button" disabled>
          Play the bonus (soon)
        </button>
        <button className="button-small" type="button" disabled={busy} onClick={skip}>
          Skip the bonus
        </button>
      </Result>
    )
  } else if (question?.gameType === 'FISH_BONUS') {
    body = (
      <Result
        tone="bad"
        title="Fish bonus in progress"
        text="This bonus can't be played here yet. Its timer keeps running while you are away."
      >
        <Link to="/dashboard" className="button-play">
          Back to levels
        </Link>
      </Result>
    )
  } else if (question?.status === 'PREPARED') {
    body = <ReadyScreen key={question.id} question={question} busy={busy} onReady={ready} />
  } else if (question?.status === 'ACTIVE') {
    body = <QuestionScreen question={question} busy={busy} feedback={feedback} onChoose={choose} />
  } else if (feedback?.kind === 'correct') {
    body = (
      <Result tone="good" title="Correct!" text={`+${feedback.points} points`}>
        <button className="button" type="button" disabled={busy} onClick={next}>
          Next question
        </button>
      </Result>
    )
  } else {
    body = (
      <Result
        tone={feedback?.kind === 'timeout' ? 'bad' : 'good'}
        title={feedback?.kind === 'timeout' ? "Time's up" : 'Ready for the next one?'}
        text={feedback?.kind === 'timeout' ? 'You lost a heart. A new question is waiting.' : 'A new question is waiting.'}
      >
        <button className="button" type="button" disabled={busy} onClick={next}>
          Next question
        </button>
      </Result>
    )
  }

  return (
    <div className="play">
      <Bar game={game} settings={settings} left={left} />
      <Progress game={game} />
      {notice && (
        <p className="banner" role="alert">
          {notice}
        </p>
      )}
      {body}
    </div>
  )
}
