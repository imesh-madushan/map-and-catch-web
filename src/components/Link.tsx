import type { MouseEvent, ReactNode } from 'react'
import { navigate } from '../router.ts'

type Props = {
  to: string
  className?: string
  label?: string
  children: ReactNode
}

export function Link({ to, className, label, children }: Props) {
  const onClick = (event: MouseEvent<HTMLAnchorElement>) => {
    // Let the browser handle new-tab clicks.
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) {
      return
    }

    event.preventDefault()
    navigate(to)
  }

  return (
    <a href={to} className={className} aria-label={label} onClick={onClick}>
      {children}
    </a>
  )
}
