import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import babel from '@rolldown/plugin-babel'
import { defineConfig, loadEnv } from 'vite'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  // Stop the dev server and the build right away when a required setting is empty.
  const env = loadEnv(mode, process.cwd(), 'API_')

  if (!env.API_URL?.trim()) {
    throw new Error('API_URL is missing. Copy .env.example to .env and set API_URL to the backend address.')
  }

  return {
    // Let the browser code read API_URL from .env as well as the usual VITE_ variables.
    envPrefix: ['VITE_', 'API_'],
    plugins: [react(), babel({ presets: [reactCompilerPreset()] })],
  }
})
