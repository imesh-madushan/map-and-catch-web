// Every setting comes from .env. Nothing here has a built-in default, so a missing value is reported, not guessed.
const apiUrl: string | undefined = import.meta.env.API_URL
const environment: string | undefined = import.meta.env.ENVIRONMENT

export const API_URL = apiUrl?.trim().replace(/\/+$/, '') ?? ''

// local shows developer help, such as the correct answer when the server sends it. production never does.
export const isLocal = environment === 'local'

export const configError = !API_URL
  ? 'API_URL is missing. Copy .env.example to .env, set API_URL to the backend address, then restart the dev server.'
  : environment !== 'local' && environment !== 'production'
    ? 'ENVIRONMENT must be local or production. Copy .env.example to .env, set ENVIRONMENT, then restart the dev server.'
    : null
