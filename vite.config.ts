import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import babel from '@rolldown/plugin-babel'
import { defineConfig, loadEnv } from 'vite'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  // Stop the dev server and the build right away when a required setting is empty.
  const env = loadEnv(mode, process.cwd(), ['API_', 'PORT', 'ENVIRONMENT'])

  if (!env.API_URL?.trim()) {
    throw new Error('API_URL is missing. Copy .env.example to .env and set API_URL to the backend address.')
  }

  const port = Number(env.PORT)

  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('PORT is missing or not a valid port. Copy .env.example to .env and set PORT, for example 5173.')
  }

  if (env.ENVIRONMENT !== 'local' && env.ENVIRONMENT !== 'production') {
    throw new Error('ENVIRONMENT must be local or production. Copy .env.example to .env and set ENVIRONMENT.')
  }

  return {
    // Let the browser code read API_URL and ENVIRONMENT from .env as well as the usual VITE_ variables.
    envPrefix: ['VITE_', 'API_', 'ENVIRONMENT'],
    // strictPort: fail when the port is taken instead of quietly moving to the next one.
    server: { port, strictPort: true },
    preview: { port, strictPort: true },
    plugins: [react(), babel({ presets: [reactCompilerPreset()] })],
  }
})
