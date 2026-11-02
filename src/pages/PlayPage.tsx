import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { ApiError } from '../api/http.ts'
import { answerWorld, getLevels, readyRound, resetLevel, skipBonus, startLevel } from '../api/game.ts'
import type { GameState, LevelView, Question } from '../api/game.ts'
import { DevBadge } from '../components/DevBadge.tsx'
import { Hearts } from '../components/Hearts.tsx'
import { LiveNotices } from '../components/LiveNotices.tsx'
import { Link } from '../components/Link.tsx'
import { isLocal } from '../config.ts'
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
      <DevBadge />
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

// A retry needs a new address, or the browser reuses the stuck request and sends nothing.
function withRetry(url: string, attempt: number) {
  return attempt === 0 ? url : `${url}${url.includes('?') ? '&' : '?'}retry=${attempt}`
}

// The question is prepared without a timer. Ready stays off until the picture has loaded.
function ReadyScreen({
  question,
  busy,
  onReady,
  onLoaded,
}: {
  question: Question
  busy: boolean
  onReady: () => void
  onLoaded: (src: string) => void
}) {
  // Capital questions have no picture, so there is nothing to wait for.
  const [loaded, setLoaded] = useState(!question.imageUrl)
  const [failed, setFailed] = useState(false)
  const [slow, setSlow] = useState(false)
  const [attempt, setAttempt] = useState(0)

  // Never leave the player waiting forever on a picture that is stuck.
  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), 10000)
    return () => clearTimeout(timer)
  }, [attempt])

  const stuck = !loaded && (failed || slow)
  const src = question.imageUrl ? withRetry(question.imageUrl, attempt) : null

  const image = useRef<HTMLImageElement>(null)

  const finish = (loadedSrc: string) => {
    setLoaded(true)
    onLoaded(loadedSrc)
  }

  // A picture the browser already has can be complete before any load event arrives.
  useEffect(() => {
    if (src && image.current?.complete && image.current.naturalWidth > 0) {
      setLoaded(true)
      onLoaded(src)
    }
  }, [src, onLoaded])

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
        {src && (
          <img
            key={attempt}
            ref={image}
            src={src}
            alt=""
            className="picture-image picture-hidden"
            onLoad={() => finish(src)}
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
  imageSrc,
  busy,
  feedback,
  onChoose,
}: {
  question: Question
  imageSrc: string | null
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
      {imageSrc && (
        <div className="picture">
          <img src={imageSrc} alt="Clue for this question" className="picture-image" />
        </div>
      )}
      <h2 className="question">{question.prompt}</h2>
      {isLocal && question.answer && <p className="dev-chip">DEV · answer: {question.answer}</p>}
      <div className="options">
        {question.options.map((option) => (
          <button
            key={option}
            className={isLocal && option === question.answer ? 'option option-dev-answer' : 'option'}
            type="button"
            disabled={busy}
            onClick={() => onChoose(option)}
          >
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
  // The address that actually loaded, so the question shows the same picture the Ready step fetched.
  const [clue, setClue] = useState<{ id: number; src: string } | null>(null)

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

      // The server moved on (for example the round was released), so show what it has now.
      if (reason instanceof ApiError && reason.status === 409) {
        try {
          setGame(await startLevel(level))
        } catch {
          // Keep the message above.
        }
      }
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
      if (!question) return

      const state = await readyRound(question.id)

      if (state.question?.status === 'ACTIVE') {
        setGame(state)
        return
      }

      // The prepared question expired while the player was away, so the server released it.
      setGame(await startLevel(level))
      setNotice('That question expired while you were away. Here is a new one.')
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
      setFeedback(null)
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
    body = (
      <ReadyScreen
        key={question.id}
        question={question}
        busy={busy}
        onReady={ready}
        onLoaded={(src) => setClue((current) => (current?.id === question.id && current.src === src ? current : { id: question.id, src }))}
      />
    )
  } else if (question?.status === 'ACTIVE') {
    body = (
      <QuestionScreen
        question={question}
        imageSrc={clue?.id === question.id ? clue.src : question.imageUrl}
        busy={busy}
        feedback={feedback}
        onChoose={choose}
      />
    )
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
      <LiveNotices token={session.token} />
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
