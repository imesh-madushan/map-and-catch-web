import './auth.css'
import { DashboardStub } from './pages/DashboardStub.tsx'
import { LoginPage } from './pages/LoginPage.tsx'
import { RegisterPage } from './pages/RegisterPage.tsx'
import { usePath } from './router.ts'

function App() {
  const path = usePath()

  if (path === '/register') {
    return <RegisterPage />
  }

  if (path === '/dashboard') {
    return <DashboardStub />
  }

  return <LoginPage />
}

export default App
