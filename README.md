# Map & Catch: Web

A country quiz game with a timed Fish bonus round. This is the web app: a React page that talks to the Map & Catch API, keeps you signed in with a cookie and shows live notices.

![React 19](https://img.shields.io/badge/React-19-61dafb)
![Vite 8](https://img.shields.io/badge/Vite-8-646cff)
![TypeScript 6](https://img.shields.io/badge/TypeScript-6-3178c6)

---

## Contents

- [What it is](#what-it-is)
- [Screens](#screens)
- [How it works](#how-it-works)
- [Quick start](#quick-start)
- [Settings](#settings)
- [Local and production](#local-and-production)
- [Scripts](#scripts)
- [Project structure](#project-structure)
- [Security in short](#security-in-short)
- [Troubleshooting](#troubleshooting)
- [More documentation](#more-documentation)

---

## What it is

Players guess a country from its flag, capital, region or currency before a countdown ends. After a few correct answers a **Fish bonus** is offered: count the fish and the treasure chests in a picture within 10 seconds.

This app only shows the game. **Every rule, timer check and correct answer stays on the server**, so the page cannot cheat. The page asks the API what to show and sends the player's answer back.

**Main features**

- Levels with hearts, a countdown and points
- A **Ready** step, so the timer only starts after the question has loaded
- The Fish bonus screen
- Replay of a finished level, with a clear warning before its old points are removed
- A leaderboard, overall and per level
- A list of everywhere you are signed in, with sign out for each one
- Live notices when someone signs in to your account

---

## Screens

| Address | Screen | What you do there |
|---|---|---|
| `/` | Sign in | Sign in with your username and password |
| `/register` | Register | Create an account |
| `/dashboard` | Levels | See your levels, hearts and points, start or replay a level |
| `/play/<level>` | Play | Press **Ready**, answer the question, take the Fish bonus |
| `/leaderboard` | Leaderboard | See the top players overall or for one level. Use the level buttons or the jump box. Your own row is tagged **You** |
| `/profile` | Profile | See your details and the **Active sessions** card |
| `/profile/password` | Change password | Set a new password. This signs out your other sessions |

> [!NOTE]
> The page does its own simple routing, with no extra library. An unknown address shows the sign in screen.

---

## How it works

```mermaid
flowchart LR
  P["React app"] -- "fetch, JSON, httpOnly cookie" --> API["Map & Catch API"]
  API -. "live stream: /me/events" .-> P
  API --> DB[("PostgreSQL")]
```

- **Sign in.** The API answers with a cookie called `mc_session`. The browser stores it and sends it back on every call (`credentials: 'include'`). The page itself never sees the token.
- **What is stored in the browser.** Only your profile (id, username, display name), so the header can show your name. No token, no password.
- **Live notices.** After sign in, every signed-in page opens one stream to `/me/events`. The page reads it with `fetch` and cuts it into messages. It reacts to three kinds: `ready` (connected), `login` (someone signed in to your account) and `signed-out` (this session was ended, so the page goes back to sign in).
- **Timer.** The server saves the deadline for each question. The page only counts down for show, and the server decides with its own clock.
- **Repeat protection.** Each action carries a `requestId`, so a double click or a retry cannot be counted twice.

---

## Quick start

### What you need

- Node.js 20.19 or newer (or 22.12 or newer), with npm
- The [Map & Catch API](../map-and-catch-server) running (it needs Java and PostgreSQL)

### Steps

1. **Create your settings file.** Copy `.env.example` to `.env` and fill it in. The values are explained in [Settings](#settings).

   ```bash
   cp .env.example .env
   ```

2. **Install the packages.**

   ```bash
   npm install
   ```

3. **Start the web app.**

   ```bash
   npm run dev
   ```

4. **Open it.** Go to `http://localhost:5173` (use your own `PORT`). In local mode you can sign in as `demo` with the password `demo1234`.

> [!WARNING]
> Never commit `.env`. Keep it out of git, and share only `.env.example`.

---

## Settings

Every setting is **required**. If one is empty, the dev server and the build stop with a message that names it.

| Setting | Example | What it does |
|---|---|---|
| `ENVIRONMENT` | `local` | `local` or `production`. Use the same value as in the API's `.env`. See [Local and production](#local-and-production) |
| `PORT` | `5173` | The port the web app runs on |
| `API_URL` | `http://localhost:8080` | Address of the API. No `/` at the end. Use the API's own `PORT` |

> [!IMPORTANT]
> The API only accepts calls from addresses it knows. Add `http://localhost:<PORT>` to `CORS_ALLOWED_ORIGINS` in the API's `.env`, and restart the API.

> [!TIP]
> There are no built-in defaults on purpose. Nothing is guessed, so a missing value is found at once, not when a page breaks.

---

## Local and production

| | `ENVIRONMENT=local` | `ENVIRONMENT=production` |
|---|---|---|
| Top strip | A coloured **Dev mode** strip under the top bar | None |
| Correct answer | Shown as a small chip, when the API sends it | Never shown |
| Data | The API's local database and demo players | Real players |

The API decides what it sends. In production it never sends the answer, so nothing is hidden in the page that could be found.

---

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Starts the dev server with live reload |
| `npm run build` | Checks the types, then builds the app into `dist/` |
| `npm run preview` | Serves the built app to try it, on the same `PORT` |
| `npm run lint` | Checks the code style and common mistakes |

The scripts call Node directly, so they also work when a folder name contains `&`, as this project's does.

---

## Project structure

```text
src/
├── main.tsx            starts React
├── App.tsx             picks the screen from the address
├── router.ts           the small router
├── config.ts           reads and checks .env values
├── session.ts          the stored profile (no token)
├── useSession.ts       who is signed in
├── useLiveNotices.ts   opens the live stream
├── useSecondsLeft.ts   the countdown shown on screen
├── validation.ts       form checks
├── format.ts           numbers, dates, text
├── api/                every call to the server
│   ├── http.ts         one fetch helper, cookie and errors
│   ├── auth.ts         sign in, register, sign out
│   ├── account.ts      profile, password, sessions
│   ├── game.ts         levels, questions, Fish bonus, leaderboard
│   ├── authed.ts       sends you to sign in when a call returns 401
│   └── live.ts         reads the live stream
├── pages/              one file per screen
├── components/         header, layout, hearts, Fish screen, sessions card, notices
└── *.css               styles
```

---

## Security in short

- **No token in the page.** The login lives in an `httpOnly` cookie, so scripts on the page cannot read it.
- **Nothing secret is stored.** The browser keeps only your profile. Any old stored token is removed.
- **No cheating.** Answers and time limits are checked on the server.
- **Safe text.** React escapes everything it shows.
- **Clear sign out.** If the server ends your session, the next call returns 401 and the page sends you to sign in.

---

## Troubleshooting

| Problem | Likely cause | What to do |
|---|---|---|
| The page shows a settings error | `API_URL` or `ENVIRONMENT` is missing or wrong | Fix `.env`, then restart the dev server |
| The dev server stops and names a setting | A value in `.env` is empty | Fill it in. Every setting is required |
| `Port ... is already in use` | Another program uses the port. The app does not move to the next one on purpose | Change `PORT` in `.env`, and update the API's `CORS_ALLOWED_ORIGINS` to match |
| The browser shows a CORS error | The web address is not in the API's `CORS_ALLOWED_ORIGINS` | Add the exact address, including the port, then restart the API |
| Every call fails or cannot connect | The API is not running, or `API_URL` points to the wrong port | Start the API and check `API_URL` |
| You are sent back to sign in | The session ended, was signed out from another device, or the API was restarted with a new `JWT_SECRET` | Sign in again |
| No Dev mode strip or correct answer | `ENVIRONMENT` is `production` here or in the API | Set `local` in both, and restart both |
| A changed `.env` has no effect | Vite reads `.env` only at start | Restart `npm run dev` |

---

## More documentation

- The API README and `API.md` in `map-and-catch-server` list every address, what it needs and what it returns.
- `.env.example` is the template for your settings.
