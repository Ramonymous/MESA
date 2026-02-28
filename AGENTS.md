# MESA — Project Reference

## Material Categories — Complete Reference

Understanding the categories is critical. Every decision in the system (routing, WO creation, stock management) depends on this.

### Raw Materials

| Category | Can be Purchased? | Can be Produced? | How Produced | Goes Into |
|----------|:-----------------:|:----------------:|--------------|-----------|
| `RAW_MATERIALS_COIL` | ✅ Yes | ❌ No | — | WO BLANKING |
| `RAW_MATERIALS_BLANKING` | ✅ Yes | ✅ Yes | WO BLANKING (from COIL) | WO STAMPING |
| `RAW_MATERIALS_BLANKING_SEPARATING` | ✅ Yes | ✅ Yes | WO BLANKING (from COIL) | WO STAMPING (separating) |
| `RAW_MATERIALS_SHEET` | ✅ Yes | ❌ No | — | WO STAMPING |
| `RAW_MATERIALS_SHEET_SEPARATING` | ✅ Yes | ❌ No | — | WO STAMPING (separating) |
| `STANDARD_PARTS` | ✅ Yes | ❌ No | — | WO WELDING (as component) |

### Processed Materials

| Category | Produced By | Goes Into |
|----------|-------------|-----------|
| `SINGLE_PARTS` | WO STAMPING | LINE_STORE → WO WELDING |
| `FINISH_GOODS` | WO STAMPING or WO WELDING | PC_STORE → Shipment |

### Key Clarification — BLANKING Categories

```
BLANKING materials have TWO possible origins:

1. Purchased directly from supplier (source: PURCHASED)
   Supplier delivers pre-cut blanking sheets → MPC receives them directly

2. Produced in-house from COIL (source: PRODUCED)
   COIL → WO BLANKING → BLANKING material

Both end up as product_lots and are treated identically downstream.
The system does NOT differentiate between purchased vs produced blanking
when issuing to WO STAMPING.

Same rule applies to BLANKING_SEPARATING.
```

### Separating vs Non-Separating

```
Non-Separating: 1 WO → 1 product output
  Example: COIL → WO BLANKING → 767E6-BL (one product)

Separating: 1 WO → 2+ product outputs simultaneously
  Example: COIL → WO BLANKING → 767E6/E7-BL group → 767E6-BL + 767E7-BL (two products)
  Example: 75658/59-RM (sheet) → WO STAMPING → 75658-FG + 75659-FG (two products)

When separating:
  - Planner selects a product_group, not individual products
  - work_order_outputs creates one row per product in the group
  - Each output gets its own product_lot
```

---

## Production Flow — Full Reference

```
[SUPPLIER]
    │
    ├── COIL ──────────────────────────────────┐
    │                                          │
    ├── BLANKING (purchased) ──────────────────┤
    │                                          ▼
    ├── BLANKING_SEPARATING (purchased) ──► WO STAMPING
    │                                          ▲
    ├── SHEET ─────────────────────────────────┤
    │                                          │
    ├── SHEET_SEPARATING ──────────────────────┤
    │                                          │
    └── STANDARD_PARTS ──────────────┐         │
                                     │         │
[WO BLANKING]                        │         │
  COIL → BLANKING                    │         │
  COIL → BLANKING_SEPARATING         │         │
                                     │         │
[WO STAMPING]                        │         │
  BLANKING/SHEET → SINGLE_PARTS ─────────► LINE_STORE
  BLANKING/SHEET → FINISH_GOODS ──────────────────────────────► PC_STORE
                                     │
[WO WELDING]                         │
  SINGLE_PARTS + STANDARD_PARTS ─────┘
  → FINISH_GOODS ──────────────────────────────────────────► PC_STORE

[PC_STORE]
  From Stamping → needs SPLIT if qty > standard_packing
  From Welding  → already split (planned lots pre-generated at WO creation)
  → SHIPMENT
```

---

## Project Structure

