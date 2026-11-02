import { call } from './authed.ts'

export type LevelState = 'LOCKED' | 'UNLOCKED' | 'IN_PROGRESS' | 'COMPLETED' | 'RESET'

export type LevelView = {
  levelNo: number
  state: LevelState
  requiredCorrect: number
  secondsPerRound: number
  startingHearts: number
  basePoints: number
  timeBonusPoints: number
  heartsRemaining: number
  correctCount: number
  mistakes: number
  points: number
  totalTimeSec: number
}

export type Question = {
  id: number
  gameType: 'WORLD' | 'FISH_BONUS'
  questionType:
    | 'FLAG_TO_COUNTRY'
    | 'CAPITAL_TO_COUNTRY'
    | 'COUNTRY_TO_CAPITAL'
    | 'REGION_OF_COUNTRY'
    | 'CURRENCY_OF_COUNTRY'
    | 'FISH_COUNT'
  status: 'PREPARED' | 'ACTIVE' | 'COMPLETED' | 'TIMED_OUT' | 'ABANDONED'
  prompt: string | null
  imageUrl: string | null
  options: string[]
  shownAt: string | null
  deadlineAt: string | null
  // Only sent when the backend runs with ENVIRONMENT=local.
  answer?: string
}

export type GameState = {
  attemptId: number
  levelNo: number
  status: 'IN_PROGRESS' | 'COMPLETED' | 'RESET'
  heartsRemaining: number
  correctCount: number
  requiredCorrect: number
  mistakes: number
  points: number
  bonusPoints: number
  totalTimeSec: number
  bonusStatus: 'NONE' | 'PENDING' | 'ACTIVE' | 'DONE'
  completedAt: string | null
  practice: boolean
  question: Question | null
}

export type AnswerResult = {
  correct: boolean
  heartsLost: number
  pointsEarned: number
  state: GameState
}

export function getLevels() {
  return call<LevelView[]>('GET', '/levels')
}

export function startLevel(levelNo: number) {
  return call<GameState>('POST', `/levels/${levelNo}/start`)
}

export function resetLevel(levelNo: number) {
  return call<GameState>('POST', `/levels/${levelNo}/reset`)
}

// Plays a finished level again. The server clears the points of the finished attempt, so it must be confirmed.
export function replayLevel(levelNo: number) {
  return call<GameState>('POST', `/levels/${levelNo}/replay`, { confirmClear: true })
}

export function readyRound(roundId: number) {
  return call<GameState>('POST', `/game/rounds/${roundId}/ready`)
}

export function answerWorld(roundId: number, choice: string) {
  return call<AnswerResult>('POST', '/game/answer', { roundId, choice, requestId: crypto.randomUUID() })
}

export function playBonus(levelNo: number) {
  return call<GameState>('POST', `/game/bonus/${levelNo}/play`)
}

export function answerFish(roundId: number, fish: number, chest: number) {
  return call<AnswerResult>('POST', '/game/bonus/answer', { roundId, fish, chest, requestId: crypto.randomUUID() })
}

// Leaving a running bonus costs two hearts.
export function leaveBonus(levelNo: number) {
  return call<GameState>('POST', `/game/bonus/${levelNo}/leave`)
}

export function skipBonus(levelNo: number) {
  return call<GameState>('POST', `/game/bonus/${levelNo}/skip`)
}
