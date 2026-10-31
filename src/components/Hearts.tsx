export function Hearts({ left, total }: { left: number; total: number }) {
  return (
    <span className="hearts" role="img" aria-label={`${left} of ${total} hearts left`}>
      {Array.from({ length: total }, (_, index) => (
        <svg key={index} className="heart" viewBox="0 0 24 24" aria-hidden="true">
          <path
            d="M12 21s-8-5.2-8-11a4.6 4.6 0 0 1 8-3 4.6 4.6 0 0 1 8 3c0 5.8-8 11-8 11Z"
            fill={index < left ? 'var(--heart)' : 'var(--line)'}
          />
        </svg>
      ))}
    </span>
  )
}
