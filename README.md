# Focus Forest

Focus Forest is a calm, study-focused productivity application. The current repository contains the Phase 1 frontend foundation only: route architecture, responsive layouts, themes, shared UI primitives, state boundaries, and testing infrastructure. Product features and backend services are intentionally not implemented yet.

## Technology stack

- React 19 and JavaScript
- Vite 8
- Tailwind CSS 4
- React Router
- TanStack Query for future server state
- Zustand for focused client-only state
- Zod for configuration validation
- date-fns behind a shared date/time utility boundary
- Vitest and React Testing Library

## Local development

Requirements:

- Node.js 24 or a compatible version supported by the installed toolchain
- npm

Install dependencies and start the development server:

```sh
npm install
npm run dev
```

Copy `.env.example` to `.env.local` only when overriding public configuration. Never place secrets in variables prefixed with `VITE_`; Vite exposes them to the browser.

## Available scripts

```sh
npm run dev        # Start the Vite development server
npm run lint       # Run ESLint
npm run test       # Run the test suite once
npm run test:watch # Run tests in watch mode
npm run test:ci    # Run the CI-friendly test command
npm run build      # Create a production build
npm run preview    # Preview the production build locally
```

## Project structure

```text
src/
  app/             Application entry, providers, router, layouts, and shell state
  components/      Shared components and small UI primitives
  features/        Feature-owned code; currently only foundation pages
  lib/             Environment and low-level helpers
  services/        External boundaries such as the future REST API client
  styles/          Global styles and semantic design tokens
  test/            Test environment setup
  utils/           Shared date/time and other domain-neutral utilities
```

Future product code belongs in feature folders such as `features/timer` or `features/subjects`. UI components should call feature hooks or services instead of calling `fetch` directly.

## Theme system

The application supports `light`, `dark`, and `system` preferences. The selected preference is stored locally under `focus-forest.theme`. A small script in `index.html` applies the resolved theme before React starts to reduce incorrect-theme flashes. Semantic color tokens live in `src/styles/index.css`; components should use those tokens instead of hardcoded theme colors.

## Environment configuration

`VITE_API_BASE_URL` controls the future REST API boundary and defaults to `/api`. Public environment values are validated in `src/lib/env.js`. Backend addresses must be configured once through this layer rather than scattered through components.

## Date and time convention

JavaScript `Date` values represent instants. Calendar grouping currently uses the browser's local timezone through `src/utils/dateTime.js`. User-configurable timezone behavior will be added in a later phase and should remain behind this boundary.

## Current scope

The protected-route abstraction is intentionally in pass-through mode until Phase 2 supplies real authentication state. The placeholder pages contain no fake user, timer, session, goal, or analytics data.
