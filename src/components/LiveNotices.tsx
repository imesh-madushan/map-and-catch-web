import { formatAgo } from '../format.ts'
import { navigate } from '../router.ts'
import { useLiveNotices } from '../useLiveNotices.ts'

// Warns right away when someone signs in to the account, whichever page is open.
export function LiveNotices({ playerId }: { playerId: number }) {
  const { notices, dismiss } = useLiveNotices(playerId)

  if (notices.length === 0) {
    return null
  }

  return (
    <div className="notices" role="region" aria-label="Security notices">
      {notices.map((notice) => (
        <section className="notice" key={notice.id} role="alert">
          <h2 className="notice-title">New sign-in to your account</h2>
          <p className="notice-place">
            {notice.location} · {notice.device}
          </p>
          <p className="notice-meta">
            IP {notice.ip} · {formatAgo(notice.at)}
          </p>
          <div className="notice-actions">
            <button className="button-small" type="button" onClick={() => dismiss(notice.id)}>
              That was me
            </button>
            <button
              className="button-play"
              type="button"
              onClick={() => {
                dismiss(notice.id)
                navigate('/profile/password')
              }}
            >
              Not me? Change password
            </button>
          </div>
        </section>
      ))}
    </div>
  )
}
