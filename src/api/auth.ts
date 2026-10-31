import type { Session } from '../session.ts'

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:8080'

export class ApiError extends Error {
  status: number

  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

async function post(path: string, body: unknown): Promise<Session> {
  let response: Response

  try {
    response = await fetch(API_URL + path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
  } catch {
    throw new ApiError(0, "Can't reach the server. Check your connection and try again.")
  }

  const data: { message?: string } | null = await response.json().catch(() => null)

  if (!response.ok) {
    throw new ApiError(response.status, data?.message ?? 'Something went wrong. Please try again.')
  }

  return data as Session
}

export function login(username: string, password: string) {
  return post('/auth/login', { username, password })
}

export function register(displayName: string, username: string, password: string) {
  return post('/auth/register', { displayName, username, password })
}
