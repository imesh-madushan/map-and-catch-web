import { call } from './authed.ts'

export type Profile = {
  id: number
  username: string
  displayName: string
  createdAt: string
}

export type LeaderboardEntry = {
  rank: number
  playerId: number
  displayName: string
  points: number
  totalTimeSec: number
  mistakes: number
  levelNo: number
}

export function getProfile() {
  return call<Profile>('GET', '/me')
}

export function updateDisplayName(displayName: string) {
  return call<Profile>('PUT', '/me', { displayName })
}

// The server ends every older session on success, so the player signs in again afterwards.
export function changePassword(currentPassword: string, newPassword: string) {
  return call<null>('PUT', '/me/password', { currentPassword, newPassword })
}

// No level means the overall ranking.
export function getLeaderboard(level: number | null) {
  return call<LeaderboardEntry[]>('GET', level === null ? '/leaderboard' : `/leaderboard?level=${level}`)
}
