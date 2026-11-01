import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { ApiError } from '../api/http.ts'
import { changePassword } from '../api/account.ts'
import { AppLayout } from '../components/AppLayout.tsx'
import { TextField } from '../components/TextField.tsx'
import { navigate } from '../router.ts'
import { clearSession } from '../session.ts'
import { useSession } from '../useSession.ts'
import { loginPassword, newPassword } from '../validation.ts'

type Errors = { current?: string; next?: string; confirm?: string }

export function PasswordPage() {
  const session = useSession()
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [confirm, setConfirm] = useState('')
  const [errors, setErrors] = useState<Errors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    document.title = 'Change password · Map & Catch'
  }, [])

  if (!session) {
    return null
  }

  const submit = async (event: FormEvent) => {
    event.preventDefault()

    if (saving) {
      return
    }

    const found: Errors = {
      current: loginPassword(current)?.replace('your password', 'your current password'),
      next: newPassword(next),
      confirm: confirm === next ? undefined : 'The two new passwords do not match.',
    }
    setErrors(found)
    setFormError(null)

    if (found.current || found.next || found.confirm) {
      return
    }

    setSaving(true)

    try {
      await changePassword(current, next)
      // The server ended every older session, including this one, so sign in again with the new password.
      clearSession()
      navigate('/login?password=changed')
    } catch (reason) {
      if (reason instanceof ApiError && reason.status === 400) {
        setErrors({ current: reason.message })
      } else {
        setFormError(reason instanceof Error ? reason.message : 'Something went wrong. Please try again.')
      }

      setSaving(false)
    }
  }

  return (
    <AppLayout session={session}>
      <p className="eyebrow">Account / Security</p>
      <h1 className="page-title">Change password</h1>
      <p className="page-subtitle">Confirm your current password before setting a new one.</p>

      <div className="profile-grid">
        <section className="panel-card">
          <p className="eyebrow">Password update</p>
          <form className="form" onSubmit={submit} noValidate>
            {formError && (
              <p className="banner" role="alert">
                {formError}
              </p>
            )}
            <TextField
              id="password-current"
              label="Current password"
              type="password"
              value={current}
              placeholder="Enter current password"
              autoComplete="current-password"
              autoFocus
              error={errors.current}
              onChange={setCurrent}
            />
            <TextField
              id="password-new"
              label="New password"
              type="password"
              value={next}
              placeholder="At least 8 characters"
              autoComplete="new-password"
              error={errors.next}
              onChange={(value) => {
                setNext(value)
                if (errors.next) setErrors({ ...errors, next: newPassword(value) })
              }}
            />
            <TextField
              id="password-confirm"
              label="Confirm new password"
              type="password"
              value={confirm}
              placeholder="Enter the new password again"
              autoComplete="new-password"
              error={errors.confirm}
              onChange={setConfirm}
            />
            <button className="button" type="submit" disabled={saving}>
              {saving ? 'Updating…' : 'Update password'}
            </button>
            <button className="button button-quiet" type="button" onClick={() => navigate('/profile')}>
              Cancel
            </button>
          </form>
        </section>

        <section className="panel-card">
          <p className="eyebrow">Password tips</p>
          <ul className="tips">
            <li>Use at least 8 characters.</li>
            <li>Choose one you do not reuse.</li>
            <li>Keep it private.</li>
          </ul>
          <p className="muted">Your game progress and scores stay exactly as they are. You sign in again after the change.</p>
        </section>
      </div>
    </AppLayout>
  )
}
