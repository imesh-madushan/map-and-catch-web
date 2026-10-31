import { navigate } from '../router.ts'
import { clearSession, loadSession } from '../session.ts'
import { ApiError, request } from './http.ts'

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

// Every game call needs the signed in player. An expired or missing session sends them back to sign in.
async function call<T>(method: 'GET' | 'POST', path: string, body?: unknown): Promise<T> {
  const session = loadSession()

  if (!session) {
    navigate('/login')
    throw new ApiError(401, 'Sign in to continue.')
  }

  try {
    return await request<T>(method, path, { body, token: session.token })
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      clearSession()
      navigate('/login')
    }

    throw error
  }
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

export function readyRound(roundId: number) {
  return call<GameState>('POST', `/game/rounds/${roundId}/ready`)
}

export function answerWorld(roundId: number, choice: string) {
  return call<AnswerResult>('POST', '/game/answer', { roundId, choice, requestId: crypto.randomUUID() })
}

export function skipBonus(levelNo: number) {
  return call<GameState>('POST', `/game/bonus/${levelNo}/skip`)
}
