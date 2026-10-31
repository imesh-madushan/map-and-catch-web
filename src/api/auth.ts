import type { Session } from '../session.ts'
import { request } from './http.ts'

export function login(username: string, password: string) {
  return request<Session>('POST', '/auth/login', { body: { username, password } })
}

export function register(displayName: string, username: string, password: string) {
  return request<Session>('POST', '/auth/register', { body: { displayName, username, password } })
}
