import {
	pgTable,
	serial,
	integer,
	text,
	jsonb,
	date,
	pgEnum,
	index,
	boolean
} from 'drizzle-orm/pg-core';
import type { AnyPgColumn } from 'drizzle-orm/pg-core';

// Enums
export const categoryEnum = pgEnum('category', [
	'RAW_MATERIALS_COIL',
	'RAW_MATERIALS_BLANKING',
	'RAW_MATERIALS_BLANKING_SEPARATING',
	'RAW_MATERIALS_SHEET',
	'RAW_MATERIALS_SHEET_SEPARATING',
	'STANDARD_PARTS',
	'SINGLE_PARTS',
	'FINISH_GOODS'
]);

export const workOrderTypeEnum = pgEnum('work_order_type', ['BLANKING', 'STAMPING', 'WELDING']);

export const workOrderStatusEnum = pgEnum('work_order_status', [
	'DRAFT',
	'CONFIRMING',
	'IN_PROGRESS',
	'COMPLETED',
	'CANCELLED'
]);

export const issueStatusEnum = pgEnum('issue_status', ['DRAFT', 'CONFIRMED']);

export const lotSourceEnum = pgEnum('lot_source', ['PURCHASED', 'PRODUCED']);

export const repairStatusEnum = pgEnum('repair_status', ['PENDING', 'IN_REPAIR', 'COMPLETED']);

export const shiftEnum = pgEnum('shift', ['A', 'B', 'C']);

export const storeEnum = pgEnum('store', ['LINE_STORE', 'PC_STORE']);

export const inventoryStatusEnum = pgEnum('inventory_status', [
	'PENDING',
	'ACTIVE',
	'ISSUED',
	'SHIPPED'
]);

export const shipmentStatusEnum = pgEnum('shipment_status', ['DRAFT', 'CONFIRMED', 'SHIPPED']);

// Tables
export const users = pgTable('users', {
	id: serial('id').primaryKey(),
	name: text('name').notNull(),
	email: text('email').notNull().unique(),
	hashed_password: text('hashed_password').notNull(),
	role: text('role').notNull(), // ADMIN, PLANNER, STAMPING, MPC, INVENTORY, DELIVERY
	permissions: jsonb('permissions').notNull()
	// { "permissions": ["work_orders:create", "work_orders:read", ...] }
	// { "permissions": ["*"] } untuk ADMIN
});

export const product_groups = pgTable('product_groups', {
	id: serial('id').primaryKey(),
	name: text('name').notNull()
});

export const products = pgTable(
	'products',
	{
		id: serial('id').primaryKey(),
		code: text('code').notNull(),
		category: categoryEnum('category').notNull(),
		group_id: integer('group_id').references(() => product_groups.id),
		meta_data: jsonb('meta_data').notNull().$type<Record<string, string | number | undefined>>()
	},
	(table) => ({
		codeIdx: index('idx_products_code').on(table.code),
		categoryIdx: index('idx_products_category').on(table.category)
	})
);

export const bill_of_materials = pgTable('bill_of_materials', {
	id: serial('id').primaryKey(),
	product_id: integer('product_id').references(() => products.id),
	component_product_id: integer('component_product_id').references(() => products.id),
	quantity: integer('quantity').notNull()
});

export const work_orders = pgTable(
	'work_orders',
	{
		id: serial('id').primaryKey(),
		wo_number: text('wo_number').notNull().unique(),
		type: workOrderTypeEnum('type').notNull(),
		product_id: integer('product_id').references(() => products.id),
		group_id: integer('group_id').references(() => product_groups.id),
		quantity: integer('quantity').notNull(),
		status: workOrderStatusEnum('status').notNull().default('DRAFT'),
		created_by: integer('created_by').references(() => users.id),
		scheduled_date: date('scheduled_date').notNull(),
		created_at: date('created_at').notNull()
	},
	(table) => ({
		statusIdx: index('idx_work_orders_status').on(table.status),
		scheduledDateIdx: index('idx_work_orders_scheduled_date').on(table.scheduled_date),
		typeIdx: index('idx_work_orders_type').on(table.type)
	})
);

export const work_order_planned_lots = pgTable('work_order_planned_lots', {
	id: serial('id').primaryKey(),
	work_order_id: integer('work_order_id').references(() => work_orders.id),
	product_id: integer('product_id').references(() => products.id),
	lot_number: text('lot_number').notNull(),
	quantity: integer('quantity').notNull(),
	is_printed: boolean('is_printed').notNull().default(false),
	printed_at: date('printed_at'),
	printed_by: integer('printed_by').references(() => users.id)
});

