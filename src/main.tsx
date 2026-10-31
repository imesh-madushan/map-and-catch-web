import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/nunito/400.css'
import '@fontsource/nunito/600.css'
import '@fontsource/nunito/700.css'
import '@fontsource/nunito/800.css'
import '@fontsource/fredoka/600.css'
import '@fontsource/fredoka/700.css'
import './index.css'
import './auth.css'
import './game.css'
import App from './App.tsx'
import { ConfigError } from './components/ConfigError.tsx'
import { configError } from './config.ts'

createRoot(document.getElementById('root')!).render(
  <StrictMode>{configError ? <ConfigError message={configError} /> : <App />}</StrictMode>,
)
