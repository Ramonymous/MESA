# AGENTS.md - Development Guidelines for AI Agents

This file provides guidance for AI agents working on this codebase.

## Project Overview

- **Framework**: SvelteKit with TypeScript
- **Database**: PostgreSQL with Drizzle ORM
- **UI**: shadcn-svelte + Tailwind CSS v4
- **Package Manager**: Bun

---

## Build, Lint, and Test Commands

```bash
# Development
bun run dev              # Start development server
bun run build            # Build for production
bun run preview          # Preview production build

# Type checking
bun run check            # One-shot TypeScript check
bun run check:watch      # Watch mode type checking

# Linting & formatting
bun run lint             # Prettier + ESLint check
bun run format           # Prettier write (fixes formatting)

# Database
bun run db:push          # Push schema to DB (no migration files)
bun run db:generate      # Generate migration files
bun run db:migrate       # Run migrations
bun run db:studio        # Open Drizzle Studio
bun run db:seed          # Seed initial data
```

**Running a single test**: No test framework is configured. Tests are not currently part of this project.

---

## Code Style Guidelines

### General Principles

- **No comments** unless explicitly requested
- Use Bun, not npm or yarn
- Server-only code lives in `src/lib/server/` - never import on client
- Use path aliases: `$lib/`, `$lib/server/`, `$lib/components/`

### TypeScript

- Always use explicit types for function parameters and return types
- Use `any` sparingly - prefer `unknown` or proper generic types
- Use TypeScript strict mode (enabled by default)

### Svelte 5 Patterns

Use Svelte 5 runes throughout:

```svelte
<script lang="ts">
	let { data } = $props<PageProps>();
	let count = $state(0);
	let doubled = $derived(count * 2);

	function increment() {
		count += 1;
	}
</script>
```

- Use `$props()` for component props
- Use `$state()` for reactive state
- Use `$derived()` for computed values
- Use `$effect()` for side effects (rarely needed)
- Never use stores, localStorage, or sessionStorage

### Naming Conventions

| Type                    | Convention | Example                      |
| ----------------------- | ---------- | ---------------------------- |
| Components              | PascalCase | `StatusBadge.svelte`         |
| Variables/Functions     | camelCase  | `getUserById`, `isActive`    |
| Types/Interfaces        | PascalCase | `User`, `WorkOrderInput`     |
| Database tables/columns | snake_case | `work_orders`, `created_at`  |
| File names              | kebab-case | `+page.server.ts`, `auth.ts` |
| CSS classes             | kebab-case | `bg-zinc-100` (Tailwind)     |

### Import Order

1. External libraries (`@sveltejs/kit`, `drizzle-orm`)
2. Internal server imports (`$lib/server/...`)
3. Internal lib imports (`$lib/...`)
4. Relative imports (`../`, `./`)
5. Type imports (`import type ...`)

```typescript
import { db } from '$lib/server/db/index';
import { products } from '$lib/server/db/schema';
import { eq } from 'drizzle-orm';
import { fail, error } from '@sveltejs/kit';
import { requireRole } from '$lib/server/auth';
import type { Actions, PageServerLoad } from './$types';
```

### Error Handling

Use SvelteKit's built-in error handling:

```typescript
import { fail, error, redirect } from '@sveltejs/kit';

// Form validation failures
return fail(400, { error: 'Invalid input', field: 'code' });

// Authorization failures
error(403, 'Forbidden');

// Redirects (never inside try/catch)
redirect(303, '/login');
```

- Never use try/catch for auth redirects
- Use try/catch only for expected errors (e.g., database constraints)
- Return meaningful error messages to users

### Database (Drizzle ORM)

```typescript
import { db } from '$lib/server/db/index';
import { products } from '$lib/server/db/schema';
import { eq } from 'drizzle-orm';

// Queries
const rows = await db
	.select({ id: products.id, code: products.code })
	.from(products)
	.where(eq(products.id, id));

// Insert
await db.insert(products).values({ code: 'ABC', category: 'RAW_MATERIALS' });

// Update
await db.update(products).set({ code: 'XYZ' }).where(eq(products.id, id));

// Delete
await db.delete(products).where(eq(products.id, id));
```

### Reusable Database Helpers

There are reusable query and transformation helpers in `src/lib/server/db/`:

**Queries** (`queries.ts`):

