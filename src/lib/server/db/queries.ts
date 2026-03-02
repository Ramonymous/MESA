import { db } from '$lib/server/db/index';
import {
	product_lots,
	products,
	work_order_issues,
	inventories,
	work_orders,
	product_groups,
	users,
	shipments,
	work_order_outputs,
	repairs,
	categoryEnum
} from '$lib/server/db/schema';
import { eq, and, like, desc, sql, or, type SQL, inArray, ne } from 'drizzle-orm';
import { productCache, productGroupCache } from './cache';

export type StoreType = 'LINE_STORE' | 'PC_STORE';
export type InventoryStatus = 'PENDING' | 'ACTIVE' | 'ISSUED' | 'SHIPPED';
export type LotSource = 'PURCHASED' | 'PRODUCED';

export interface LotWithProduct {
	id: number;
	lot_number: string;
	product_id: number;
	product_code: string;
	product_category: string;
	quantity: number;
	available_qty?: number;
	received_date?: string | null;
	supplier?: string | null;
	supplier_lot_number?: string | null;
	source?: LotSource;
	meta_data?: Record<string, unknown>;
}

export interface WorkOrderWithDetails {
	id: number;
	wo_number: string;
	type: string;
	status: string;
	quantity: number;
	scheduled_date: string | null;
	created_at: string | null;
	product_id: number | null;
	product_code: string | null;
	group_id: number | null;
	group_name: string | null;
}

export interface InventoryWithLot {
	id: number;
	quantity: number;
	status: InventoryStatus;
	scanned_at: string | null;
	confirmed_at: string | null;
	lot_number: string;
	product_id: number;
	product_code: string;
	product_category: string;
	meta_data?: Record<string, unknown>;
	product_lot_id: number;
}

export interface UserInfo {
	id: number;
	name: string;
}

export interface IssuedQuantities {
	[lotId: number]: number;
}

export async function getLotsWithProducts(conditions: SQL[] = []): Promise<LotWithProduct[]> {
	const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

	return db
		.select({
			id: product_lots.id,
			lot_number: product_lots.lot_number,
			product_id: products.id,
			product_code: products.code,
			product_category: products.category,
			quantity: product_lots.quantity,
			received_date: product_lots.received_date,
			supplier: product_lots.supplier,
			supplier_lot_number: product_lots.supplier_lot_number,
			source: product_lots.source,
			meta_data: products.meta_data
		})
		.from(product_lots)
		.innerJoin(products, eq(product_lots.product_id, products.id))
		.where(whereClause)
		.orderBy(products.code, desc(product_lots.received_date)) as Promise<LotWithProduct[]>;
}

export async function getActiveLotsWithProducts(): Promise<LotWithProduct[]> {
	return getLotsWithProducts([eq(product_lots.is_active, 1)]);
}

export async function getWorkOrdersWithDetails(
	conditions: SQL[] = []
): Promise<WorkOrderWithDetails[]> {
	const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

	return db
		.select({
			id: work_orders.id,
			wo_number: work_orders.wo_number,
			type: work_orders.type,
			status: work_orders.status,
			quantity: work_orders.quantity,
			scheduled_date: work_orders.scheduled_date,
			created_at: work_orders.created_at,
			product_id: work_orders.product_id,
			product_code: products.code,
			group_id: work_orders.group_id,
			group_name: product_groups.name
		})
		.from(work_orders)
		.leftJoin(products, eq(work_orders.product_id, products.id))
		.leftJoin(product_groups, eq(work_orders.group_id, product_groups.id))
		.where(whereClause) as Promise<WorkOrderWithDetails[]>;
}

export async function getWorkOrdersByTypes(
	types: string[],
	excludeDraft: boolean = true
): Promise<WorkOrderWithDetails[]> {
	const conditions: SQL[] = [inArray(work_orders.type, types as any)];
	if (excludeDraft) {
		conditions.push(ne(work_orders.status, 'DRAFT'));
	}
	return getWorkOrdersWithDetails(conditions);
}