```
mesa/
├── src/
│   ├── app.d.ts                        # TypeScript global types (App.Locals, App.PageData)
│   ├── app.html                        # Root HTML shell
│   ├── hooks.server.ts                 # Runs on every server request — validates session cookie,
│   │                                   # populates locals.user
│   │
│   ├── lib/
│   │   ├── index.ts                    # Re-exports from $lib (currently minimal)
│   │   ├── utils.ts                    # Shared utilities (cn() for Tailwind class merging, etc.)
│   │   │
│   │   ├── components/
│   │   │   ├── app-sidebar.svelte      # Main navigation sidebar — role-based menu items,
│   │   │   │                           # shows different links per user role
│   │   │   ├── page-header.svelte      # Breadcrumb header used at top of every page
│   │   │   ├── search-form.svelte      # Reusable search input component
│   │   │   ├── status-badge.svelte     # Color-coded badge for statuses (DRAFT, IN_PROGRESS,
│   │   │   │                           # COMPLETED, etc.) and product categories
│   │   │   ├── version-switcher.svelte # UI component in sidebar footer
│   │   │   │
│   │   │   └── ui/                     # shadcn-svelte components (DO NOT EDIT MANUALLY)
│   │   │       ├── breadcrumb/         # Breadcrumb navigation primitives
│   │   │       ├── button/             # Button variants (default, outline, destructive, ghost)
│   │   │       ├── button-group/       # Grouped button strip
│   │   │       ├── calendar/           # Date picker calendar
│   │   │       ├── checkbox/           # Checkbox input
│   │   │       ├── collapsible/        # Expand/collapse panel
│   │   │       ├── data-table/         # TanStack Table wrapper for complex tables
│   │   │       ├── dialog/             # Modal dialog (centered overlay)
│   │   │       ├── dropdown-menu/      # Dropdown with items, used in table row actions
│   │   │       ├── empty/              # Empty state display (no data yet)
│   │   │       ├── input/              # Text/number input field
│   │   │       ├── kbd/                # Keyboard shortcut display
│   │   │       ├── label/              # Form label
│   │   │       ├── pagination/         # Page navigation for long lists
│   │   │       ├── popover/            # Floating popover panel
│   │   │       ├── progress/           # Progress bar
│   │   │       ├── range-calendar/     # Date range picker
│   │   │       ├── separator/          # Horizontal/vertical divider line
│   │   │       ├── sheet/              # Slide-in panel from edge (used for create/edit forms)
│   │   │       ├── sidebar/            # Sidebar layout primitives
│   │   │       ├── skeleton/           # Loading placeholder
│   │   │       ├── sonner/             # Toast notifications (<Toaster /> in layout)
│   │   │       ├── table/              # Basic HTML table with styling
│   │   │       ├── textarea/           # Multiline text input
│   │   │       └── tooltip/            # Hover tooltip
│   │   │
│   │   ├── hooks/
│   │   │   └── is-mobile.svelte.ts     # Reactive hook — detects if viewport is mobile
│   │   │
│   │   └── server/                     # SERVER-ONLY — never import from client code
│   │       ├── auth.ts                 # requireRole() — checks locals.user role,
│   │       │                           # throws error(403) if unauthorized
│   │       └── db/
│   │           ├── index.ts            # Drizzle DB client instance (postgres connection)
│   │           ├── schema.ts           # ALL table definitions + enums — single source of truth
│   │           └── seed.ts             # Initial data for development (users, products, BOM,
│   │                                   # sample lots, WOs, inventory, shipment)
│   │
│   └── routes/
│       ├── +layout.svelte              # Root layout — imports global CSS only
│       ├── layout.css                  # Global CSS (Tailwind base + shadcn CSS variables)
│       │
│       ├── login/
│       │   ├── +page.server.ts         # Form action: verify email+password, create session cookie
│       │   └── +page.svelte            # Login form UI
│       │
│       ├── logout/
│       │   └── +page.server.ts         # Action: delete session, clear cookie, redirect to /login
│       │
│       └── (app)/                      # Route group — all protected pages (requires login)
│           ├── +layout.server.ts       # Auth guard — redirects to /login if no session
│           ├── +layout.svelte          # App shell — sidebar + main content area + Toaster
│           ├── +page.server.ts         # Dashboard — role-based metrics and stats
│           ├── +page.svelte            # Dashboard UI — stat cards per role
│           │
│           ├── admin/                  # ADMIN role only
│           │   │
│           │   ├── products/
│           │   │   ├── +page.server.ts # Load all products; actions: create, update, delete
│           │   │   ├── +page.svelte    # Product list + create/edit form (Sheet modal)
│           │   │   │                   # Dynamic meta_data fields per category
│           │   │   └── [id]/
│           │   │       ├── +page.server.ts  # Load single product; actions: updateProduct,
│           │   │       │                    # addBOM, removeBOM
│           │   │       └── +page.svelte     # Product detail + embedded BOM table
│           │   │
│           │   ├── product-groups/
│           │   │   ├── +page.server.ts # Load all groups; actions: create, update, delete
│           │   │   │                   # Delete checks if any product references the group
│           │   │   └── +page.svelte    # Groups list + Sheet modal for create/edit
│           │   │
│           │   ├── bom/
│           │   │   ├── +page.server.ts # Load all BOM entries across all products;
│           │   │   │                   # actions: create, update, delete
│           │   │   └── +page.svelte    # BOM list with product filter + Sheet modal
│           │   │
│           │   └── users/
│           │       ├── +page.server.ts # Load all users; actions: create, update, delete
│           │       │                   # Hashes password, prevents self-delete
│           │       └── +page.svelte    # Users list + Sheet modal; password optional on edit
│           │
│           ├── mpc/                    # MPC role (+ ADMIN)
│           │   │
│           │   ├── receive/
│           │   │   ├── +page.server.ts # Load: purchased lots history + available raw material
│           │   │   │                   # products (all RAW_MATERIALS_* + STANDARD_PARTS)
│           │   │   │                   # Action: receive — accepts date, supplier, multiple items
│           │   │   │                   # Auto-generates lot_number: LOT-{CODE}-{DDMMYY}-{SEQ}
│           │   │   │                   # supplier_lot_number is REQUIRED
│           │   │   └── +page.svelte    # Two-section layout:
│           │   │                       # Section 1: date + supplier header
│           │   │                       # Section 2: dynamic table (add/remove rows)
│           │   │                       # Below: received lots history table
│           │   │
│           │   └── issues/
│           │       ├── +page.server.ts # Load: BLANKING + STAMPING work orders
│           │       │                   # (status: DRAFT or IN_PROGRESS)
│           │       └── +page.svelte    # WO list with status filter → links to [woId]
│           │           │
│           │           └── [woId]/
│           │               ├── +page.server.ts  # Load: WO detail + available lots to issue
│           │               │                    # Actions: addIssue, removeIssue, confirmIssue
│           │               │                    # confirmIssue: sets issue CONFIRMED,
│           │               │                    # WO status → IN_PROGRESS, decreases stock
│           │               └── +page.svelte     # Two-column: available lots | issued lots
│           │                                    # Confirm button triggers WO to start
│           │
│           ├── planner/                # PLANNER role (+ ADMIN)
│           │   │
│           │   └── work-orders/
│           │       ├── +page.server.ts # Load: all WOs with joins; action: cancel (DRAFT only)
│           │       ├── +page.svelte    # WO list with status filter buttons
│           │       │
│           │       ├── new/
│           │       │   ├── +page.server.ts  # Load: all products + groups
│           │       │   │                    # Action: create WO
│           │       │   │                    # Auto-generates WO number: WO-YYMMDD-###
│           │       │   │                    # For WELDING: auto-generates work_order_planned_lots
│           │       │   │                    # (qty ÷ standard_packing = N planned labels)
│           │       │   └── +page.svelte     # Two-section form:
│           │       │                        # Section 1: type + single/separating toggle
│           │       │                        #   → single: product select
│           │       │                        #   → separating: group select
│           │       │                        # Section 2: qty + scheduled date
│           │       │                        # WELDING: shows planned lot count preview
│           │       │
│           │       └── [id]/
│           │           ├── +page.server.ts  # Load: WO detail + issues + outputs
│           │           └── +page.svelte     # Read-only WO detail, achievement summary
│           │
│           ├── stamping/               # STAMPING role (+ ADMIN)
│           │   │
│           │   ├── work-orders/
│           │   │   ├── +page.server.ts # Load: BLANKING + STAMPING WOs (IN_PROGRESS only)
│           │   │   └── +page.svelte    # WO list → links to [id]
│           │   │   │
│           │   │   └── [id]/
│           │   │       ├── +page.server.ts  # Load: WO detail
│           │   │       │                    # Action: submitAchievement
│           │   │       │                    #   - Inserts work_order_outputs row(s)
│           │   │       │                    #   - If separating: one row per product in group
│           │   │       │                    #   - Auto-generates product_lots (source: PRODUCED)
│           │   │       │                    #   - If qty_repair > 0: auto-creates repair record
│           │   │       │                    #   - WO status → COMPLETED
│           │   │       └── +page.svelte     # Achievement form: shift + qty_ok/repair/ng
│           │   │                            # Output history table below
│           │   │
│           │   └── repairs/
│           │       ├── +page.server.ts # Load: all repairs; action: startRepair (PENDING→IN_REPAIR)
│           │       └── +page.svelte    # Repair queue with status filter
│           │           │
│           │           └── [id]/
│           │               ├── +page.server.ts  # Load: repair detail
│           │               │                    # Action: completeRepair
│           │               │                    #   - Validates qty_ok + qty_ng = qty_in
│           │               │                    #   - qty_ok: generates product_lot (RPR-* number)
│           │               │                    #   - qty_ng: scrap (no lot)
│           │               │                    #   - status → COMPLETED
│           │               └── +page.svelte     # Conditional form (hidden if not IN_REPAIR)
│           │
│           ├── inventory/              # INVENTORY role (+ ADMIN)
│           │   │
│           │   ├── scan/
│           │   │   ├── +page.server.ts # Actions: scan (creates inventory PENDING in LINE_STORE),
│           │   │   │                   # confirmReceipt (PENDING → ACTIVE)
│           │   │   │                   # Checks: duplicate scan, wrong category (must be SINGLE_PARTS)
│           │   │   └── +page.svelte    # Auto-focus scan input, pending items table below
│           │   │
│           │   ├── store/
│           │   │   ├── +page.server.ts # Load: ACTIVE lots in LINE_STORE
│           │   │   └── +page.svelte    # Read-only stock table
│           │   │
│           │   └── issues/
│           │       ├── +page.server.ts # Load: WELDING WOs (DRAFT + IN_PROGRESS)
│           │       └── +page.svelte    # WO list → links to [woId]
│           │           │
│           │           └── [woId]/
│           │               ├── +page.server.ts  # Actions: addIssue, removeIssue, confirmIssue
│           │               │                    # confirmIssue: inventory status → ISSUED,
│           │               │                    # WO status → IN_PROGRESS
│           │               └── +page.svelte     # Two-column: LINE_STORE lots | issued lots
│           │
│           └── delivery/               # DELIVERY role (+ ADMIN)
│               │
│               ├── store/
│               │   ├── +page.server.ts # Load: PC_STORE lots (PENDING + ACTIVE)
│               │   │                   # Action: confirmReceipt (PENDING → ACTIVE)
│               │   │                   # Also handles receipt of WELDING WO outputs:
│               │   │                   # scans planned labels → generates product_lots
│               │   │                   # → WO status COMPLETED
│               │   └── +page.svelte    # Two sections: pending (needs confirm) | active stock
│               │
│               ├── split/
│               │   ├── +page.server.ts # Load: ACTIVE FINISH_GOODS lots in PC_STORE
│               │   │                   # where qty > standard_packing (needs splitting)
│               │   └── +page.svelte    # Table showing lot | qty | std_packing | action
│               │       │
│               │       └── [lotId]/
│               │           ├── +page.server.ts  # Load: lot detail + split preview calculation
│               │           │                    # Action: confirmSplit
│               │           │                    #   - Parent lot: is_active → 0 (voided, kept)
│               │           │                    #   - Creates child lots: suffix -S01, -S02, etc.
│               │           │                    #   - Each child: parent_lot_id = parent.id
│               │           │                    #   - Redirects to /delivery/split on success
│               │           └── +page.svelte     # Preview table of splits + confirm button
│               │
│               └── shipments/
│                   ├── +page.server.ts # Load: all shipments; action: create
│                   │                   # Auto-generates SHP-YYMMDD-### number
│                   │                   # Redirects to new shipment [id] on create
│                   └── +page.svelte    # Shipments list with status filter
│                       │
│                       └── [id]/
│                           ├── +page.server.ts  # Load: shipment detail + available PC_STORE lots
│                           │                    # Actions: addItem, removeItem, confirm, ship
│                           │                    # ship: sets shipped_at, inventory → SHIPPED
│                           └── +page.svelte     # State-dependent UI:
│                                                # DRAFT: add/remove lots, confirm button
│                                                # CONFIRMED: ship button
│                                                # SHIPPED: read-only view
```

