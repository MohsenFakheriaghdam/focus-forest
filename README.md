# Focus Forest

Focus Forest is a calm, study-focused productivity application. The current repository contains the Phase 4 foundation: secure authentication, durable user settings, and complete per-user subject and task management. Timers, focus sessions, goals, and analytics are intentionally not implemented yet.

<img width="1904" height="884" alt="Screenshot 2026-08-21 at 3 06 08 PM" src="https://github.com/user-attachments/assets/5e0601d6-89e2-4533-955b-0cbfca78733c" />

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

The database contains `users`, `sessions`, `user_settings`, `subjects`, and `tasks`. Drizzle migration files are committed under `server/db/migrations`. New registrations create the user, default settings, and session atomically; later migrations add the user-owned domain tables with reproducible indexes, constraints, and foreign keys.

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
npm run test:e2e        # Run authentication, settings, subjects, and tasks flows in Playwright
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
- `/api/settings` derives ownership only from the authenticated server session. It does not accept a user ID or settings ID as an authorization input.
- Settings patches are strict, validated, atomic updates. Unknown fields, arbitrary timezone offsets, and out-of-range goals or Pomodoro defaults are rejected before database work.

## User settings

- `GET /api/settings` returns only the authenticated user's settings.
- `PATCH /api/settings` accepts strict partial updates and returns the complete confirmed settings object.
- Registration supplies the browser's valid IANA timezone when available; the backend otherwise uses `UTC`.
- Defaults and validation rules are centralized in `shared/settings.js` and are reused by the database, API, and frontend.
- The Settings page uses TanStack Query for server state. It includes loading, dirty, validation, saving, saved, reset-confirmation, and safe error states.
- Reset to defaults updates the existing settings record and does not touch the account or authentication session.

## Subjects and tasks

- Subjects support create, read, edit, archive, restore, and permanent deletion through `/api/subjects`.
- Subject names are trimmed and case-insensitively unique per user, never globally unique.
- Subject list responses include task counts using a constant number of queries rather than one request/query per card.
- A subject with any task cannot be permanently deleted. Tasks must first be reassigned or deleted; the restrictive foreign key reinforces this decision against races.
- Tasks may be unassigned or connected to one of the authenticated user's subjects. Cross-user subject assignment is rejected by the backend.
- Tasks support active, completed, and archived states with explicit complete, reopen, archive, and restore actions. Completion and archive timestamps are database-constrained.
- Active tasks can be reordered persistently with accessible Up/Down controls and one atomic `/api/tasks/reorder` operation. Drag-and-drop is intentionally not required.
- Task lists support status, subject, priority, and exact due-date filters. Due dates are calendar dates and do not schedule reminders.
- All subject/task reads and writes derive ownership exclusively from the authenticated server session.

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
  features/settings/   Settings API, queries, form, theme sync, and formatting
  features/subjects/   Subject API, queries, cards, forms, dialogs, and page
  features/tasks/      Task API, queries, cards, forms, dialogs, and page
  features/foundation/ Honest placeholders for later product phases
server/
  app/                 Fastify composition
  config/              Validated server environment
  db/                  Drizzle schema, migrations, and maintenance scripts
  features/settings/   Authenticated settings routes and business logic
  features/subjects/   Subject routes and ownership-aware business logic
  features/tasks/      Task routes, transitions, filtering, and ordering logic
  plugins/             Reusable authentication middleware
  routes/              HTTP route definitions
  services/            Authentication and password business logic
  test/                PGlite integration tests and E2E test server
  utils/               Safe errors and session token helpers
shared/                 Cross-runtime authentication, settings, subject, and task contracts
e2e/                    Playwright authentication, settings, and domain journeys
```

## Theme and date conventions

The application supports `light`, `dark`, and `system` themes. Before authentication, local storage is only a temporary device preference; after authentication, the persisted backend setting is authoritative. JavaScript `Date` values represent instants, and `src/utils/dateTime.js` centralizes formatting with the user's IANA timezone plus controlled 12/24-hour and date-format choices.

## Current scope

The dashboard and all later-phase product routes remain explicit placeholders. Subjects and tasks do not create focus sessions or calculate progress. No timer, Pomodoro engine, session history, reminders, notifications, goals, statistics, or analytics are present.
