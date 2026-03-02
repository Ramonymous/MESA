import type { LotWithProduct, InventoryWithLot } from './queries';

export interface StockItem {
	product_id: number;
	product_code: string;
	product_category: string;
	meta_data?: Record<string, unknown>;
	specs?: string;
	total_quantity: number;
	lot_count: number;
}

export interface LotsByProduct {
	[id: number]: LotWithProduct[];
}

export function aggregateStockByProduct(
	lots: LotWithProduct[],
	products: {
		id: number;
		code: string;
		category: string;
		meta_data?: Record<string, unknown>;
		specs?: string;
	}[],
	issuedQuantities: Record<number, number> = {}
): { stock: StockItem[]; lotsByProduct: LotsByProduct } {
	const stockMap: Record<number, StockItem> = {};
	const lotsByProductMap: LotsByProduct = {};

	for (const product of products) {
		stockMap[product.id] = {
			product_id: product.id,
			product_code: product.code,
			product_category: product.category,
			meta_data: product.meta_data,
			specs: product.specs ?? '',
			total_quantity: 0,
			lot_count: 0
		};
		lotsByProductMap[product.id] = [];
	}

	for (const lot of lots) {
		if (!stockMap[lot.product_id]) continue;

		const availableQty = lot.quantity - (issuedQuantities[lot.id] || 0);
		if (availableQty <= 0) continue;

		stockMap[lot.product_id].total_quantity += availableQty;
		stockMap[lot.product_id].lot_count++;

		lotsByProductMap[lot.product_id].push({
			...lot,
			available_qty: availableQty
		});
	}

	return {
		stock: Object.values(stockMap).sort((a, b) => a.product_code.localeCompare(b.product_code)),
		lotsByProduct: lotsByProductMap
	};
}

export function aggregateInventoryStockByProduct(
	inventories: InventoryWithLot[],
	products: { id: number; code: string; category: string; meta_data?: Record<string, unknown> }[]
): { stock: StockItem[]; lotsByProduct: LotsByProduct } {
	const stockMap: Record<number, StockItem> = {};
	const lotsByProductMap: LotsByProduct = {};

	for (const product of products) {
		stockMap[product.id] = {
			product_id: product.id,
			product_code: product.code,
			product_category: product.category,
			meta_data: product.meta_data,
			total_quantity: 0,
			lot_count: 0
		};
		lotsByProductMap[product.id] = [];
	}

	for (const inv of inventories) {
		if (inv.status !== 'ACTIVE') continue;
		if (!stockMap[inv.product_id]) continue;

		stockMap[inv.product_id].total_quantity += inv.quantity;
		stockMap[inv.product_id].lot_count++;

		lotsByProductMap[inv.product_id].push({
			id: inv.id,
			lot_number: inv.lot_number,
			product_id: inv.product_id,
			product_code: inv.product_code,
			product_category: inv.product_category,
			quantity: inv.quantity,
			available_qty: inv.quantity,
			meta_data: inv.meta_data
		});
	}

	return {
		stock: Object.values(stockMap).sort((a, b) => a.product_code.localeCompare(b.product_code)),
		lotsByProduct: lotsByProductMap
	};
}

export function buildLotsByProductMap(lots: LotWithProduct[]): LotsByProduct {
	const map: LotsByProduct = {};
	for (const lot of lots) {
		if (!map[lot.product_id]) {
			map[lot.product_id] = [];
		}
		map[lot.product_id].push(lot);
	}
	return map;
}

export function groupInventoriesByProduct(inventories: InventoryWithLot[]): {
	byProduct: Record<number, InventoryWithLot[]>;
	all: InventoryWithLot[];
} {
	const byProduct: Record<number, InventoryWithLot[]> = {};
	const all: InventoryWithLot[] = [];

	for (const inv of inventories) {
		all.push(inv);
		if (!byProduct[inv.product_id]) {
			byProduct[inv.product_id] = [];
		}
		byProduct[inv.product_id].push(inv);
	}

	return { byProduct, all };
}

export function calculateAvailableQuantity(
	lotQuantity: number,
	lotId: number,
	issuedQuantities: Record<number, number>
): number {
	const issued = issuedQuantities[lotId] || 0;
	return lotQuantity - issued > 0 ? lotQuantity - issued : 0;
}

export function formatSpecs(metaData: Record<string, unknown> | undefined): string {
	if (!metaData) return '';
	const spec = metaData.spec as string | undefined;
	const thickness = metaData.thickness as string | undefined;
	const length = metaData.length as string | undefined;
	const width = metaData.width as string | undefined;

	return [spec, thickness && length && width ? `${thickness} x ${length} x ${width}` : null]
		.filter(Boolean)
		.join(' ');
}