---

## Database Schema — Table Reference

```
products
  Master list of all materials and products.
  meta_data JSONB varies by category (see Material Categories section).
  group_id → product_groups (for separating products: FG and BLANKING_SEPARATING)

product_groups
  Groups separating products together.
  Example: "767E6/E7" group contains 767E6-FG and 767E7-FG.
  When planner selects a group for a WO, the system processes all products in that group.

bill_of_materials
  Defines what components are needed to make a product.
  product_id → the finished product
  component_product_id → what's needed to make it
  quantity → how many units of component per unit of product

product_lots
  THE SINGLE SOURCE OF TRUTH for all stock movements.
  Every unit of material in the system has a lot record here.
  source: PURCHASED (from supplier) or PRODUCED (from any WO or repair)
  parent_lot_id → self-reference for split label traceability
  is_active: 1 = live stock, 0 = voided (parent of a split)

work_orders
  All production orders regardless of type (BLANKING, STAMPING, WELDING).
  Either product_id OR group_id is set — never both.
  Status flow: DRAFT → CONFIRMING → IN_PROGRESS → COMPLETED | CANCELLED

work_order_issues
  Materials issued to a WO (input side).
  Links a product_lot to a work_order.
  Status: DRAFT (entered) → CONFIRMED (approved, stock deducted)

work_order_outputs
  Achievement records — what was actually produced.
  One row per shift submission. For separating WOs: one row per product per shift.
  Links to product_lots via work_order_output_id on the lot.

work_order_planned_lots
  Pre-generated output labels for WELDING WOs.
  Created at WO creation time (qty ÷ standard_packing).
  Used by DELIVERY to receipt the WO — scans these labels to confirm production.

repairs
  Auto-created when work_order_outputs.quantity_repair > 0.
  Status: PENDING → IN_REPAIR → COMPLETED
  On complete: qty_ok → new product_lot, qty_ng → scrapped.

inventories
  Tracks physical location and status of lots in stores.
  store: LINE_STORE (for SINGLE_PARTS) or PC_STORE (for FINISH_GOODS)
  Status: PENDING (scanned) → ACTIVE (confirmed) → ISSUED (to WO) | SHIPPED

shipments
  Outbound delivery records.
  Status: DRAFT → CONFIRMED → SHIPPED

shipment_items
  Line items within a shipment — links product_lots to a shipment.

sessions
  Lucia Auth session records — managed automatically by hooks.server.ts.
```

