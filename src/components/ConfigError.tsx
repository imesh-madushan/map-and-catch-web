export function ConfigError({ message }: { message: string }) {
  return (
    <div className="stub">
      <main className="stub-card" role="alert">
        <p className="eyebrow">Setup problem</p>
        <h1 className="title">The app is not configured</h1>
        <p className="subtitle">{message}</p>
      </main>
    </div>
  )
}
