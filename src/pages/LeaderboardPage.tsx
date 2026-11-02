import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { getLeaderboard, getLeaderboardLevels } from '../api/account.ts'
import { getLevels } from '../api/game.ts'
import type { LevelView } from '../api/game.ts'
import type { LeaderboardEntry } from '../api/account.ts'
import { AppLayout } from '../components/AppLayout.tsx'
import { isLocal } from '../config.ts'
import { formatTime } from '../format.ts'
import { useSession } from '../useSession.ts'

// One ranking. It is keyed by level in the page, so switching the tab loads a fresh one.
function Board({ level, me }: { level: number | null; me: number }) {
  const [entries, setEntries] = useState<LeaderboardEntry[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false

    getLeaderboard(level)
      .then((result) => {
        if (!cancelled) setEntries(result)
      })
      .catch((reason: unknown) => {
        if (!cancelled) setError(reason instanceof Error ? reason.message : 'Could not load the leaderboard.')
      })

    return () => {
      cancelled = true
    }
  }, [level])

  if (error) {
    return (
      <p className="banner" role="alert">
        {error}
      </p>
    )
  }

  if (!entries) {
    return <p className="muted">Loading the ranking…</p>
  }

  if (entries.length === 0) {
    return (
      <div className="empty">
        <p className="empty-title">No scores here yet</p>
        <p className="muted">Finish a level to join the board.</p>
        {isLocal && <p className="muted">Local play never counts on the leaderboard.</p>}
      </div>
    )
  }

  return (
    <div className="board-wrap">
      <table className="board">
        <thead>
          <tr>
            <th>Rank</th>
            <th>Player</th>
            {level === null && <th className="num">Level reached</th>}
            <th className="num">Points</th>
            <th className="num">Time</th>
            <th className="num">Mistakes</th>
          </tr>
        </thead>
        <tbody>
          {entries.map((entry) => (
            <tr key={entry.playerId} className={entry.playerId === me ? 'board-me' : undefined}>
              <td>
                <span className={entry.rank <= 3 ? `rank rank-${entry.rank}` : 'rank'}>{entry.rank}</span>
              </td>
              <td>
                {entry.displayName}
                {entry.playerId === me && ' '}
                {entry.playerId === me && <span className="you">You</span>}
              </td>
              {level === null && <td className="num">{entry.levelNo}</td>}
              <td className="num">{entry.points.toLocaleString()}</td>
              <td className="num">{formatTime(entry.totalTimeSec)}</td>
              <td className="num">{entry.mistakes}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

const HIGHEST_LEVEL = 1000
// How many level buttons show. The player's own level and a typed level are added on top.
const MOST_BUTTONS = 6

// The level in the address, such as /leaderboard?level=7, or null for the overall ranking.
function levelFromAddress() {
  const value = Number(new URLSearchParams(window.location.search).get('level'))
  return Number.isInteger(value) && value >= 1 && value <= HIGHEST_LEVEL ? value : null
}

export function LeaderboardPage() {
  const session = useSession()
  const [level, setLevel] = useState<number | null>(levelFromAddress)
  // The player's own levels and every level that has scores, so the buttons start from where they are.
  const [levels, setLevels] = useState<number[]>([])
  const [myLevel, setMyLevel] = useState<number | null>(null)
  const [mine, setMine] = useState<LevelView[]>([])
  const [jump, setJump] = useState('')
  const [jumpError, setJumpError] = useState<string | undefined>()

  useEffect(() => {
    document.title = 'Leaderboard · Map & Catch'

    if (!session) {
      return
    }

    let cancelled = false

    Promise.all([getLeaderboardLevels().catch(() => [] as number[]), getLevels().catch(() => [])]).then(([scored, mine]) => {
      if (cancelled) return
      setMine(mine)
      const own = mine.filter((item) => item.state !== 'LOCKED').map((item) => item.levelNo)
      // The level being played, or else the highest one that is open.
      setMyLevel(mine.find((item) => item.state === 'IN_PROGRESS')?.levelNo ?? (own.length > 0 ? Math.max(...own) : null))
      setLevels([...new Set([...scored, ...own])].sort((first, second) => second - first))
    })

    return () => {
      cancelled = true
    }
  }, [session])

  if (!session) {
    return null
  }

  // Keeps the chosen level in the address, so a refresh or a shared link shows the same ranking.
  const choose = (value: number | null) => {
    setLevel(value)
    setJumpError(undefined)
    window.history.replaceState({}, '', value === null ? '/leaderboard' : `/leaderboard?level=${value}`)
  }

  const go = (event: FormEvent) => {
    event.preventDefault()
    const value = Number(jump)

    if (jump.trim() === '' || !Number.isInteger(value) || value < 1 || value > HIGHEST_LEVEL) {
      setJumpError(`Hmm, that level isn't on the map. Try a number from 1 to ${HIGHEST_LEVEL}.`)
      return
    }

    setJump('')
    choose(value)
  }

  // The player's own result for the open level, shown even when they are not on the board.
  const yours = level === null ? null : mine.find((item) => item.levelNo === level && (item.state === 'COMPLETED' || item.state === 'IN_PROGRESS')) ?? null

  // A level typed in by the player gets its own button too, so it is clear which ranking is open.
  const shown = levels.slice(0, MOST_BUTTONS)
  const extra = [level, myLevel].filter((value): value is number => value !== null && !shown.includes(value))
  const buttons = [...new Set([...extra, ...shown])].sort((first, second) => second - first)

  return (
    <AppLayout session={session}>
      <p className="eyebrow">Community / Rankings</p>
      <h1 className="page-title">Leaderboard</h1>
      <p className="page-subtitle">See how you stack up. Pick everyone, or a single level.</p>

      <div className="tabs" role="tablist" aria-label="Ranking">
        <button className={level === null ? 'tab tab-active' : 'tab'} type="button" role="tab" aria-selected={level === null} onClick={() => choose(null)}>
          All levels
        </button>
        {buttons.map((number) => (
          <button
            key={number}
            className={level === number ? 'tab tab-active' : 'tab'}
            type="button"
            role="tab"
            aria-selected={level === number}
            onClick={() => choose(number)}
          >
            Level {number}
            {number === myLevel && <span className="tab-you">You</span>}
          </button>
        ))}
      </div>

      <form className="board-go" onSubmit={go} noValidate>
        <label className="board-go-label" htmlFor="board-jump">
          Looking for another level?
        </label>
        <input
          id="board-jump"
          className={jumpError ? 'input input-error' : 'input'}
          inputMode="numeric"
          placeholder="Level #"
          value={jump}
          onChange={(event) => {
            setJump(event.target.value.replace(/\D/g, '').slice(0, 4))
            setJumpError(undefined)
          }}
        />
        <button className="button-small" type="submit">
          Go
        </button>
      </form>
      {jumpError && (
        <p className="board-go-error" role="alert">
          {jumpError}
        </p>
      )}

      <h2 className="section-title">{level === null ? 'All levels' : `Level ${level}`}</h2>
      {yours && (
        <p className="my-score">
          <strong>Your {yours.levelNo === level ? `Level ${level}` : 'play'}:</strong> {yours.points.toLocaleString()} pts · {formatTime(yours.totalTimeSec)} ·{' '}
          {yours.mistakes} {yours.mistakes === 1 ? 'mistake' : 'mistakes'}
          {isLocal && <span className="muted"> · local play is practice, so it is not ranked</span>}
        </p>
      )}
      <Board key={level ?? 'overall'} level={level} me={session.playerId} />

      <p className="board-note">The most points win. A tie goes to the faster player, then the one with fewer mistakes.</p>
    </AppLayout>
  )
}
