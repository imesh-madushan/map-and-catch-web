import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { ApiError } from '../api/http.ts'
import { register } from '../api/auth.ts'
import { AuthShell } from '../components/AuthShell.tsx'
import { TextField } from '../components/TextField.tsx'
import { navigate } from '../router.ts'
import { saveSession } from '../session.ts'
import { displayName as checkDisplayName, newPassword, newUsername } from '../validation.ts'

type Errors = { displayName?: string; username?: string; password?: string }

export function RegisterPage() {
  const [displayName, setDisplayName] = useState('')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState<Errors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    document.title = 'Create account · Map & Catch'
  }, [])

  const submit = async (event: FormEvent) => {
    event.preventDefault()

    if (submitting) {
      return
    }

    const found: Errors = {
      displayName: checkDisplayName(displayName),
      username: newUsername(username),
      password: newPassword(password),
    }
    setErrors(found)
    setFormError(null)

    const firstInvalid = found.displayName
      ? 'register-name'
      : found.username
        ? 'register-username'
        : found.password
          ? 'register-password'
          : null
    if (firstInvalid) {
      document.getElementById(firstInvalid)?.focus()
      return
    }

    setSubmitting(true)

    try {
      saveSession(await register(displayName.trim(), username.trim(), password))
      navigate('/dashboard')
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        setErrors({ username: 'This username is already taken.' })
        document.getElementById('register-username')?.focus()
      } else {
        setFormError(error instanceof Error ? error.message : 'Something went wrong. Please try again.')
      }

      setSubmitting(false)
    }
  }

  return (
    <AuthShell
      mode="register"
      switchPrompt="Already playing?"
      switchLabel="Sign in"
      switchTo="/login"
      eyebrow="Join Map & Catch"
      title="Join the game"
      subtitle={
        Object.values(errors).some(Boolean)
          ? 'Fix the highlighted details to continue.'
          : 'Pick a name, play rounds and climb the leaderboard.'
      }
      note="Your progress, hearts and scores are saved to this account."
    >
      <form className="form" onSubmit={submit} noValidate>
        {formError && (
          <p className="banner" role="alert">
            {formError}
          </p>
        )}

        <TextField
          id="register-name"
          label="Player name"
          value={displayName}
          placeholder="e.g. Sam"
          hint="Other players see this on the leaderboard. You can change it later."
          autoComplete="nickname"
          autoFocus
          error={errors.displayName}
          onChange={(value) => {
            setDisplayName(value)
            if (errors.displayName) setErrors({ ...errors, displayName: checkDisplayName(value) })
          }}
        />

        <TextField
          id="register-username"
          label="Username"
          value={username}
          placeholder="e.g. sam_plays"
          hint="You use this to sign in. It cannot be changed later."
          autoComplete="username"
          error={errors.username}
          onChange={(value) => {
            setUsername(value)
            if (errors.username) setErrors({ ...errors, username: newUsername(value) })
          }}
        />

        <TextField
          id="register-password"
          label="Password"
          type="password"
          value={password}
          placeholder="At least 8 characters"
          autoComplete="new-password"
          error={errors.password}
          onChange={(value) => {
            setPassword(value)
            if (errors.password) setErrors({ ...errors, password: newPassword(value) })
          }}
        />

        <button className="button" type="submit" disabled={submitting}>
          {submitting ? 'Setting up your game…' : 'Join & play'}
        </button>
      </form>
    </AuthShell>
  )
}
