import { DashboardPage } from './pages/DashboardPage.tsx'
import { LeaderboardPage } from './pages/LeaderboardPage.tsx'
import { LoginPage } from './pages/LoginPage.tsx'
import { PasswordPage } from './pages/PasswordPage.tsx'
import { PlayPage } from './pages/PlayPage.tsx'
import { ProfilePage } from './pages/ProfilePage.tsx'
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

  if (path === '/leaderboard') {
    return <LeaderboardPage />
  }

  if (path === '/profile') {
    return <ProfilePage />
  }

  if (path === '/profile/password') {
    return <PasswordPage />
  }

  if (play) {
    const level = Number(play[1])
    return <PlayPage key={level} level={level} />
  }

  return <LoginPage />
}

export default App