// work_order_outputs harus di atas product_lots karena product_lots references ke sini
export const work_order_outputs = pgTable(
	'work_order_outputs',
	{
		id: serial('id').primaryKey(),
		work_order_id: integer('work_order_id').references(() => work_orders.id),
		product_id: integer('product_id').references(() => products.id),
		shift: shiftEnum('shift').notNull(),
		quantity_ok: integer('quantity_ok').notNull(),
		quantity_repair: integer('quantity_repair').notNull(),
		quantity_ng: integer('quantity_ng').notNull(),
		ng_reason: text('ng_reason'),
		lot_number: text('lot_number').notNull(),
		recorded_by: integer('recorded_by').references(() => users.id),
		recorded_at: date('recorded_at').notNull()
	},
	(table) => ({
		workOrderIdIdx: index('idx_work_order_outputs_work_order_id').on(table.work_order_id),
		lotNumberIdx: index('idx_work_order_outputs_lot_number').on(table.lot_number)
	})
);

export const product_lots = pgTable(
	'product_lots',
	{
		id: serial('id').primaryKey(),
		product_id: integer('product_id').references(() => products.id),
		lot_number: text('lot_number').notNull(),
		supplier_lot_number: text('supplier_lot_number'),
		supplier: text('supplier'),
		quantity: integer('quantity').notNull(),
		source: lotSourceEnum('source').notNull(),
		received_date: date('received_date').notNull(),
		parent_lot_id: integer('parent_lot_id').references((): AnyPgColumn => product_lots.id),
		is_active: integer('is_active').notNull().default(1),
		work_order_output_id: integer('work_order_output_id').references(() => work_order_outputs.id)
	},
	(table) => ({
		lotNumberIdx: index('idx_product_lots_lot_number').on(table.lot_number),
		productIdIdx: index('idx_product_lots_product_id').on(table.product_id),
		isActiveIdx: index('idx_product_lots_is_active').on(table.is_active)
	})
);

export const work_order_issues = pgTable(
	'work_order_issues',
	{
		id: serial('id').primaryKey(),
		work_order_id: integer('work_order_id').references(() => work_orders.id),
		product_lot_id: integer('product_lot_id').references(() => product_lots.id),
		quantity: integer('quantity').notNull(),
		status: issueStatusEnum('status').notNull().default('DRAFT'),
		issued_by: integer('issued_by').references(() => users.id),
		issued_at: date('issued_at').notNull(),
		confirmed_by: integer('confirmed_by').references(() => users.id),
		confirmed_at: date('confirmed_at')
	},
	(table) => ({
		workOrderIdIdx: index('idx_work_order_issues_work_order_id').on(table.work_order_id),
		statusIdx: index('idx_work_order_issues_status').on(table.status)
	})
);

export const repairs = pgTable('repairs', {
	id: serial('id').primaryKey(),
	work_order_output_id: integer('work_order_output_id').references(() => work_order_outputs.id),
	shift: shiftEnum('shift').notNull(),
	quantity_in: integer('quantity_in').notNull(),
	quantity_ok: integer('quantity_ok'), // nullable, diisi setelah selesai → jadi stock
	quantity_ng: integer('quantity_ng'), // nullable, diisi setelah selesai → scrap
	ng_reason: text('ng_reason'), // nullable
	status: repairStatusEnum('status').notNull().default('PENDING'),
	recorded_by: integer('recorded_by').references(() => users.id),
	recorded_at: date('recorded_at') // nullable
});

export const inventories = pgTable(
	'inventories',
	{
		id: serial('id').primaryKey(),
		product_lot_id: integer('product_lot_id').references(() => product_lots.id),
		store: storeEnum('store').notNull(),
		quantity: integer('quantity').notNull(),
		status: inventoryStatusEnum('status').notNull().default('PENDING'),
		scanned_by: integer('scanned_by').references(() => users.id),
		scanned_at: date('scanned_at').notNull(),
		confirmed_by: integer('confirmed_by').references(() => users.id),
		confirmed_at: date('confirmed_at')
	},
	(table) => ({
		storeIdx: index('idx_inventories_store').on(table.store),
		statusIdx: index('idx_inventories_status').on(table.status)
	})
);

export const shipments = pgTable('shipments', {
	id: serial('id').primaryKey(),
	shipment_number: text('shipment_number').notNull().unique(),
	status: shipmentStatusEnum('status').notNull().default('DRAFT'),
	created_by: integer('created_by').references(() => users.id),
	created_at: date('created_at').notNull(),
	shipped_at: date('shipped_at') // nullable, diisi saat SHIPPED
});

export const shipment_items = pgTable('shipment_items', {
	id: serial('id').primaryKey(),
	shipment_id: integer('shipment_id').references(() => shipments.id),
	product_lot_id: integer('product_lot_id').references(() => product_lots.id),
	quantity: integer('quantity').notNull()
});

export const sessions = pgTable('sessions', {
	id: text('id').primaryKey(),
	user_id: integer('user_id')
		.references(() => users.id)
		.notNull(),
	expires_at: text('expires_at').notNull()
});
