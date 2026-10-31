import { useEffect, useState } from 'react'

// Counts down to a server deadline. The server still decides whether an answer was in time.
export function useSecondsLeft(deadlineAt: string | null): number | null {
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    if (!deadlineAt) {
      return
    }

    const timer = setInterval(() => setNow(Date.now()), 250)
    return () => clearInterval(timer)
  }, [deadlineAt])

  if (!deadlineAt) {
    return null
  }

  return Math.max(0, Math.ceil((Date.parse(deadlineAt) - now) / 1000))
}
