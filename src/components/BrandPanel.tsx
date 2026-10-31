import { Logo } from './Logo.tsx'

export type AuthMode = 'login' | 'register'

function Heart({ filled }: { filled: boolean }) {
  return (
    <svg className="heart" viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M12 21s-8-5.2-8-11a4.6 4.6 0 0 1 8-3 4.6 4.6 0 0 1 8 3c0 5.8-8 11-8 11Z"
        fill={filled ? 'var(--heart)' : 'rgba(255,255,255,0.18)'}
      />
    </svg>
  )
}

// A small made-up round so players see what the game looks like before they sign in.
function RoundPreview() {
  return (
    <div className="preview" aria-hidden="true">
      <div className="preview-bar">
        <span className="preview-hearts">
          <Heart filled />
          <Heart filled />
          <Heart filled={false} />
        </span>
        <span className="preview-pill">Level 3</span>
        <span className="preview-pill preview-time">0:24</span>
      </div>
      <svg className="preview-flag" viewBox="0 0 240 150">
        <rect width="240" height="150" fill="#e8eef0" />
        <rect width="240" height="50" fill="#d8453b" />
        <rect y="100" width="240" height="50" fill="#1f6fb5" />
        <circle cx="120" cy="75" r="26" fill="#f5c84c" />
      </svg>
      <p className="preview-question">Which country is this?</p>
      <div className="preview-answer">
        <span className="preview-input">Type your answer…</span>
        <span className="preview-go">Catch it!</span>
      </div>
    </div>
  )
}

const STEPS = [
  ['Get a clue', 'Every round points you to a country.'],
  ['Make your guess', 'Answer before the timer runs out.'],
  ['Climb the board', 'Earn points, keep your hearts, beat other players.'],
]

function HowItWorks() {
  return (
    <ol className="steps">
      {STEPS.map(([title, text], index) => (
        <li className="step" key={title}>
          <span className="step-number">{index + 1}</span>
          <span>
            <strong>{title}</strong>
            <span className="step-text">{text}</span>
          </span>
        </li>
      ))}
    </ol>
  )
}

export function BrandPanel({ mode }: { mode: AuthMode }) {
  return (
    <aside className="brand">
      <Logo />

      <div className="brand-copy">
        <h2 className="brand-headline">
          {mode === 'login' ? (
            <>
              Guess the place.
              <br />
              Beat the clock.
            </>
          ) : (
            <>
              Your game
              <br />
              starts here.
            </>
          )}
        </h2>
        {mode === 'login' ? <RoundPreview /> : <HowItWorks />}
      </div>
    </aside>
  )
}
