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

export type SignIn = {
  ip: string
  location: string
  countryCode: string
  latitude: number | null
  longitude: number | null
  device: string
  at: string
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

// The latest sign ins of this account, newest first.
export function getLogins() {
  return call<SignIn[]>('GET', '/me/logins')
}

export type DeviceSession = {
  id: string
  current: boolean
  device: string
  location: string
  ip: string
  startedAt: string
  lastSeenAt: string
}

// olderAllowedAt: from then on this device may sign out older ones, with the password.
export type SessionList = { sessions: DeviceSession[]; olderAllowedAt: string }

export function getSessions() {
  return call<SessionList>('GET', '/me/sessions')
}

// A newer session can be signed out without a password. An older one needs it.
export function signOutSession(id: string, password?: string) {
  return call<null>('DELETE', `/me/sessions/${id}`, password === undefined ? undefined : { password })
}

export function signOutOtherSessions(password: string) {
  return call<null>('DELETE', '/me/sessions', { password })
}

// The level numbers that have a ranking, the highest first.
export function getLeaderboardLevels() {
  return call<number[]>('GET', '/leaderboard/levels')
}

// No level means the overall ranking. In it, levelNo is the highest level the player reached.
export function getLeaderboard(level: number | null) {
  return call<LeaderboardEntry[]>('GET', level === null ? '/leaderboard' : `/leaderboard?level=${level}`)
}
