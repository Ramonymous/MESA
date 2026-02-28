# MESA - Manufacturing Execution System

## Overview
MESA is a manufacturing execution system that manages the full production flow from raw material receiving to shipment. Built with **SvelteKit + DrizzleORM + PostgreSQL + shadcn-svelte**.

---

## Tech Stack

| Layer | Tech |
|-------|------|
| Framework | SvelteKit (TypeScript) |
| Database ORM | Drizzle ORM |
| Database | PostgreSQL |
| UI Components | shadcn-svelte |
| Styling | Tailwind CSS |
| Auth | Lucia Auth (sessions table) |

---

## SvelteKit Rules

### Project Structure
```
src/
├ lib/
│ ├ server/
│ │ ├ db/
│ │ │ ├ schema.ts       ← Drizzle schema
│ │ │ └ index.ts        ← DB client
│ │ └ auth.ts           ← Auth helpers
│ └ components/         ← Shared UI components
├ routes/
│ ├ (auth)/             ← Auth routes (login, etc.)
│ ├ (app)/              ← Protected app routes
│ │ ├ +layout.server.ts ← Auth guard
│ │ ├ work-orders/
│ │ ├ inventory/
│ │ ├ shipments/
│ │ └ master/
│ └ api/                ← API endpoints (+server.ts)
```

### Routing Conventions
- Use `+page.svelte` for pages, `+page.server.ts` for server load/actions
- Use `+layout.server.ts` for auth guards on protected routes
- Use `+server.ts` for API endpoints (REST-like)
- Use `src/lib/server/` for server-only code — never import in client
- Use `$lib` alias for imports from `src/lib/`

### Data Loading
- **Server data** (DB access, private env vars) → `+page.server.ts` with `PageServerLoad`
- **Auth checks** → always in `+layout.server.ts` or `hooks.server.ts`, NOT in `+page.server.ts` alone
- **Form mutations** → use SvelteKit form actions (`export const actions`) in `+page.server.ts`
- **Progressive enhancement** → use `use:enhance` from `$app/forms` on `<form>` elements

### TypeScript Conventions
```ts
// Always type load functions
export const load: PageServerLoad = async ({ locals, params }) => { ... }

// Always type actions
export const actions: Actions = {
  create: async ({ request, locals }) => { ... }
}

// Use $types for page props
let { data } = $props<PageProps>();
```

### Important Rules
- **Never** use `localStorage` or `sessionStorage` — use server sessions
- **Never** share mutable state between requests on the server
- **Always** use `redirect(303, '/login')` from `@sveltejs/kit` for auth redirects, not inside `try/catch`
- **Always** use `error(403, 'Forbidden')` from `@sveltejs/kit` for HTTP errors
- **Always** use `fail(400, { ... })` from `@sveltejs/kit` for form validation errors
- Use `$app/state` (not `$app/stores`) for `page` — requires SvelteKit 2.12+
- Prefer `+page.server.ts` over `+page.ts` for database-related load functions

### Environment Variables
```ts
// Server-only (secret)
import { DATABASE_URL } from '$env/static/private';

// Public (safe to expose)
import { PUBLIC_APP_NAME } from '$env/static/public';
```

---

## shadcn-svelte Rules

### Adding Components
```bash
# Always use bunx to add components
bunx shadcn-svelte@latest add button
bunx shadcn-svelte@latest add input
bunx shadcn-svelte@latest add table
bunx shadcn-svelte@latest add dialog
bunx shadcn-svelte@latest add form
```

### Component Docs Reference
Each component has its own doc. Always check before implementing:
```
https://shadcn-svelte.com/docs/components/{component-name}.md
```

### Key Components for MESA

| Component | Use Case |
|-----------|----------|
| `Button` | Actions, form submits |
| `Input` | Form fields |
| `Select` | Dropdowns (category, status, shift) |
| `Table` / `Data Table` | Work orders, inventory, product lists |
| `Dialog` | Modals (create WO, confirm issue) |
| `Sheet` | Side panels (detail views) |
| `Badge` | Status indicators (DRAFT, IN_PROGRESS, etc.) |
| `Form` + `Formsnap` | Form validation with Zod + Superforms |
| `Sonner` | Toast notifications |
| `Skeleton` | Loading states |
| `Alert Dialog` | Confirmation dialogs (cancel WO, confirm issue) |