export async function getStoreInventories(
	store: StoreType,
	status?: InventoryStatus
): Promise<InventoryWithLot[]> {
	const conditions: SQL[] = [eq(inventories.store, store)];
	if (status) {
		conditions.push(eq(inventories.status, status));
	}

	return db
		.select({
			id: inventories.id,
			quantity: inventories.quantity,
			status: inventories.status,
			scanned_at: inventories.scanned_at,
			confirmed_at: inventories.confirmed_at,
			lot_number: product_lots.lot_number,
			product_id: products.id,
			product_code: products.code,
			product_category: products.category,
			meta_data: products.meta_data,
			product_lot_id: product_lots.id
		})
		.from(inventories)
		.innerJoin(product_lots, eq(inventories.product_lot_id, product_lots.id))
		.innerJoin(products, eq(product_lots.product_id, products.id))
		.where(and(...conditions)) as Promise<InventoryWithLot[]>;
}

export async function getActiveStoreInventories(store: StoreType): Promise<InventoryWithLot[]> {
	return getStoreInventories(store, 'ACTIVE');
}

export async function getIssuedQuantitiesByLot(): Promise<IssuedQuantities> {
	const issuedResults = await db
		.select({
			product_lot_id: work_order_issues.product_lot_id,
			total_issued: sql<number>`SUM(${work_order_issues.quantity})`
		})
		.from(work_order_issues)
		.where(eq(work_order_issues.status, 'CONFIRMED'))
		.groupBy(work_order_issues.product_lot_id);

	const issuedQuantities: IssuedQuantities = {};
	for (const r of issuedResults) {
		issuedQuantities[r.product_lot_id as number] = Number(r.total_issued);
	}
	return issuedQuantities;
}

export async function getUserById(userId: number | null): Promise<UserInfo | null> {
	if (!userId) return null;
	const [user] = await db
		.select({ id: users.id, name: users.name })
		.from(users)
		.where(eq(users.id, userId))
		.limit(1);
	return user ?? null;
}

export async function getUserName(userId: number | null): Promise<string | null> {
	const user = await getUserById(userId);
	return user?.name ?? null;
}

export async function getUsersMap(): Promise<Record<number, string>> {
	const allUsers = await db.select({ id: users.id, name: users.name }).from(users);
	const usersMap: Record<number, string> = {};
	for (const user of allUsers) {
		usersMap[user.id] = user.name;
	}
	return usersMap;
}

export async function generateSequentialNumber(
	prefix: string,
	table: typeof product_lots | typeof work_orders | typeof shipments,
	column:
		| typeof product_lots.lot_number
		| typeof work_orders.wo_number
		| typeof shipments.shipment_number
): Promise<string> {
	const existing = await db
		.select({ number: column })
		.from(table)
		.where(like(column, `${prefix}%`))
		.orderBy(desc(column))
		.limit(1);

	const seq = existing.length > 0 ? Number(String(existing[0].number).split('-').pop()) + 1 : 1;
	return `${prefix}${String(seq).padStart(3, '0')}`;
}

export async function getProductById(productId: number) {
	const [product] = await db
		.select({
			id: products.id,
			code: products.code,
			category: products.category,
			group_id: products.group_id,
			meta_data: products.meta_data
		})
		.from(products)
		.where(eq(products.id, productId))
		.limit(1);
	return product;
}

export async function getProductByCode(code: string) {
	const [product] = await db
		.select({
			id: products.id,
			code: products.code,
			category: products.category,
			group_id: products.group_id,
			meta_data: products.meta_data
		})
		.from(products)
		.where(eq(products.code, code))
		.limit(1);
	return product;
}

export async function getAllProducts() {
	const cached = productCache.get('all');
	if (cached) return cached;

	const result = await db
		.select({
			id: products.id,
			code: products.code,
			category: products.category,
			group_id: products.group_id,
			meta_data: products.meta_data
		})
		.from(products);

	productCache.set('all', result);
	return result;
}

export async function getProductsByCategory(category: (typeof categoryEnum.enumValues)[number]) {
	const cached = productCache.get(`category:${category}`);
	if (cached) return cached;

	const result = await db
		.select({
			id: products.id,
			code: products.code,
			category: products.category,
			group_id: products.group_id,
			meta_data: products.meta_data
		})
		.from(products)
		.where(eq(products.category, category));

	productCache.set(`category:${category}`, result);
	return result;
}

