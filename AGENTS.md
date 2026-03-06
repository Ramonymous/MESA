# AGENTS.md — Mesa (Manufacturing Execution System)

## Project Overview

SvelteKit 2 + Svelte 5 (Runes) manufacturing execution system. TypeScript, Tailwind CSS v4,
shadcn-svelte UI components, PostgreSQL via Drizzle ORM. Package manager is **Bun**.
**No test framework is configured** — do not write tests.

## Build / Dev / Lint / Check Commands

| Command               | Description                                        |
| --------------------- | -------------------------------------------------- |
| `bun run dev`         | Start dev server with hot reload (localhost:5173)  |
| `bun run build`       | Production build (vite + svelte-package + publint) |
| `bun run preview`     | Preview production build                           |
| `bun run check`       | Type-check with svelte-check                       |
| `bun run check:watch` | Type-check in watch mode                           |
| `bun run lint`        | Prettier check + ESLint                            |
| `bun run format`      | Auto-format with Prettier                          |
| `bun run db:push`     | Push Drizzle schema to database                    |
| `bun run db:generate` | Generate SQL migrations                            |
| `bun run db:migrate`  | Run pending migrations                             |
| `bun run db:studio`   | Open Drizzle Studio GUI                            |
| `bun run db:seed`     | Seed database (`src/lib/server/db/seed.ts`)        |

**No test command** — project has no test framework.

## Project Structure

```
src/
  app.d.ts                  # Global type declarations (App.Locals)
  app.html                  # HTML shell
  hooks.server.ts           # Auth middleware (session validation)
  lib/
    index.ts                # Package entry point
    utils.ts                # cn() utility (clsx + tailwind-merge)
    utils/                  # Client utilities (print.ts)
    hooks/                  # Reactive hooks (is-mobile.svelte.ts)
    components/             # App-level components (kebab-case.svelte)
      ui/                   # shadcn-svelte primitives (button/, card/, etc.)
    server/                 # Server-only code
      auth.ts               # Password hashing, sessions, role guards
      print.ts              # Server-side PDF label generation
      db/
        index.ts            # Drizzle client init
        schema.ts           # Full DB schema (13 tables, 8 enums)
        queries.ts          # Shared query functions
        cache.ts            # In-memory cache layer
        seed.ts             # Database seeder
        transformers.ts     # Data transformers
  routes/
    +layout.svelte          # Root layout
    layout.css              # Global Tailwind CSS + shadcn theme vars
    login/, logout/         # Public auth routes
    (app)/                  # Authenticated route group
      admin/                # Products, product-groups, BOM, users
      planner/              # Work order planning
      stamping/             # Operator views
      mpc/                  # Material/production control
      inventory/            # QR scanning, store management
      traceability/         # Lot traceability
      api/                  # REST endpoints (print, export)
```

## Conventions

| Element               | Convention             | Examples                                            |
| --------------------- | ---------------------- | --------------------------------------------------- |
| Files (components)    | `kebab-case.svelte`    | `page-header.svelte`, `status-badge.svelte`         |
| Files (TS modules)    | `kebab-case.ts`        | `is-mobile.svelte.ts`                               |
| Route files           | SvelteKit standard     | `+page.svelte`, `+page.server.ts`, `+layout.svelte` |
| Variables / functions | `camelCase`            | `sheetOpen`, `handlePrintLot()`                     |
| Classes               | `PascalCase`           | `SimpleCache`                                       |
| Types / type aliases  | `PascalCase`           | `User`, `LotLabelData`, `NavItem`                   |
| Constants             | `SCREAMING_SNAKE_CASE` | `SESSION_COOKIE`, `STATUS_COLORS`                   |
| DB tables / columns   | `snake_case`           | `product_lots`, `wo_number`                         |
| DB enum values        | `SCREAMING_SNAKE_CASE` | `'RAW_MATERIALS_COIL'`, `'IN_PROGRESS'`             |

### Formatting (Prettier)

- **Indentation:** Tabs | **Quotes:** Single | **Semicolons:** Always
- **Trailing commas:** None | **Print width:** 100
- Plugins: `prettier-plugin-svelte`, `prettier-plugin-tailwindcss`

