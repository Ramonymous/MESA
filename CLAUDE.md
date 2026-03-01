# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Development Commands

```bash
# Development server
bun run dev

# Build
bun run build

# Type checking
bun run check          # one-shot
bun run check:watch    # watch mode

# Linting & formatting
bun run lint           # prettier + eslint check
bun run format         # prettier write

# Database
bun run db:push        # push schema to DB (no migration files)
bun run db:generate    # generate migration files
bun run db:migrate     # run migrations
bun run db:studio      # open Drizzle Studio
bun run db:seed        # seed initial data (runs src/lib/server/db/seed.ts)

# Add shadcn-svelte components
bunx shadcn-svelte@latest add <component-name>
```

**Important:** Use `bun`, not `npm`. The project uses Bun as its package manager.

## Tech Stack

| Layer     | Tech                                  |
| --------- | ------------------------------------- |
| Framework | SvelteKit (TypeScript)                |
| ORM       | Drizzle ORM                           |
| DB Driver | `postgres` (direct PostgreSQL driver) |
| Database  | PostgreSQL                            |
| UI        | shadcn-svelte + Tailwind CSS v4       |
| Icons     | `@lucide/svelte`                      |
| Printing  | jsPDF + qrcode                        |
| Auth      | Custom session-based (sessions table) |

## Architecture

### Route Groups

Routes are organized by role under `src/routes/(app)/`:

- `(app)/` — protected layout with auth guard in `+layout.server.ts`
- `(auth)/` — login page (unprotected)
- `admin/` — master data (products, BOM, users, traceability)
- `planner/` — create/manage work orders
- `mpc/` — receive raw materials, issue materials to Blanking/Stamping WOs
- `stamping/` — submit WO achievements, handle repairs
- `inventory/` — LINE_STORE scanning, issue to Welding WOs
- `delivery/` — PC_STORE scanning, split labels, shipments

### Database Schema

Single schema file: `src/lib/server/db/schema.ts`

Core tables and their relationships:

```
products → product_groups (separating products)
         → bill_of_materials

work_orders → work_order_outputs (production results)
            → work_order_issues (material consumption)
            → work_order_planned_lots (welding pre-generated lots)

product_lots — single source of truth for all stock
             — source: PURCHASED | PRODUCED
             — parent_lot_id for split labels

repairs → linked to work_order_outputs (when quantity_repair > 0)

inventories → tracks lots in LINE_STORE / PC_STORE
shipments → shipment_items → product_lots
```

DB connection: `src/lib/server/db/index.ts` using `DATABASE_URL` from `.env`

### Auth & Permissions

- Sessions stored in `sessions` table, checked in `src/routes/(app)/+layout.server.ts`
- Auth helpers in `src/lib/server/auth.ts` — use `requireRole(locals, ...roles)`
- Permissions stored as JSONB in `users.permissions` field (`["*"]` for admin)
- Roles: `ADMIN`, `PLANNER`, `MPC`, `STAMPING`, `INVENTORY`, `DELIVERY`

### Product Categories

```
RAW_MATERIALS_COIL / BLANKING / BLANKING_SEPARATING / SHEET / SHEET_SEPARATING
STANDARD_PARTS
SINGLE_PARTS  → goes to LINE_STORE
FINISH_GOODS  → goes to PC_STORE
```

### Production Flow

```
Supplier → [MPC receive] → product_lots (PURCHASED)
  → [MPC issue] → WO BLANKING → [STAMPING achievement] → product_lots BLANKING
  → [MPC issue] → WO STAMPING → [STAMPING achievement]
    ├─ SINGLE_PARTS → LINE_STORE → [INVENTORY issue] → WO WELDING → [DELIVERY receipt] → PC_STORE
    └─ FINISH_GOODS → PC_STORE → [DELIVERY split] → [DELIVERY shipment] → SHIPPED
```

### Work Order Status Flow

`DRAFT` → `CONFIRMING` → `IN_PROGRESS` → `COMPLETED` | `CANCELLED` (from DRAFT only)

### Key Conventions

- **Server-only code** lives in `src/lib/server/` — never import on client
- **Page data**: use `+page.server.ts` with `PageServerLoad` for DB access
- **Mutations**: use SvelteKit form actions (`export const actions`) with `use:enhance`
- **Auth redirects**: `redirect(303, '/login')` — never inside try/catch
- **HTTP errors**: `error(403, 'Forbidden')` / `fail(400, { ... })` for form validation
- **Page props**: `let { data } = $props<PageProps>()` (Svelte 5 runes)
- **State**: use `$state()`, `$derived()` — no stores, no localStorage/sessionStorage
- **Separating WOs** always reference `group_id`, never `product_id`
- **Label split** only for FINISH_GOODS from Stamping (Welding outputs are pre-split)
- **product_lots.is_active**: 0 when split into children, 1 otherwise

### Component Patterns

UI components are in `src/lib/components/ui/` (shadcn-svelte managed). Shared app components in `src/lib/components/` (e.g., `page-header.svelte`, `status-badge.svelte`).

Available shadcn components: alert-dialog, badge, breadcrumb, button, button-group, calendar, card, checkbox, collapsible, data-table, dialog, dropdown-menu, empty, input, kbd, label, pagination, popover, progress, range-calendar, select, separator, sheet, sidebar, skeleton, sonner, table, tabs, textarea, tooltip.
