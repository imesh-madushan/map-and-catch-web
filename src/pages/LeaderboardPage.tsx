import { useEffect, useState } from 'react'
import { getLeaderboard } from '../api/account.ts'
import type { LeaderboardEntry } from '../api/account.ts'
import { getLevels } from '../api/game.ts'
import type { LevelView } from '../api/game.ts'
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

export function LeaderboardPage() {
  const session = useSession()
  const [level, setLevel] = useState<number | null>(null)
  const [levels, setLevels] = useState<LevelView[]>([])

  useEffect(() => {
    document.title = 'Leaderboard · Map & Catch'

    if (!session) {
      return
    }

    let cancelled = false

    getLevels()
      .then((result) => {
        if (!cancelled) setLevels(result)
      })
      .catch(() => {
        // The overall ranking still works without the level tabs.
      })

    return () => {
      cancelled = true
    }
  }, [session])

  if (!session) {
    return null
  }

  const reachable = levels.filter((item) => item.state !== 'LOCKED')

  return (
    <AppLayout session={session}>
      <p className="eyebrow">Community / Rankings</p>
      <h1 className="page-title">Leaderboard</h1>
      <p className="page-subtitle">Scores include completed levels and the current active attempt.</p>

      <div className="tabs" role="tablist" aria-label="Ranking">
        <button
          className={level === null ? 'tab tab-active' : 'tab'}
          type="button"
          role="tab"
          aria-selected={level === null}
          onClick={() => setLevel(null)}
        >
          Overall
        </button>
        {reachable.map((item) => (
          <button
            key={item.levelNo}
            className={level === item.levelNo ? 'tab tab-active' : 'tab'}
            type="button"
            role="tab"
            aria-selected={level === item.levelNo}
            onClick={() => setLevel(item.levelNo)}
          >
            Level {item.levelNo}
          </button>
        ))}
      </div>

      <h2 className="section-title">{level === null ? 'Overall ranking' : `Level ${level} ranking`}</h2>
      <Board key={level ?? 'overall'} level={level} me={session.playerId} />

      <p className="board-note">More points first, then less time, then fewer mistakes. Ties share the same rank.</p>
    </AppLayout>
  )
}