export async function getRawMaterialProductsWithSpecs() {
	const cached = productCache.get('raw_materials_with_specs');
	if (cached) return cached;

	const result = await db
		.select({
			id: products.id,
			code: products.code,
			category: products.category,
			meta_data: products.meta_data,
			specs: sql<string>`concat(
				COALESCE(${products.meta_data}->>'spec', ''), ' ',
				COALESCE(${products.meta_data}->>'thickness', ''), ' x ',
				COALESCE(${products.meta_data}->>'length', ''), ' x ',
				COALESCE(${products.meta_data}->>'width', '')
			)`
		})
		.from(products)
		.where(
			or(
				eq(products.category, 'RAW_MATERIALS_COIL'),
				eq(products.category, 'RAW_MATERIALS_BLANKING'),
				eq(products.category, 'RAW_MATERIALS_BLANKING_SEPARATING'),
				eq(products.category, 'RAW_MATERIALS_SHEET'),
				eq(products.category, 'RAW_MATERIALS_SHEET_SEPARATING')
			)
		);

	productCache.set('raw_materials_with_specs', result);
	return result;
}

export async function getProductGroups() {
	const cached = productGroupCache.get('all');
	if (cached) return cached;

	const result = await db
		.select({ id: product_groups.id, name: product_groups.name })
		.from(product_groups);

	productGroupCache.set('all', result);
	return result;
}

export async function getProductGroupById(groupId: number) {
	const [group] = await db
		.select({ id: product_groups.id, name: product_groups.name })
		.from(product_groups)
		.where(eq(product_groups.id, groupId))
		.limit(1);
	return group;
}

export interface WorkOrderOutputWithDetails {
	id: number;
	lot_id: number | null;
	lot_number: string | null;
	shift: string | null;
	quantity_ok: number;
	quantity_repair: number;
	quantity_ng: number;
	recorded_at: string | null;
	wo_number: string;
	wo_type: string;
	product_code: string;
	product_category: string;
}

export async function getWorkOrderOutputsWithDetails(
	woTypes: string[] = ['BLANKING', 'STAMPING']
): Promise<WorkOrderOutputWithDetails[]> {
	return db
		.select({
			id: work_order_outputs.id,
			lot_id: product_lots.id,
			lot_number: work_order_outputs.lot_number,
			shift: work_order_outputs.shift,
			quantity_ok: work_order_outputs.quantity_ok,
			quantity_repair: work_order_outputs.quantity_repair,
			quantity_ng: work_order_outputs.quantity_ng,
			recorded_at: work_order_outputs.recorded_at,
			wo_number: work_orders.wo_number,
			wo_type: work_orders.type,
			product_code: products.code,
			product_category: products.category
		})
		.from(work_order_outputs)
		.innerJoin(work_orders, eq(work_order_outputs.work_order_id, work_orders.id))
		.innerJoin(products, eq(work_order_outputs.product_id, products.id))
		.leftJoin(product_lots, eq(product_lots.work_order_output_id, work_order_outputs.id))
		.where(inArray(work_orders.type, woTypes as any))
		.orderBy(desc(work_order_outputs.id)) as Promise<WorkOrderOutputWithDetails[]>;
}

export interface RepairWithDetails {
	id: number;
	shift: string | null;
	quantity_in: number;
	status: string;
	recorded_at: string | null;
	wo_number: string;
	product_code: string;
	work_order_id: number;
}

export async function getRepairsWithDetails(): Promise<RepairWithDetails[]> {
	return db
		.select({
			id: repairs.id,
			shift: repairs.shift,
			quantity_in: repairs.quantity_in,
			status: repairs.status,
			recorded_at: repairs.recorded_at,
			wo_number: work_orders.wo_number,
			product_code: products.code,
			work_order_id: work_orders.id
		})
		.from(repairs)
		.innerJoin(work_order_outputs, eq(repairs.work_order_output_id, work_order_outputs.id))
		.innerJoin(work_orders, eq(work_order_outputs.work_order_id, work_orders.id))
		.leftJoin(products, eq(work_order_outputs.product_id, products.id)) as Promise<
		RepairWithDetails[]
	>;
}
