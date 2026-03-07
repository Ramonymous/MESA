# AGENTS.md — Mesa (Manufacturing Execution System)

## Project Overview

SvelteKit 2 + Svelte 5 (Runes), TypeScript, Tailwind CSS v4, shadcn-svelte, PostgreSQL via Drizzle ORM. Package manager: **Bun**. **No test framework** — do not write tests.

## Commands

| Command               | Description                                        |
| --------------------- | -------------------------------------------------- |
| `bun run dev`         | Dev server (localhost:5173, hot reload)            |
| `bun run build`       | Production build (vite + svelte-package + publint) |
| `bun run preview`     | Preview production build                           |
| `bun run check`       | Type-check with svelte-check                       |
| `bun run check:watch` | Type-check in watch mode                           |
| `bun run lint`        | Prettier check + ESLint                            |
| `bun run format`      | Auto-format with Prettier                          |
| `bun run db:push`     | Push Drizzle schema to DB                          |
| `bun run db:generate` | Generate SQL migrations                            |
| `bun run db:migrate`  | Run pending migrations                             |
| `bun run db:studio`   | Open Drizzle Studio GUI                            |
| `bun run db:seed`     | Seed database                                      |

## Project Structure

```
src/
├── app.d.ts              # Global type declarations (App.Locals)
├── app.html              # HTML shell
├── hooks.server.ts       # Auth middleware
├── lib/
│   ├── index.ts          # Package entry point
│   ├── utils.ts          # cn() utility (clsx + tailwind-merge)
│   ├── components/ui/   # shadcn-svelte primitives
│   ├── hooks/            # Reactive hooks (is-mobile.svelte.ts)
│   └── server/
│       ├── auth.ts       # Password hashing, sessions, role guards
│       ├── print.ts      # Server-side PDF/QR generation
│       └── db/           # Drizzle: index, schema, queries, cache, seed
└── routes/
    ├── +layout.svelte    # Root layout
    ├── layout.css        # Tailwind v4 + shadcn theme vars
    ├── login/, logout/  # Public auth routes
    └── (app)/            # Authenticated routes
        ├── admin/        # Products, product-groups, BOM, users
        ├── planner/     # Work order planning
        ├── stamping/    # Operator views
        ├── mpc/         # Material/production control
        ├── inventory/   # QR scanning, store management
        ├── traceability/# Lot traceability
        └── api/         # REST endpoints
```

## Conventions

| Element             | Convention             | Examples                          |
| ------------------- | ---------------------- | --------------------------------- |
| Components          | `kebab-case.svelte`    | `page-header.svelte`              |
| TS modules          | `kebab-case.ts`        | `is-mobile.svelte.ts`             |
| Routes              | SvelteKit standard     | `+page.svelte`, `+page.server.ts` |
| Variables/functions | `camelCase`            | `sheetOpen`, `handlePrintLot()`   |
| Classes             | `PascalCase`           | `SimpleCache`                     |
| Types               | `PascalCase`           | `User`, `LotLabelData`            |
| Constants           | `SCREAMING_SNAKE_CASE` | `SESSION_COOKIE`                  |
| DB tables/columns   | `snake_case`           | `product_lots`                    |
| DB enum values      | `SCREAMING_SNAKE_CASE` | `'IN_PROGRESS'`                   |

### Formatting (Prettier)

- Indentation: **Tabs** | Quotes: **Single** | Semicolons: **Always**
- Trailing commas: **None** | Print width: **100**
- Plugins: `prettier-plugin-svelte`, `prettier-plugin-tailwindcss`

### Imports

Order: framework/library → `$lib/...` → relative → type imports.

- Named imports for functions, types, DB entities
- Namespace imports for shadcn-svelte: `import * as Card from '$lib/components/ui/card'`
- Default imports for standalone Svelte components
- Type-only: `import type { ... }`

### TypeScript

- `type` over `interface` (interfaces only in `app.d.ts` and cache)
- `any` allowed — `@typescript-eslint/no-explicit-any` is off
- Unused variables tolerated — `@typescript-eslint/no-unused-vars` is off
- Return types on exported async functions; inferred internally
- Type assertions for form data: `as string`, `as File`

### Svelte 5 (Runes)

Use `$state()`, `$derived()`, `$effect()`, `$props()`, `$bindable()`. **Do NOT** use legacy `let`/`$:` syntax.

### shadcn-svelte Components

Compound component pattern via namespace imports. Use `cn()` utility for styling.

### Error Handling

- Validation: `return fail(400, { error: 'message', ...fields })`
- HTTP: `error(404, 'Not found')` from `@sveltejs/kit`
- Redirects: `redirect(303, '/path')`
- DB: try/catch with PostgreSQL codes (`'23505'` unique, `'23503'` FK); re-throw unexpected
- API: outer try/catch + `console.error()` + generic 500
- Client utils: `{ success: boolean; error?: string }`
- User feedback: `svelte-sonner` toasts

### File Structure

**`+page.server.ts`:** Imports → `load` → `actions` → helpers  
**`.svelte`:** Script (imports → props → state → constants → derived → effects → handlers) → markup → modals/dialogs

### Comments

- Minimal — code should be self-documenting
- Long files: `// ─── Section Name ───────────────────`
- Svelte templates: `<!-- Create Dialog -->`

### Environment

- Requires `DATABASE_URL` env var (PostgreSQL)
- Dark mode default via `mode-watcher`
- Path aliases: `$lib` → `src/lib/`, `$app`, `$env`
- Icons: `@lucide/svelte`

### ESLint (disabled rules)

| Rule                                   | Why                   |
| -------------------------------------- | --------------------- |
| `@typescript-eslint/no-explicit-any`   | `any` allowed         |
| `@typescript-eslint/no-unused-vars`    | Unused vars tolerated |
| `svelte/require-each-key`              | Not enforced          |
| `svelte/no-navigation-without-resolve` | Not enforced          |
| `svelte/prefer-writable-derived`       | Not enforced          |
| `svelte/no-unused-props`               | Not enforced          |
| `svelte/prefer-svelte-reactivity`      | Legacy code exists    |

### Tailwind CSS v4

- No `tailwind.config.js` — styles in `src/routes/layout.css`
- Theme: `@theme { ... }` in CSS
- Use `@import "tailwindcss"` in layout.css

### Database

- ORM: **Drizzle ORM** with PostgreSQL
- Flow: `bun run db:generate` → `bun run db:migrate`
- GUI: `bun run db:studio` (localhost:4983)