---

## Role → Route Access Map

| Route | ADMIN | PLANNER | MPC | STAMPING | INVENTORY | DELIVERY |
|-------|:-----:|:-------:|:---:|:--------:|:---------:|:--------:|
| `/admin/*` | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |
| `/mpc/*` | ✅ | ❌ | ✅ | ❌ | ❌ | ❌ |
| `/planner/*` | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ |
| `/stamping/*` | ✅ | ❌ | ❌ | ✅ | ❌ | ❌ |
| `/inventory/*` | ✅ | ❌ | ❌ | ❌ | ✅ | ❌ |
| `/delivery/*` | ✅ | ❌ | ❌ | ❌ | ❌ | ✅ |
| `/` (dashboard) | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |

---

## Lot Number Formats

| Type | Format | Example |
|------|--------|---------|
| Received material | `LOT-{CODE}-{DDMMYY}-{SEQ}` | `LOT-767RM-010326-001` |
| Produced (WO output) | `LOT-{CODE}-{DDMMYY}-{SEQ}` | `LOT-767E6FG-010326-001` |
| Repair output | `RPR-{CODE}-{DDMMYY}-{SEQ}` | `RPR-767E6FG-010326-001` |
| Welding planned | `LOT-{WO_NUMBER}-{SEQ}` | `LOT-WO-260301-001-001` |
| Split child | `{PARENT_LOT}-S{SEQ}` | `LOT-767E6FG-010326-001-S01` |
| Work order | `WO-{YYMMDD}-{SEQ}` | `WO-260301-001` |
| Shipment | `SHP-{YYMMDD}-{SEQ}` | `SHP-260301-001` |

