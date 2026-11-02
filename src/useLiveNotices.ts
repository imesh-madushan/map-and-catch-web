import { useEffect, useState } from 'react'
import { readStream } from './api/live.ts'
import { ApiError } from './api/http.ts'
import type { SignIn } from './api/account.ts'
import { navigate } from './router.ts'
import { clearSession } from './session.ts'

export type Notice = SignIn & { id: string }

const FIRST_WAIT = 1000
const LONGEST_WAIT = 30000
const MOST_SHOWN = 3

// Keeps one live connection open while the player is signed in, and reconnects with growing pauses when it drops.
export function useLiveNotices(token: string) {
  const [notices, setNotices] = useState<Notice[]>([])

  useEffect(() => {
    const controller = new AbortController()
    let wait = FIRST_WAIT

    const pause = (millis: number) =>
      new Promise<void>((resolve) => {
        const timer = setTimeout(resolve, millis)
        controller.signal.addEventListener(
          'abort',
          () => {
            clearTimeout(timer)
            resolve()
          },
          { once: true },
        )
      })

    const run = async () => {
      while (!controller.signal.aborted) {
        try {
          await readStream(
            token,
            (name, data) => {
              if (name === 'ready') {
                wait = FIRST_WAIT
              }

              // Another device signed this one out, so the token no longer works.
              if (name === 'signed-out') {
                controller.abort()
                clearSession()
                navigate('/login?signedOut=1')
                return
              }

              if (name === 'login') {
                const signIn = JSON.parse(data) as SignIn
                setNotices((current) => [...current, { ...signIn, id: crypto.randomUUID() }].slice(-MOST_SHOWN))
              }
            },
            controller.signal,
          )
        } catch (error) {
          // A refused token means the session ended, so there is nothing to reconnect to.
          if (controller.signal.aborted || (error instanceof ApiError && error.status === 401)) {
            return
          }
        }

        await pause(wait)
        wait = Math.min(wait * 2, LONGEST_WAIT)
      }
    }

    void run()

    return () => controller.abort()
  }, [token])

  const dismiss = (id: string) => setNotices((current) => current.filter((notice) => notice.id !== id))

  return { notices, dismiss }
}