### Form Pattern (Formsnap + Superforms + Zod)
```bash
bunx shadcn-svelte@latest add form input
bun add sveltekit-superforms formsnap zod
```

```ts
// +page.server.ts
import { superValidate } from 'sveltekit-superforms';
import { zod } from 'sveltekit-superforms/adapters';
import { z } from 'zod';

const schema = z.object({
  quantity: z.number().int().positive(),
  scheduled_date: z.string(),
});

export const load: PageServerLoad = async () => {
  const form = await superValidate(zod(schema));
  return { form };
};

export const actions: Actions = {
  default: async ({ request }) => {
    const form = await superValidate(request, zod(schema));
    if (!form.valid) return fail(400, { form });
    // ... process
    return { form };
  }
};
```

---

## Roles & Responsibilities

| Role | Responsibilities |
|------|-----------------|
| ADMIN | Full access — manage users, products, BOM, and all data |
| PLANNER | Create and manage Work Orders (Blanking, Stamping, Welding) |
| MPC | Receive raw materials, issue materials to Blanking/Stamping WOs |
| STAMPING | Submit WO achievement (output), handle repairs |
| INVENTORY | Scan receipt to LINE_STORE, issue materials to Welding WOs |
| DELIVERY | Receipt Welding WOs to PC_STORE, split labels, create shipments |

### Permission System
Permissions are stored as JSONB directly in the `users` table:
```json
{ "permissions": ["work_orders:create", "work_orders:read", "product_lots:create"] }
{ "permissions": ["*"] }
```

---

## Product Categories

```
RAW_MATERIALS_COIL                → Steel coil from supplier
RAW_MATERIALS_BLANKING            → Blanked material (1 input → 1 output)
RAW_MATERIALS_BLANKING_SEPARATING → Blanked material (1 input → 2+ outputs)
RAW_MATERIALS_SHEET               → Sheet material from supplier
RAW_MATERIALS_SHEET_SEPARATING    → Sheet material (1 press → 2+ outputs)
STANDARD_PARTS                    → Purchased standard components (e.g. bolts)
SINGLE_PARTS                      → Semi-finished stamped parts → goes to LINE_STORE
FINISH_GOODS                      → Final product → goes to PC_STORE
```

### meta_data structure per category
```
RAW_MATERIALS_* : { spec, thickness, width, length, pitch, weight_per_sheet, qty_per_sheet }
STANDARD_PARTS  : { spec, thickness, width, length, usage_qty }
SINGLE_PARTS    : { model, variant }
FINISH_GOODS    : { model, variant, standard_packing: <number> }
```

### Separating Products
When one process produces 2+ different products simultaneously, they are grouped using `product_groups`. The planner selects the group instead of individual products when creating a WO.

Example: `767E6/E7` group → pressing one BLANKING produces both `767E6-FG` and `767E7-FG`.

---

## Work Order Types

| Type | Input → Output |
|------|---------------|
| BLANKING | COIL → BLANKING / BLANKING_SEPARATING |
| STAMPING | BLANKING / SHEET → SINGLE_PARTS / FINISH_GOODS |
| WELDING | SINGLE_PARTS → FINISH_GOODS |

---

## Full Production Flow

### 1. Master Data Setup (ADMIN)
```
Create products → Create product_groups (for separating) → Define bill_of_materials
```

---

### 2. Receive Material (MPC)
```
MPC receives COIL / BLANKING / SHEET / STANDARD_PARTS from supplier
    ↓
Insert into product_lots:
    - lot_number      (internal)
    - supplier_lot_number
    - quantity
    - source: PURCHASED
    - received_date
    ↓
AUTO print label → attach to material
```

---