- `getLotsWithProducts(conditions)` - Product-lot joins with optional filters
- `getActiveLotsWithProducts()` - Active lots with product info
- `getWorkOrdersWithDetails(conditions)` - Work orders with product/group details
- `getStoreInventories(store, status?)` - Inventory records by store
- `getActiveStoreInventories(store)` - Active inventory for a store
- `getIssuedQuantitiesByLot()` - Issued quantities for stock calculation
- `getProductsByCategory(category)` - Products by category (cached, 5 min TTL)
- `getAllProducts()` - All products (cached)
- `getProductGroups()` - All product groups (cached)
- `getUserById(id)`, `getUserName(id)`, `getUsersMap()` - User lookups
- `getWorkOrderOutputsWithDetails(woTypes)` - Stamping outputs with WO details
- `getWorkOrdersWithDetails(conditions)` - Work orders with product/group details
- `getWorkOrdersByTypes(types, excludeDraft)` - Work orders filtered by type(s)
- `getRepairsWithDetails()` - Repair records with WO and product details

**Transformers** (`transformers.ts`):

- `aggregateStockByProduct(lots, products, issuedQuantities)` - Calculate stock levels
- `aggregateInventoryStockByProduct(inventories, products)` - Aggregate inventory stock
- `buildLotsByProductMap(lots)` - Group lots by product
- `groupInventoriesByProduct(inventories)` - Group inventory records

**Caching** (`cache.ts`):

- Product and product group queries are cached for 5 minutes
- Use `productCache.delete('all')` to invalidate product cache after mutations
- Use `productGroupCache.delete('all')` to invalidate group cache

Example usage:

```typescript
import { getProductsByCategory, getActiveStoreInventories } from '$lib/server/db/queries';
import { aggregateInventoryStockByProduct } from '$lib/server/db/transformers';

export const load = async () => {
	const [products, inventories] = await Promise.all([
		getProductsByCategory('FINISH_GOODS'),
		getActiveStoreInventories('PC_STORE')
	]);

	const { stock, lotsByProduct } = aggregateInventoryStockByProduct(inventories, products);
	return { stock, lotsByProduct };
};
```

### Auth & Permissions

- Auth uses custom session-based auth (sessions table)
- Use `requireRole(locals, ...roles)` for authorization checks
- Roles: `ADMIN`, `PLANNER`, `MPC`, `STAMPING`, `INVENTORY`, `DELIVERY`
- Permissions stored as JSONB in `users.permissions` field (`["*"]` for admin)

```typescript
import { requireRole } from '$lib/server/auth';

export const load = async ({ locals }) => {
	requireRole(locals, 'ADMIN'); // Redirects to /login if not authenticated
	// ...
};
```

### Route Conventions

- `+layout.server.ts` - Protected routes with auth guard
- `+page.server.ts` - Page data and form actions
- `+page.svelte` - UI component
- Use route groups: `(app)/`, `(auth)/`, `admin/`, `planner/`, `mpc/`, `stamping/`, `inventory/`, `delivery/`

### Form Actions

```typescript
export const actions: Actions = {
	create: async ({ request, locals }) => {
		requireRole(locals, 'ADMIN');
		const data = await request.formData();
		const code = String(data.get('code') ?? '').trim();

		if (!code) {
			return fail(400, { error: 'Code is required', action: 'create' });
		}

		await db.insert(products).values({ code });
		return { success: true };
	}
};
```

### UI Components

- Use shadcn-svelte components from `src/lib/components/ui/`
- Use Tailwind CSS for styling
- Use `cn()` utility for class merging:

```typescript
import { cn } from '$lib/utils';

<div class={cn('base-class', condition && 'conditional-class')}>
```

### Database Schema Location

Single schema file: `src/lib/server/db/schema.ts`

### Key Production Flow

```
Supplier → [MPC receive] → product_lots (PURCHASED)
  → [MPC issue] → WO BLANKING → [STAMPING achievement] → product_lots BLANKING
  → [MPC issue] → WO STAMPING → [STAMPING achievement]
    ├─ SINGLE_PARTS → LINE_STORE → [INVENTORY issue] → WO WELDING → [DELIVERY receipt] → PC_STORE
    └─ FINISH_GOODS → PC_STORE → [DELIVERY split] → [DELIVERY shipment] → SHIPPED
```

### Product Categories

- `RAW_MATERIALS_COIL`, `BLANKING`, `BLANKING_SEPARATING`, `SHEET`, `SHEET_SEPARATING`
- `STANDARD_PARTS`
- `SINGLE_PARTS` - goes to LINE_STORE
- `FINISH_GOODS` - goes to PC_STORE

### Work Order Status Flow

`DRAFT` → `CONFIRMING` → `IN_PROGRESS` → `COMPLETED` | `CANCELLED` (from DRAFT only)

---

## Before Submitting Changes

Always run:

```bash
bun run check    # TypeScript check
bun run lint     # Lint check
```

Fix any errors before completing the task.
