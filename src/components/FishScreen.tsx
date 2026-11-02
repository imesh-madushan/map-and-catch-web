import { useState } from 'react'
import type { FormEvent } from 'react'
import type { Question } from '../api/game.ts'
import { isLocal } from '../config.ts'
import { TextField } from './TextField.tsx'

// Counts are small whole numbers, so only digits are kept.
const digits = (value: string) => value.replace(/\D/g, '').slice(0, 3)

type Props = {
  question: Question
  imageSrc: string | null
  busy: boolean
  onSubmit: (fish: number, chest: number) => void
  onLeave: () => void
}

// The running Fish bonus: count the fish and the chests in the picture.
export function FishScreen({ question, imageSrc, busy, onSubmit, onLeave }: Props) {
  const [fish, setFish] = useState('')
  const [chest, setChest] = useState('')
  const [error, setError] = useState<string | undefined>()
  const [confirmLeave, setConfirmLeave] = useState(false)

  const submit = (event: FormEvent) => {
    event.preventDefault()

    if (busy) {
      return
    }

    if (fish === '' || chest === '') {
      setError('Enter both numbers, even if one of them is 0.')
      return
    }

    setError(undefined)
    onSubmit(Number(fish), Number(chest))
  }

  return (
    <div className="stage">
      {imageSrc && (
        <div className="picture picture-fish">
          <img src={imageSrc} alt="Fish and treasure chests to count" className="picture-image" />
        </div>
      )}
      <h2 className="question">{question.prompt ?? 'Count the fish and chests'}</h2>
      {isLocal && question.answer && <p className="dev-chip">DEV · answer: {question.answer}</p>}

      <form className="fish-form" onSubmit={submit} noValidate>
        <div className="fish-fields">
          <TextField id="fish-count" label="Fish" value={fish} autoComplete="off" autoFocus onChange={(value) => setFish(digits(value))} />
          <TextField id="chest-count" label="Chests" value={chest} autoComplete="off" onChange={(value) => setChest(digits(value))} />
        </div>
        {error && (
          <p className="banner" role="alert">
            {error}
          </p>
        )}
        <button className="button" type="submit" disabled={busy}>
          Check my count
        </button>
      </form>

      {confirmLeave ? (
        <div className="leave-box">
          <p>Leaving the bonus now costs 2 hearts. Leave anyway?</p>
          <div className="notice-actions">
            <button className="button-small" type="button" disabled={busy} onClick={onLeave}>
              Yes, leave
            </button>
            <button className="button-small" type="button" onClick={() => setConfirmLeave(false)}>
              Keep playing
            </button>
          </div>
        </div>
      ) : (
        <button className="button-small" type="button" disabled={busy} onClick={() => setConfirmLeave(true)}>
          Leave the bonus
        </button>
      )}
    </div>
  )
}
