import type { ReactNode } from 'react'
import { BrandPanel } from './BrandPanel.tsx'
import type { AuthMode } from './BrandPanel.tsx'
import { Link } from './Link.tsx'

type Props = {
  mode: AuthMode
  switchPrompt: string
  switchLabel: string
  switchTo: string
  eyebrow: string
  title: string
  subtitle: string
  note: string
  children: ReactNode
}

export function AuthShell({ mode, switchPrompt, switchLabel, switchTo, eyebrow, title, subtitle, note, children }: Props) {
  return (
    <div className="auth">
      <BrandPanel mode={mode} />
      <main className="panel">
        <div className="card">
          <p className="eyebrow">{eyebrow}</p>
          <h1 className="title">{title}</h1>
          <p className="subtitle">{subtitle}</p>
          {children}
          <p className="note">{note}</p>
          <p className="switch">
            <span className="muted">{switchPrompt}</span>{' '}
            <Link to={switchTo} className="text-link">
              {switchLabel} <span aria-hidden="true">→</span>
            </Link>
          </p>
        </div>
      </main>
    </div>
  )
}
