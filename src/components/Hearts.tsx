import { HeartIcon } from './HeartIcon.tsx'

export function Hearts({ left, total }: { left: number; total: number }) {
  return (
    <span className="hearts" role="img" aria-label={`${left} of ${total} hearts left`}>
      {Array.from({ length: total }, (_, index) => (
        <HeartIcon key={index} broken={index >= left} color={index < left ? 'var(--heart)' : 'var(--line)'} />
      ))}
    </span>
  )
}
