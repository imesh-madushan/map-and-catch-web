import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { ApiError } from '../api/http.ts'
import { login } from '../api/auth.ts'
import { AuthShell } from '../components/AuthShell.tsx'
import { TextField } from '../components/TextField.tsx'
import { navigate } from '../router.ts'
import { saveSession } from '../session.ts'
import { loginPassword, loginUsername } from '../validation.ts'

type Errors = { username?: string; password?: string }

export function LoginPage() {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState<Errors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [signedOut] = useState(() => new URLSearchParams(window.location.search).get('signedOut') === '1')
  const [passwordChanged] = useState(() => new URLSearchParams(window.location.search).get('password') === 'changed')

  useEffect(() => {
    document.title = 'Sign in · Map & Catch'
  }, [])

  const submit = async (event: FormEvent) => {
    event.preventDefault()

    if (submitting) {
      return
    }

    const found: Errors = { username: loginUsername(username), password: loginPassword(password) }
    setErrors(found)
    setFormError(null)

    const firstInvalid = found.username ? 'login-username' : found.password ? 'login-password' : null
    if (firstInvalid) {
      document.getElementById(firstInvalid)?.focus()
      return
    }

    setSubmitting(true)

    try {
      saveSession(await login(username.trim(), password))
      navigate('/dashboard')
    } catch (error) {
      const wrongDetails = error instanceof ApiError && error.status === 401
      setFormError(
        wrongDetails
          ? 'Username or password was incorrect. Please try again.'
          : error instanceof Error
            ? error.message
            : 'Something went wrong. Please try again.',
      )
      setSubmitting(false)
    }
  }

  return (
    <AuthShell
      mode="login"
      switchPrompt="New here?"
      switchLabel="Join the game"
      switchTo="/register"
      eyebrow="Welcome back"
      title="Ready to play?"
      subtitle="Sign in to jump back into your game."
      note="Your level and progress are saved while you are away."
    >
      <form className="form" onSubmit={submit} noValidate>
        {passwordChanged && !formError && (
          <p className="notice-ok" role="status">
            Password updated. Sign in with your new password.
          </p>
        )}

        {signedOut && !passwordChanged && !formError && (
          <p className="notice-ok" role="status">
            You were signed out from another device. Sign in again to continue.
          </p>
        )}

        {formError && (
          <p className="banner" role="alert">
            {formError}
          </p>
        )}

        <TextField
          id="login-username"
          label="Username"
          value={username}
          placeholder="Enter your username"
          autoComplete="username"
          autoFocus
          error={errors.username}
          onChange={(value) => {
            setUsername(value)
            if (errors.username) setErrors({ ...errors, username: loginUsername(value) })
          }}
        />

        <TextField
          id="login-password"
          label="Password"
          type="password"
          value={password}
          placeholder="Enter your password"
          autoComplete="current-password"
          error={errors.password}
          onChange={(value) => {
            setPassword(value)
            if (errors.password) setErrors({ ...errors, password: loginPassword(value) })
          }}
        />

        <button className="button" type="submit" disabled={submitting}>
          {submitting ? 'Signing in…' : formError ? 'Try again' : 'Sign in & play'}
        </button>
      </form>
    </AuthShell>
  )
}
