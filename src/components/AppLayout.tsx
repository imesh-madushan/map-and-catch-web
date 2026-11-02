import type { ReactNode } from 'react'
import type { Session } from '../session.ts'
import { AppHeader } from './AppHeader.tsx'
import { DevBar } from './DevBar.tsx'
import { LiveNotices } from './LiveNotices.tsx'

// The header with the main menu around a signed in page.
export function AppLayout({ session, children }: { session: Session; children: ReactNode }) {
  return (
    <div className="app">
      <AppHeader displayName={session.displayName} username={session.username} />
      <DevBar />
      <LiveNotices playerId={session.playerId} />
      <main className="app-main">{children}</main>
    </div>
  )
}
