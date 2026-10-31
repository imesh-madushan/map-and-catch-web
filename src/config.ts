// Every setting comes from .env. Nothing here has a built-in default, so a missing value is reported, not guessed.
const apiUrl: string | undefined = import.meta.env.API_URL

export const API_URL = apiUrl?.trim().replace(/\/+$/, '') ?? ''

export const configError = API_URL
  ? null
  : 'API_URL is missing. Copy .env.example to .env, set API_URL to the backend address, then restart the dev server.'