### 3. Work Order Blanking (COIL → BLANKING)
```
Planner creates WO Blanking
    ↓ type: BLANKING
    ↓ select product (BLANKING) or group (BLANKING_SEPARATING)
    ↓ input quantity & scheduled_date
    ↓ status: DRAFT

MPC views WO → inputs issue from product_lots (COIL lot)
    ↓ work_order_issues status: DRAFT
MPC confirms issue
    ↓ work_order_issues status: CONFIRMED
    ↓ WO status: IN_PROGRESS
    ↓ COIL stock decreases

STAMPING submits achievement
    ↓ select shift (A / B / C)
    ↓ input quantity_ok, quantity_repair, quantity_ng
    ↓ input ng_reason (if quantity_ng > 0)
    ↓ WO status: COMPLETED
    ↓ AUTO generate product_lots (source: PRODUCED)
    ↓ AUTO print BLANKING label

If quantity_repair > 0 → triggers Repair flow (see section 7)
```

---

### 4. Work Order Stamping (BLANKING/SHEET → SINGLE_PARTS / FINISH_GOODS)
```
Planner creates WO Stamping
    ↓ type: STAMPING
    ↓ select product or group (if separating)
    ↓ input quantity & scheduled_date
    ↓ status: DRAFT

MPC views WO → inputs issue from product_lots (BLANKING/SHEET lot)
    (lot can be PURCHASED or PRODUCED — no difference)
    ↓ work_order_issues status: DRAFT
MPC confirms issue
    ↓ work_order_issues status: CONFIRMED
    ↓ WO status: IN_PROGRESS
    ↓ BLANKING/SHEET stock decreases

STAMPING submits achievement
    ↓ select shift (A / B / C)
    ↓ input quantity_ok, quantity_repair, quantity_ng
    ↓ input ng_reason (if quantity_ng > 0)
    ↓ if SEPARATING → 2 rows in work_order_outputs (e.g. E6-FG & E7-FG)
    ↓ WO status: COMPLETED
    ↓ AUTO generate product_lots (source: PRODUCED)
    ↓ AUTO print label

If quantity_repair > 0 → triggers Repair flow (see section 7)

Check output category:
    SINGLE_PARTS → goes to LINE_STORE (see section 8)
    FINISH_GOODS → goes to PC_STORE (see section 9)
```

---

### 5. Work Order Welding/Assembly (SINGLE_PARTS → FINISH_GOODS)
```
Planner creates WO Welding
    ↓ type: WELDING
    ↓ select product or group (if separating)
    ↓ input quantity & scheduled_date
    ↓ status: DRAFT
    ↓ AUTO generate work_order_planned_lots
      (qty ÷ standard_packing → pre-generated lot numbers)
    ↓ AUTO print WO paper + planned labels

INVENTORY views WO → inputs issue from LINE_STORE
    ↓ work_order_issues status: DRAFT
INVENTORY confirms issue
    ↓ work_order_issues status: CONFIRMED
    ↓ WO status: IN_PROGRESS
    ↓ LINE_STORE stock decreases

Welding team works (no system update required — paper WO only)

DELIVERY receipts WO → scans planned labels → confirms
    ↓ AUTO generate product_lots (source: PRODUCED) from planned_lots
    ↓ WO status: COMPLETED
    ↓ stock enters PC_STORE (already matches standard_packing — no split needed)
```

---

### 6. Work Order Status Transitions
```
DRAFT → CONFIRMING → IN_PROGRESS → COMPLETED
  ↓
CANCELLED (only from DRAFT)
```

- **DRAFT** → WO created by planner
- **CONFIRMING** → Issue input by warehouse, awaiting confirmation
- **IN_PROGRESS** → Issue confirmed, material released
- **COMPLETED** → Achievement submitted / Welding receipted
- **CANCELLED** → Cancelled by planner before issue

---

### 7. Repair Flow (STAMPING)
```
quantity_repair from work_order_outputs → AUTO create repair (status: PENDING)

STAMPING views repair queue
    ↓ update status: IN_REPAIR

STAMPING completes repair → inputs:
    ↓ shift (A / B / C)
    ↓ quantity_ok  → AUTO generate product_lots (source: PRODUCED) + print label
    ↓ quantity_ng  → scrapped, record ng_reason
    ↓ status: COMPLETED

Check output category:
    SINGLE_PARTS → goes to LINE_STORE
    FINISH_GOODS → goes to PC_STORE
```