### Imports

Order: framework/library → `$lib/...` path aliases → relative imports → type imports.

- **Named imports** for functions, types, DB entities.
- **Namespace imports** for shadcn-svelte: `import * as Card from '$lib/components/ui/card'`.
- **Default imports** for standalone Svelte components.
- **Type-only imports** use `import type { ... }`.

### TypeScript

- `type` preferred over `interface` (interfaces only in `app.d.ts` and cache).
- `any` is allowed — ESLint `@typescript-eslint/no-explicit-any` is off.
- Unused variables are tolerated — `@typescript-eslint/no-unused-vars` is off.
- Return types explicitly annotated on exported async functions; inferred on internal ones.
- Type assertions used for form data extraction (`as string`, `as File`).

### Svelte 5 (Runes)

Use `$state()`, `$derived()`, `$effect()`, `$props()`, `$bindable()`. Do NOT use legacy `let`/`$:` syntax.

### shadcn-svelte Components

Use compound component pattern via namespace imports. Styling uses `cn()` utility (clsx + tailwind-merge).

### Error Handling

- **Validation errors:** `return fail(400, { error: 'message', ...fields })`.
- **HTTP errors:** `error(404, 'Not found')` from `@sveltejs/kit`.
- **Redirects:** `redirect(303, '/path')`.
- **DB errors:** try/catch checking PostgreSQL codes (`'23505'` unique, `'23503'` FK); re-throw unexpected errors.
- **API endpoints:** outer try/catch with `console.error()` + generic 500 response.
- **Client utils:** return `{ success: boolean; error?: string }` objects.
- **User feedback:** `svelte-sonner` toast notifications.

### Exports

- Named exports everywhere for functions, constants, DB schema entities.
- Default exports only for config files and Svelte components.
- SvelteKit conventions: `export const load`, `export const actions`, `export const POST`.
- UI barrel files export both short and long names: `export { Root, Root as Card }`.

### File Internal Structure

**`+page.server.ts`:** Imports → `load` function → `actions` object → helper functions.

**`.svelte` files:** Script (imports → props → state → constants → derived → effects → handlers) → markup → modals/dialogs at end.

### Comments

- Minimal — code should be self-documenting.
- Section dividers in long files: `// ─── Section Name ───────────────────`
- HTML comments in Svelte templates for sections: `<!-- Create Dialog -->`.
- JSDoc `@type` annotations only in JS config files.

### Environment

- Requires `DATABASE_URL` env var (PostgreSQL connection string).
- Dark mode enabled by default (via `mode-watcher`).
- Path aliases: `$lib` → `src/lib/`, `$app`, `$env`.
- Icons: use `@lucide/svelte` (aliased from `lucide-svelte` in vite config).

### ESLint Configuration

The following rules are **disabled** in `eslint.config.js`:

| Rule                                   | Why Disabled                  |
| -------------------------------------- | ----------------------------- |
| `@typescript-eslint/no-explicit-any`   | `any` allowed for flexibility |
| `@typescript-eslint/no-unused-vars`    | Unused variables tolerated    |
| `svelte/require-each-key`              | Not enforced                  |
| `svelte/no-navigation-without-resolve` | Not enforced                  |
| `svelte/prefer-writable-derived`       | Not enforced                  |
| `svelte/no-unused-props`               | Not enforced                  |
| `svelte/no-unused-svelte-ignore`       | Not enforced                  |
| `svelte/prefer-svelte-reactivity`      | Legacy code exists            |

### Tailwind CSS v4

This project uses **Tailwind CSS v4** (not v3). Key differences:

- No `tailwind.config.js` — styles defined in `src/routes/layout.css`
- Theme variables in CSS: `@theme { ... }`
- Use `@import "tailwindcss"` in layout.css
- Plugin: `@tailwindcss/vite` for Vite integration

### Database

- ORM: **Drizzle ORM** with PostgreSQL
- Migrations: `bun run db:generate` → `bun run db:migrate`
- Studio: `bun run db:studio` (browser GUI at localhost:4983)
- Seeding: `bun run db:seed` runs `src/lib/server/db/seed.ts`
