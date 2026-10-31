import { isLocal } from '../config.ts'

// Shown only when the web app runs with ENVIRONMENT=local.
export function DevBadge() {
  return isLocal ? <span className="dev-badge">LOCAL</span> : null
}
