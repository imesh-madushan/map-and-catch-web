import { navigate } from '../router.ts'
import { clearSession, loadSession } from '../session.ts'
import { ApiError, request } from './http.ts'

// Every call after signing in needs the player's token. An expired or missing session sends them back to sign in.
export async function call<T>(method: 'GET' | 'POST' | 'PUT' | 'DELETE', path: string, body?: unknown): Promise<T> {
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
