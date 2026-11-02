import { API_URL } from '../config.ts'
import { ApiError } from './http.ts'

// The browser's EventSource cannot send an Authorization header, so the stream is read with fetch instead.
// The server sends events as text blocks separated by a blank line, such as "event:login" and "data:{...}".
export async function readStream(token: string, onEvent: (name: string, data: string) => void, signal: AbortSignal) {
  let response: Response

  try {
    response = await fetch(`${API_URL}/me/events`, {
      headers: { Authorization: `Bearer ${token}`, Accept: 'text/event-stream' },
      signal,
    })
  } catch {
    throw new ApiError(0, "Can't reach the server.")
  }

  if (!response.ok || !response.body) {
    throw new ApiError(response.status, 'The live connection was refused.')
  }

  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader()
  let buffer = ''

  for (;;) {
    const { value, done } = await reader.read()

    if (done) {
      return
    }

    buffer += value.replace(/\r\n/g, '\n')
    let end = buffer.indexOf('\n\n')

    while (end >= 0) {
      const block = buffer.slice(0, end)
      buffer = buffer.slice(end + 2)
      let name = 'message'
      let data = ''

      for (const line of block.split('\n')) {
        if (line.startsWith('event:')) {
          name = line.slice(6).trim()
        } else if (line.startsWith('data:')) {
          data += line.slice(5).trim()
        }
      }

      if (data) {
        onEvent(name, data)
      }

      end = buffer.indexOf('\n\n')
    }
  }
}
