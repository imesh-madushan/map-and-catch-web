import './auth.css'
import './game.css'
import { DashboardPage } from './pages/DashboardPage.tsx'
import { LoginPage } from './pages/LoginPage.tsx'
import { PlayPage } from './pages/PlayPage.tsx'
import { RegisterPage } from './pages/RegisterPage.tsx'
import { usePath } from './router.ts'

function App() {
  const path = usePath()
  const play = /^\/play\/(\d+)$/.exec(path)

  if (path === '/register') {
    return <RegisterPage />
  }

  if (path === '/dashboard') {
    return <DashboardPage />
  }

  if (play) {
    const level = Number(play[1])
    return <PlayPage key={level} level={level} />
  }

  return <LoginPage />
}

export default App
