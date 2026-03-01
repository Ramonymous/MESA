import { db } from '$lib/server/db/index';
import { shipments, users } from '$lib/server/db/schema';
import { eq, like, desc } from 'drizzle-orm';
import { fail, redirect } from '@sveltejs/kit';
import { requireRole } from '$lib/server/auth';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	requireRole(locals, 'DELIVERY', 'ADMIN');
	const rows = await db
		.select({
			id: shipments.id,
			shipment_number: shipments.shipment_number,
			status: shipments.status,
			created_at: shipments.created_at,
			shipped_at: shipments.shipped_at,
			created_by_name: users.name
		})
		.from(shipments)
		.leftJoin(users, eq(shipments.created_by, users.id))
		.orderBy(desc(shipments.id));
	return { shipments: rows };
};

export const actions: Actions = {
	createShipment: async ({ locals }) => {
		const user = requireRole(locals, 'DELIVERY', 'ADMIN');

		const today = new Date();
		const yy = String(today.getFullYear()).slice(2);
		const mm = String(today.getMonth() + 1).padStart(2, '0');
		const dd = String(today.getDate()).padStart(2, '0');
		const prefix = `SHP-${yy}${mm}${dd}-`;

		const existing = await db
			.select({ shipment_number: shipments.shipment_number })
			.from(shipments)
			.where(like(shipments.shipment_number, `${prefix}%`))
			.orderBy(desc(shipments.shipment_number));
		const seq = existing.length > 0 ? Number(existing[0].shipment_number.split('-').pop()) + 1 : 1;
		const shipment_number = `${prefix}${String(seq).padStart(3, '0')}`;
		const created_at = today.toISOString().slice(0, 10);

		const [newShipment] = await db
			.insert(shipments)
			.values({
				shipment_number,
				status: 'DRAFT',
				created_by: user.id,
				created_at
			})
			.returning({ id: shipments.id });

		redirect(303, `/delivery/shipments/${newShipment.id}`);
	}
};