---

## Common Patterns in Code

### Auth check in every +page.server.ts
```ts
import { requireRole } from '$lib/server/auth';

export const load: PageServerLoad = async ({ locals }) => {
  requireRole(locals, 'MPC', 'ADMIN');
  // ...
};
```

### Form action with validation
```ts
export const actions: Actions = {
  create: async ({ request, locals }) => {
    const user = requireRole(locals, 'PLANNER', 'ADMIN');
    const data = await request.formData();
    const name = String(data.get('name') ?? '').trim();

    if (!name) return fail(400, { error: 'Name is required' });

    await db.insert(table).values({ name, created_by: user.id });
    return { success: true };
  }
};
```

### Progressive enhancement in forms
```svelte
<form method="POST" action="?/create" use:enhance={() => {
  return async ({ result, update }) => {
    if (result.type === 'success') sheetOpen = false;
    await update();
  };
}}>
```

### Adding a new shadcn-svelte component
```bash
bunx shadcn-svelte@latest add {component-name}
```
Always check docs first: `https://shadcn-svelte.com/docs/components/{component-name}.md`

---

## What's Not Built Yet

| Item | Priority | Notes |
|------|----------|-------|
| Phase 8 — Reports | High | Stock summary, lot traceability, WO history, NG report, shipment history |
| Print / Label | Medium | All "AUTO print label" flows have no print implementation yet |
| Versioned migrations | Low | Currently using `db:push` only, no `drizzle/` migrations folder |
| Fix: meta_data `any` cast | Low | `admin/products/[id]/+page.server.ts` has a TypeScript `any` cast |