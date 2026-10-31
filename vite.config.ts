import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import babel from '@rolldown/plugin-babel'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  // Let the browser code read API_URL from .env as well as the usual VITE_ variables.
  envPrefix: ['VITE_', 'API_'],
  plugins: [
    react(),
    babel({ presets: [reactCompilerPreset()] })
  ],
})
