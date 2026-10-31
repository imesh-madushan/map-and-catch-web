// A game badge: a chunky tile with a waving flag, in the style of the buttons.
export function Logo() {
  return (
    <span className="logo">
      <svg className="logo-mark" viewBox="0 0 44 44" aria-hidden="true">
        <rect x="2" y="6" width="40" height="36" rx="11" fill="#064e4b" />
        <rect x="2" y="2" width="40" height="36" rx="11" fill="#12a394" />
        <path d="M15 11v22" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" />
        <path d="M17 12c4-3 7 3 11 0 2-1.2 4-1 5-.5v11c-1-.5-3-.7-5 .5-4 3-7-3-11 0Z" fill="#F5C84C" />
      </svg>
      <span className="logo-name">
        Map &amp; <span className="logo-accent">Catch</span>
      </span>
    </span>
  )
}
