import { isLocal } from '../config.ts'

// A strip under the top bar, only when the web app runs with ENVIRONMENT=local.
export function DevBar() {
  if (!isLocal) {
    return null
  }

  return (
    <div className="dev-bar" role="note">
      <strong>Dev mode</strong> · correct answers are shown and your progress is saved in the local database
    </div>
  )
}
