import {
	getActiveLotsWithProducts,
	getIssuedQuantitiesByLot,
	getRawMaterialProductsWithSpecs
} from '$lib/server/db/queries';
import { aggregateStockByProduct } from '$lib/server/db/transformers';
import { requireRole } from '$lib/server/auth';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	requireRole(locals, 'MPC', 'ADMIN');

	const [allProducts, allLots, issuedQuantities] = await Promise.all([
		getRawMaterialProductsWithSpecs(),
		getActiveLotsWithProducts(),
		getIssuedQuantitiesByLot()
	]);

	const { stock, lotsByProduct } = aggregateStockByProduct(allLots, allProducts, issuedQuantities);

	return { stock, lotsByProduct };
};
