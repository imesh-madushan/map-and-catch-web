const HEART = 'M12 21s-8-5.2-8-11a4.6 4.6 0 0 1 8-3 4.6 4.6 0 0 1 8 3c0 5.8-8 11-8 11Z'

// A lost heart is the same heart split down a zigzag crack, with the two halves a little apart.
const CRACK = 'L10.6 11 13 13.5 10.8 16.5 12 21'
const LEFT_HALF = `M12 21s-8-5.2-8-11a4.6 4.6 0 0 1 8-3 ${CRACK}Z`
const RIGHT_HALF = 'M12 7a4.6 4.6 0 0 1 8 3c0 5.8-8 11-8 11L10.8 16.5 13 13.5 10.6 11Z'

export function HeartIcon({ broken, color }: { broken: boolean; color: string }) {
  return (
    <svg className="heart" viewBox="0 0 24 24" aria-hidden="true">
      {broken ? (
        <>
          <path d={LEFT_HALF} fill={color} transform="translate(-1 0)" />
          <path d={RIGHT_HALF} fill={color} transform="translate(1 0.4)" />
        </>
      ) : (
        <path d={HEART} fill={color} />
      )}
    </svg>
  )
}