---

### 8. LINE_STORE (INVENTORY)
```
SINGLE_PARTS arrive from Stamping
    ↓
INVENTORY scans label
    ↓ inventories status: PENDING
INVENTORY confirms
    ↓ inventories status: ACTIVE
    ↓ LINE_STORE stock increases

Waiting for Welding WO from planner...
    ↓ issued to WO Welding
    ↓ inventories status: ISSUED
    ↓ LINE_STORE stock decreases
```

---

### 9. PC_STORE (DELIVERY)
```
Stock enters PC_STORE from two sources:
    A. Direct from Stamping (FINISH_GOODS)
    B. From Welding WO receipt (already matches std packing)

DELIVERY scans label
    ↓ inventories status: PENDING
DELIVERY confirms
    ↓ inventories status: ACTIVE
    ↓ PC_STORE stock increases

--- SOURCE A ONLY (direct from stamping) ---
DELIVERY splits label:
    LBL-010326-01 (qty: 510, is_active: 0) ← voided, kept as history
        ↓ split into (based on standard_packing)
    LBL-010326-01-S1 (qty: 102, parent_lot_id → original)
    LBL-010326-01-S2 (qty: 102, parent_lot_id → original)
    LBL-010326-01-S3 (qty: 102, parent_lot_id → original)
    LBL-010326-01-S4 (qty: 102, parent_lot_id → original)
    LBL-010326-01-S5 (qty: 102, parent_lot_id → original)
    ↓ AUTO print new split labels

--- SOURCE B (from welding) ---
No split needed — already matches standard_packing from WO creation.
```

---

### 10. Shipment (DELIVERY)
```
DELIVERY creates new shipment
    ↓ shipment_number, status: DRAFT

DELIVERY adds lots to shipment
    ↓ scan / select product_lots from PC_STORE
    ↓ insert into shipment_items
    ↓ inventories status: SHIPPED

DELIVERY confirms shipment
    ↓ status: CONFIRMED

DELIVERY dispatches
    ↓ status: SHIPPED
    ↓ shipped_at filled
```

---

## Full System Diagram

```
SUPPLIER
    ↓ [MPC] receive
product_lots (PURCHASED)
    ↓ [MPC] issue
WO BLANKING
    ↓ [STAMPING] achievement
product_lots BLANKING (PRODUCED)
    ↓ [MPC] issue
WO STAMPING
    ↓ [STAMPING] achievement
    ├── SINGLE_PARTS ──→ LINE_STORE
    │       ↓ [INVENTORY] issue
    │   WO WELDING ←── planned_lots (pre-generated)
    │       ↓ [DELIVERY] receipt
    │   PC_STORE (std packing, no split needed)
    │       ↓
    └── FINISH_GOODS ──→ PC_STORE
            ↓ [DELIVERY] split label (to match std packing)
        PC_STORE (split lots)
            ↓ [DELIVERY] shipment
        SHIPPED

REPAIR (triggered when quantity_repair > 0):
    work_order_outputs
        ↓ AUTO create repair (PENDING)
    [STAMPING] processes repair
        ↓ quantity_ok → product_lots → LINE_STORE or PC_STORE
        ↓ quantity_ng → scrapped
```

---

## Status Reference

### Work Order
`DRAFT` → `CONFIRMING` → `IN_PROGRESS` → `COMPLETED` | `CANCELLED`

### Work Order Issues
`DRAFT` → `CONFIRMED`

### Repair
`PENDING` → `IN_REPAIR` → `COMPLETED`

### Inventory
`PENDING` → `ACTIVE` → `ISSUED` *(LINE_STORE only)*
`PENDING` → `ACTIVE` → `SHIPPED` *(PC_STORE only)*

### Shipment
`DRAFT` → `CONFIRMED` → `SHIPPED`

---

## Key Business Rules

