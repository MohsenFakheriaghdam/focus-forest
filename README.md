# Focus Forest

Focus Forest is a calm, study-focused productivity application. The current repository contains the Phase 2 authentication foundation: a React frontend, a Fastify API, PostgreSQL schema and migrations, secure cookie sessions, and isolated automated tests. Product features such as subjects, timers, sessions, goals, and analytics are intentionally not implemented yet.

## Technology stack

Frontend:

- React 19, JavaScript, Vite 8, and Tailwind CSS 4
- React Router
- TanStack Query for server state
- Zustand for focused client-only UI state
- Zod and date-fns

Backend:

- Node.js and Fastify
- PostgreSQL and Drizzle ORM
- Argon2id password hashing
- Opaque server-side sessions

Testing:

- Vitest and React Testing Library
- PGlite isolated PostgreSQL-compatible test databases
- Playwright end-to-end tests

## Requirements

- Node.js 24 or another version supported by the installed toolchain
- npm
- PostgreSQL for normal development and production runtime

Install dependencies:

```sh
npm install
```

Copy `.env.example` to `.env`, replace the sample database password, and ensure `DATABASE_URL` points to an existing PostgreSQL database. `.env` files are ignored by Git.

## Database setup and migrations

Authentication owns only the `users` and `sessions` tables. Drizzle migration files are committed under `server/db/migrations`.

```sh
npm run db:generate # Generate a migration after an approved schema change
npm run db:migrate  # Apply committed migrations to DATABASE_URL
```

Never edit production schema manually. Future product tables must be added in their authorized phases.

## Local development

Run the backend and frontend in separate terminals:

```sh
npm run dev:server
npm run dev
```

The frontend runs on `http://127.0.0.1:5173` and proxies `/api` to the backend at `http://127.0.0.1:3001`. Direct cross-origin API access is restricted to `FRONTEND_ORIGIN` and supports credentials; wildcard credentialed CORS is not enabled.

## Available scripts

```sh
npm run dev             # Start the Vite frontend
npm run dev:server      # Start the Fastify API in watch mode
npm run start:server    # Start the Fastify API without watch mode
npm run lint            # Run ESLint
npm run test            # Run frontend and backend Vitest suites
npm run test:client     # Run frontend tests
npm run test:server     # Run isolated backend tests
npm run test:e2e        # Run complete authentication flows in Playwright
npm run test:watch      # Run Vitest in watch mode
npm run test:ci         # Run the CI-friendly Vitest command
npm run build           # Create the production frontend build
npm run preview         # Preview the frontend build
npm run db:generate     # Generate Drizzle migrations
npm run db:migrate      # Apply Drizzle migrations
npm run sessions:cleanup # Remove expired sessions explicitly
```

Backend tests and the E2E test server use a fresh in-memory PGlite database and apply the committed migrations. They never connect to `DATABASE_URL` or a production database.

## Authentication strategy

- Registration and login normalize email by trimming whitespace and converting it to lowercase.
- Passwords are limited to 10–128 characters and hashed with Argon2id. Passwords and password hashes are never returned by the API.
- Successful authentication creates a random 256-bit opaque session credential.
- The browser receives that credential only in an `HttpOnly`, `SameSite=Lax` cookie. The cookie uses `Secure` in production and is never stored in local storage.
- PostgreSQL stores only a SHA-256 hash of the session credential.
- `/api/auth/me` resolves `request → session → user`; client-provided user IDs are never treated as identity.
- Sessions expire after `SESSION_TTL_HOURS`, seven days by default. Expired sessions are removed opportunistically during authentication and can also be removed with `npm run sessions:cleanup`.
- Logout deletes the server-side session before clearing the cookie.

## Security decisions

- Registration and login have per-IP rate limits controlled by `AUTH_RATE_LIMIT_MAX`.
- Fastify Helmet enables content-type sniffing protection, frame protection, and a strict-origin referrer policy.
- A Content Security Policy is not applied to the JSON-only API because it serves no HTML; the frontend deployment should define its final CSP when its hosting topology is known.
- Unexpected backend errors are logged server-side and returned to clients as generic errors without SQL details, internal paths, or stack traces.
- CORS uses one explicit frontend origin with credentials.
- Authentication state in React is presentation state only. Backend authorization remains authoritative.

## Environment configuration

| Variable | Purpose | Example |
| --- | --- | --- |
| `VITE_API_BASE_URL` | Public browser API base path | `/api` |
| `NODE_ENV` | Backend mode | `development` |
| `HOST` | Backend listen host | `127.0.0.1` |
| `PORT` | Backend listen port | `3001` |
| `DATABASE_URL` | PostgreSQL connection URL | See `.env.example` |
| `FRONTEND_ORIGIN` | Exact credentialed CORS origin | `http://127.0.0.1:5173` |
| `SESSION_COOKIE_NAME` | Session cookie name | `focus_forest_session` |
| `SESSION_TTL_HOURS` | Session lifetime in hours | `168` |
| `AUTH_RATE_LIMIT_MAX` | Login/register attempts per minute and IP | `10` |

Only `VITE_*` values are exposed to browser code. Never place secrets in them.

## Project structure

```text
src/                   React application
  app/                 Providers, router, layouts, and shell state
  components/          Shared accessible UI primitives
  features/auth/       Authentication API, queries, forms, and UI states
  features/foundation/ Honest placeholders for later product phases
server/
  app/                 Fastify composition
  config/              Validated server environment
  db/                  Drizzle schema, migrations, and maintenance scripts
  plugins/             Reusable authentication middleware
  routes/              HTTP route definitions
  services/            Authentication and password business logic
  test/                PGlite integration tests and E2E test server
  utils/               Safe errors and session token helpers
shared/                 Cross-runtime authentication validation rules
e2e/                    Playwright authentication journeys
```

## Theme and date conventions

The application supports persistent `light`, `dark`, and `system` theme preferences. Theme storage is device-local UI state only. JavaScript `Date` values represent instants; calendar grouping currently uses the browser's local timezone behind `src/utils/dateTime.js`. User-configurable timezone behavior belongs to Phase 3.

## Current scope

The dashboard and other application routes remain explicit placeholders. They prove authenticated access but contain no fake statistics, sessions, timers, goals, or analytics.
