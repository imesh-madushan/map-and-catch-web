import type { Session } from '../session.ts'
import { isLocal } from '../config.ts'
import { request } from './http.ts'

// For a demo in the local environment, /login?demoIp=31.13.71.36 signs in as if from that address.
function demoAddress(): Record<string, string> {
  const ip = isLocal ? new URLSearchParams(window.location.search).get('demoIp') : null
  return ip && /^[0-9a-fA-F:.]{2,45}$/.test(ip) ? { 'X-Demo-IP': ip } : {}
}

export function login(username: string, password: string) {
  return request<Session>('POST', '/auth/login', { body: { username, password }, headers: demoAddress() })
}

export function register(displayName: string, username: string, password: string) {
  return request<Session>('POST', '/auth/register', { body: { displayName, username, password } })
}

// Ends the session on the server and makes the browser forget the cookie.
export function logout() {
  return request<null>('POST', '/auth/logout')
}