1. **Issue is one-time only** — a WO can only have one issue batch. MPC/INVENTORY inputs the issue in DRAFT first, then confirms.
2. **Separating WOs** always reference a `group_id`, never a single `product_id`.
3. **Standard packing** is stored in `products.meta_data.standard_packing` (FINISH_GOODS only).
4. **Label split** only applies to FINISH_GOODS coming directly from Stamping. Welding outputs are already pre-split at WO creation time.
5. **Split labels** set `parent_lot_id` to the original lot and `is_active = 0` on the parent — kept for full traceability.
6. **Welding WO** pre-generates `work_order_planned_lots` at creation (qty ÷ standard_packing). Welding team only works from paper — no system update needed until DELIVERY receipts the WO.
7. **Repair lots** follow the same routing as normal output — SINGLE_PARTS → LINE_STORE, FINISH_GOODS → PC_STORE.
8. **MPC** handles Blanking & Stamping WO issues. **INVENTORY** handles Welding WO issues.
9. **product_lots** is the single source of truth for all stock — whether PURCHASED from supplier or PRODUCED from any WO.
10. **Sessions** are managed via `sessions` table (compatible with Lucia Auth).

---

## TODO

### Phase 1 — Foundation
- [x] Setup SvelteKit project with TypeScript
- [x] Setup DrizzleORM + PostgreSQL connection
- [ ] Run migrations from schema (currently using db:push only — migrate to versioned migrations)
- [x] Run seed.ts for initial data
- [x] Setup Lucia Auth (login, session, logout)
- [x] Setup auth guard in `+layout.server.ts` for `(app)` routes
- [x] Setup permission check middleware/helper

### Phase 2 — Master Data (ADMIN)
- [x] Products list page (with filter by category)
- [x] Create / edit product form
- [x] Product groups list & create
- [x] Bill of Materials list & create (per product — embedded in product detail)
- [ ] Bill of Materials dedicated page (`/admin/bom`) — list all BOM entries, filter by product, add/edit/delete
- [x] Users list & create (with role & permissions)
- [ ] Fix: `any` cast on meta_data in `admin/products/[id]/+page.server.ts`

### Phase 3 — MPC Flow
- [x] Receive material page (create product_lots - PURCHASED)
- [ ] Print label after receive
- [x] View Work Orders list (Blanking & Stamping)
- [x] Issue material to WO (create work_order_issues - DRAFT)
- [x] Confirm issue (CONFIRMED → WO IN_PROGRESS)

### Phase 4 — Planner Flow
- [x] Create WO Blanking (single & separating)
- [x] Create WO Stamping (single & separating)
- [x] Create WO Welding (auto-generate planned lots)
- [x] Work Orders list with status filter
- [x] Cancel WO (DRAFT only)

### Phase 5 — Stamping Flow
- [x] View assigned WOs (IN_PROGRESS)
- [x] Submit achievement form (quantity_ok, quantity_repair, quantity_ng, shift)
- [x] Auto-generate product_lots on submit
- [ ] Print label on WO completion
- [x] Repair queue list
- [x] Submit repair result (quantity_ok, quantity_ng, shift)

### Phase 6 — Inventory / Line Store Flow
- [x] Scan label → create inventory (LINE_STORE, PENDING)
- [x] Confirm scan → ACTIVE
- [x] View WO Welding list
- [x] Issue materials to WO Welding

### Phase 7 — Delivery / PC Store Flow
- [x] Scan label → create inventory (PC_STORE, PENDING)
- [x] Confirm scan → ACTIVE
- [x] Receipt WO Welding → auto-generate product_lots from planned_lots
- [x] Split label for FINISH_GOODS from Stamping
- [x] Create shipment
- [x] Add lots to shipment
- [x] Confirm & ship

### Phase 8 — Reports & Traceability
- [ ] Stock summary per product (by store)
- [ ] Lot traceability (trace from FG back to COIL)
- [ ] WO history per product
- [ ] NG / repair summary report
- [ ] Shipment history

### Phase 9 — Print / Label Integration
- [ ] Print label after material receive (Phase 3)
- [ ] Print label on WO completion — Blanking (Phase 5)
- [ ] Print label on WO completion — Stamping (Phase 5)
- [ ] Print WO paper + planned labels for Welding (Phase 4)
- [ ] Print split labels after delivery split (Phase 7)