import { drizzle } from 'drizzle-orm/postgres-js';
import { eq } from 'drizzle-orm';
import postgres from 'postgres';
import { scrypt, randomBytes } from 'node:crypto';
import { promisify } from 'node:util';
import {
  users,
  product_groups,
  products,
  product_lots,
  bill_of_materials,
  work_orders,
  work_order_planned_lots,
  work_order_issues,
  work_order_outputs,
  repairs,
  inventories,
  shipments,
  shipment_items,
} from './schema';

const scryptAsync = promisify(scrypt);
async function hashPassword(plain: string): Promise<string> {
  const salt = randomBytes(16).toString('hex');
  const key = (await scryptAsync(plain, salt, 64)) as Buffer;
  return `${salt}:${key.toString('hex')}`;
}

const client = postgres(process.env.DATABASE_URL!);
const db = drizzle(client);

async function seed() {
  console.log('🌱 Seeding database...');

  // Hash default password 'password' for all seed users
  const defaultHash = await hashPassword('password');

  // ============================================================
  // USERS
  // ============================================================
  console.log('👤 Seeding users...');
  const [admin, planner, stamping, mpc, inventory, delivery] = await db
    .insert(users)
    .values([
      {
        name: 'Admin',
        email: 'admin@mesa.com',
        hashed_password: defaultHash,
        role: 'ADMIN',
        permissions: { permissions: ['*'] },
      },
      {
        name: 'Planner',
        email: 'planner@mesa.com',
        hashed_password: defaultHash,
        role: 'PLANNER',
        permissions: {
          permissions: [
            'work_orders:create',
            'work_orders:read',
            'work_orders:cancel',
          ],
        },
      },
      {
        name: 'Stamping',
        email: 'stamping@mesa.com',
        hashed_password: defaultHash,
        role: 'STAMPING',
        permissions: {
          permissions: [
            'work_order_outputs:create',
            'work_order_outputs:read',
            'repairs:create',
            'repairs:read',
            'repairs:update',
            'work_orders:read',
          ],
        },
      },
      {
        name: 'MPC',
        email: 'mpc@mesa.com',
        hashed_password: defaultHash,
        role: 'MPC',
        permissions: {
          permissions: [
            'product_lots:create',
            'product_lots:read',
            'work_order_issues:create',
            'work_order_issues:confirm',
            'work_order_issues:read',
            'work_orders:read',
          ],
        },
      },
      {
        name: 'Inventory',
        email: 'inventory@mesa.com',
        hashed_password: defaultHash,
        role: 'INVENTORY',
        permissions: {
          permissions: [
            'inventories:create',
            'inventories:read',
            'inventories:confirm',
            'work_order_issues:create',
            'work_order_issues:confirm',
            'work_order_issues:read',
            'work_orders:read',
          ],
        },
      },
      {
        name: 'Delivery',
        email: 'delivery@mesa.com',
        hashed_password: defaultHash,
        role: 'DELIVERY',
        permissions: {
          permissions: [
            'inventories:create',
            'inventories:read',
            'inventories:confirm',
            'shipments:create',
            'shipments:read',
            'shipments:update',
            'work_orders:read',
          ],
        },
      },
    ])
    .returning();

  // ============================================================
  // PRODUCT GROUPS (separating)
  // ============================================================
  console.log('📦 Seeding product groups...');
  const [group767, group75658] = await db
    .insert(product_groups)
    .values([
      { name: '767E6/E7' },
      { name: '75658-A/B' },
    ])
    .returning();

  // ============================================================
  // PRODUCTS
  // ============================================================
  console.log('🏭 Seeding products...');
  const [
    coil767,
    blanking767,
    fg767e6,
    fg767e7,
    coil75658,
    blanking75658,
    sp75658,
    fg75658a,
    fg75658b,
    bautM8,
  ] = await db
    .insert(products)
    .values([
      // --- 767E6/E7 LINE ---
      {
        code: '767E6/E7-RM',
        category: 'RAW_MATERIALS_COIL',
        group_id: null,
        meta_data: {
          spec: 'High-quality steel',
          thickness: '1.5',
          width: '100',
          length: 'COIL',
          pitch: '10',
          weight_per_sheet: '1.50',
          qty_per_sheet: '10',
        },
      },
      {
        code: '767E6/E7-BL',
        category: 'RAW_MATERIALS_BLANKING_SEPARATING',
        group_id: group767.id,
        meta_data: {
          spec: 'High-quality steel',
          thickness: '1.5',
          width: '100',
          length: '200',
        },
      },
      {
        code: '767E6-FG',
        category: 'FINISH_GOODS',
        group_id: group767.id,
        meta_data: {
          model: '767',
          variant: 'E6',
          standard_packing: 100,
        },
      },
      {
        code: '767E7-FG',
        category: 'FINISH_GOODS',
        group_id: group767.id,
        meta_data: {
          model: '767',
          variant: 'E7',
          standard_packing: 100,
        },
      },

      // --- 75658 LINE ---
      {
        code: '75658-RM',
        category: 'RAW_MATERIALS_COIL',
        group_id: null,
        meta_data: {
          spec: 'High-quality steel',
          thickness: '1.2',
          width: '80',
          length: 'COIL',
          pitch: '8',
          weight_per_sheet: '1.20',
          qty_per_sheet: '8',
        },
      },
      {
        code: '75658-BL',
        category: 'RAW_MATERIALS_BLANKING',
        group_id: null,
        meta_data: {
          spec: 'High-quality steel',
          thickness: '1.2',
          width: '80',
          length: '150',
        },
      },
      {
        code: '75658-SP',
        category: 'SINGLE_PARTS',
        group_id: null,
        meta_data: {
          model: '75658',
          variant: 'Standard',
        },
      },
      {
        code: '75658-A-FG',
        category: 'FINISH_GOODS',
        group_id: group75658.id,
        meta_data: {
          model: '75658',
          variant: 'A',
          standard_packing: 50,
        },
      },
      {
        code: '75658-B-FG',
        category: 'FINISH_GOODS',
        group_id: group75658.id,
        meta_data: {
          model: '75658',
          variant: 'B',
          standard_packing: 50,
        },
      },

      // --- STANDARD PARTS ---
      {
        code: 'BAUT-M8',
        category: 'STANDARD_PARTS',
        group_id: null,
        meta_data: {
          spec: 'Baut M8 x 20mm',
          thickness: null,
          width: null,
          length: '20',
          usage_qty: '4',
        },
      },
    ])
    .returning();

  // ============================================================
  // BILL OF MATERIALS
  // ============================================================
  console.log('📋 Seeding bill of materials...');
  await db.insert(bill_of_materials).values([
    // 767E6/E7-BL (BLANKING_SEPARATING) → butuh 767E6/E7-RM (COIL)
    { product_id: blanking767.id, component_product_id: coil767.id, quantity: 1 },

    // 767E6-FG → butuh 767E6/E7-BL
    { product_id: fg767e6.id, component_product_id: blanking767.id, quantity: 1 },
    // 767E7-FG → butuh 767E6/E7-BL
    { product_id: fg767e7.id, component_product_id: blanking767.id, quantity: 1 },

    // 75658-BL → butuh 75658-RM
    { product_id: blanking75658.id, component_product_id: coil75658.id, quantity: 1 },

    // 75658-SP → butuh 75658-BL
    { product_id: sp75658.id, component_product_id: blanking75658.id, quantity: 1 },

    // 75658-A-FG → butuh 75658-SP + BAUT-M8
    { product_id: fg75658a.id, component_product_id: sp75658.id, quantity: 1 },
    { product_id: fg75658a.id, component_product_id: bautM8.id, quantity: 4 },

    // 75658-B-FG → butuh 75658-SP + BAUT-M8
    { product_id: fg75658b.id, component_product_id: sp75658.id, quantity: 1 },
    { product_id: fg75658b.id, component_product_id: bautM8.id, quantity: 4 },
  ]);

  // ============================================================
  // PRODUCT LOTS (PURCHASED - hasil receive MPC)
  // ============================================================
  console.log('🗃️ Seeding product lots...');
  const [lot767coil, lot75658coil, lotBautM8] = await db
    .insert(product_lots)
    .values([
      {
        product_id: coil767.id,
        lot_number: 'LOT-767RM-010326-01',
        supplier_lot_number: 'SUP-LOT-A001',
        quantity: 1000,
        source: 'PURCHASED',
        received_date: '2026-03-01',
        parent_lot_id: null,
        is_active: 1,
        work_order_output_id: null,
      },
      {
        product_id: coil75658.id,
        lot_number: 'LOT-75658RM-010326-01',
        supplier_lot_number: 'SUP-LOT-B001',
        quantity: 800,
        source: 'PURCHASED',
        received_date: '2026-03-01',
        parent_lot_id: null,
        is_active: 1,
        work_order_output_id: null,
      },
      {
        product_id: bautM8.id,
        lot_number: 'LOT-BAUTM8-010326-01',
        supplier_lot_number: 'SUP-LOT-C001',
        quantity: 5000,
        source: 'PURCHASED',
        received_date: '2026-03-01',
        parent_lot_id: null,
        is_active: 1,
        work_order_output_id: null,
      },
    ])
    .returning();

  // ============================================================
  // WORK ORDER - BLANKING (COIL → BLANKING_SEPARATING 767)
  // ============================================================
  console.log('🔧 Seeding work orders...');
  const [woBlanking767] = await db
    .insert(work_orders)
    .values({
      wo_number: 'WO-BLK-010326-001',
      type: 'BLANKING',
      product_id: null,
      group_id: group767.id,
      quantity: 500,
      status: 'IN_PROGRESS',
      created_by: planner.id,
      scheduled_date: '2026-03-01',
      created_at: '2026-03-01',
    })
    .returning();

  // Issue COIL ke WO Blanking
  await db.insert(work_order_issues).values({
    work_order_id: woBlanking767.id,
    product_lot_id: lot767coil.id,
    quantity: 500,
    status: 'CONFIRMED',
    issued_by: mpc.id,
    issued_at: '2026-03-01',
    confirmed_by: mpc.id,
    confirmed_at: '2026-03-01',
  });

  // Achievement WO Blanking
  const [outputBlanking767] = await db
    .insert(work_order_outputs)
    .values({
      work_order_id: woBlanking767.id,
      product_id: blanking767.id,
      shift: 'A',
      quantity_ok: 480,
      quantity_repair: 10,
      quantity_ng: 10,
      ng_reason: 'Dimensi tidak sesuai',
      lot_number: 'LOT-767BL-010326-01',
      recorded_by: stamping.id,
      recorded_at: '2026-03-01',
    })
    .returning();

  // Product lot hasil blanking (PRODUCED)
  const [lotBlanking767] = await db
    .insert(product_lots)
    .values({
      product_id: blanking767.id,
      lot_number: 'LOT-767BL-010326-01',
      supplier_lot_number: null,
      quantity: 480,
      source: 'PRODUCED',
      received_date: '2026-03-01',
      parent_lot_id: null,
      is_active: 1,
      work_order_output_id: outputBlanking767.id,
    })
    .returning();

  // Repair dari WO Blanking
  await db.insert(repairs).values({
    work_order_output_id: outputBlanking767.id,
    shift: 'B',
    quantity_in: 10,
    quantity_ok: 8,
    quantity_ng: 2,
    ng_reason: 'Tidak bisa diperbaiki',
    status: 'COMPLETED',
    recorded_by: stamping.id,
    recorded_at: '2026-03-02',
  });

  // Update WO Blanking status COMPLETED
  // Import eq from drizzle-orm at the top if not already imported
  // import { eq } from 'drizzle-orm';

  await db
    .update(work_orders)
    .set({ status: 'COMPLETED' })
    .where(eq(work_orders.id, woBlanking767.id));

  // ============================================================
  // WORK ORDER - STAMPING (BLANKING_SEPARATING 767 → FG)
  // ============================================================
  const [woStamping767] = await db
    .insert(work_orders)
    .values({
      wo_number: 'WO-STP-010326-001',
      type: 'STAMPING',
      product_id: null,
      group_id: group767.id,
      quantity: 480,
      status: 'IN_PROGRESS',
      created_by: planner.id,
      scheduled_date: '2026-03-02',
      created_at: '2026-03-02',
    })
    .returning();

  // Issue BLANKING ke WO Stamping
  await db.insert(work_order_issues).values({
    work_order_id: woStamping767.id,
    product_lot_id: lotBlanking767.id,
    quantity: 480,
    status: 'CONFIRMED',
    issued_by: mpc.id,
    issued_at: '2026-03-02',
    confirmed_by: mpc.id,
    confirmed_at: '2026-03-02',
  });

  // Achievement WO Stamping (SEPARATING → 2 output)
  const [outputFg767e6, outputFg767e7] = await db
    .insert(work_order_outputs)
    .values([
      {
        work_order_id: woStamping767.id,
        product_id: fg767e6.id,
        shift: 'A',
        quantity_ok: 230,
        quantity_repair: 5,
        quantity_ng: 5,
        ng_reason: 'Cacat permukaan',
        lot_number: 'LOT-767E6FG-020326-01',
        recorded_by: stamping.id,
        recorded_at: '2026-03-02',
      },
      {
        work_order_id: woStamping767.id,
        product_id: fg767e7.id,
        shift: 'A',
        quantity_ok: 230,
        quantity_repair: 5,
        quantity_ng: 5,
        ng_reason: 'Cacat permukaan',
        lot_number: 'LOT-767E7FG-020326-01',
        recorded_by: stamping.id,
        recorded_at: '2026-03-02',
      },
    ])
    .returning();

  // Product lots hasil stamping FINISH_GOODS → ke PC_STORE
  const [lotFg767e6, lotFg767e7] = await db
    .insert(product_lots)
    .values([
      {
        product_id: fg767e6.id,
        lot_number: 'LOT-767E6FG-020326-01',
        supplier_lot_number: null,
        quantity: 230,
        source: 'PRODUCED',
        received_date: '2026-03-02',
        parent_lot_id: null,
        is_active: 1,
        work_order_output_id: outputFg767e6.id,
      },
      {
        product_id: fg767e7.id,
        lot_number: 'LOT-767E7FG-020326-01',
        supplier_lot_number: null,
        quantity: 230,
        source: 'PRODUCED',
        received_date: '2026-03-02',
        parent_lot_id: null,
        is_active: 1,
        work_order_output_id: outputFg767e7.id,
      },
    ])
    .returning();

  // ============================================================
  // WORK ORDER - BLANKING 75658 (COIL → BLANKING)
  // ============================================================
  const [woBlanking75658] = await db
    .insert(work_orders)
    .values({
      wo_number: 'WO-BLK-010326-002',
      type: 'BLANKING',
      product_id: blanking75658.id,
      group_id: null,
      quantity: 400,
      status: 'COMPLETED',
      created_by: planner.id,
      scheduled_date: '2026-03-01',
      created_at: '2026-03-01',
    })
    .returning();

  await db.insert(work_order_issues).values({
    work_order_id: woBlanking75658.id,
    product_lot_id: lot75658coil.id,
    quantity: 400,
    status: 'CONFIRMED',
    issued_by: mpc.id,
    issued_at: '2026-03-01',
    confirmed_by: mpc.id,
    confirmed_at: '2026-03-01',
  });

  const [outputBlanking75658] = await db
    .insert(work_order_outputs)
    .values({
      work_order_id: woBlanking75658.id,
      product_id: blanking75658.id,
      shift: 'B',
      quantity_ok: 390,
      quantity_repair: 5,
      quantity_ng: 5,
      ng_reason: 'Ukuran meleset',
      lot_number: 'LOT-75658BL-010326-01',
      recorded_by: stamping.id,
      recorded_at: '2026-03-01',
    })
    .returning();

  const [lotBlanking75658] = await db
    .insert(product_lots)
    .values({
      product_id: blanking75658.id,
      lot_number: 'LOT-75658BL-010326-01',
      supplier_lot_number: null,
      quantity: 390,
      source: 'PRODUCED',
      received_date: '2026-03-01',
      parent_lot_id: null,
      is_active: 1,
      work_order_output_id: outputBlanking75658.id,
    })
    .returning();

  // ============================================================
  // WORK ORDER - STAMPING 75658 (BLANKING → SINGLE_PARTS)
  // ============================================================
  const [woStamping75658] = await db
    .insert(work_orders)
    .values({
      wo_number: 'WO-STP-010326-002',
      type: 'STAMPING',
      product_id: sp75658.id,
      group_id: null,
      quantity: 390,
      status: 'COMPLETED',
      created_by: planner.id,
      scheduled_date: '2026-03-02',
      created_at: '2026-03-02',
    })
    .returning();

  await db.insert(work_order_issues).values({
    work_order_id: woStamping75658.id,
    product_lot_id: lotBlanking75658.id,
    quantity: 390,
    status: 'CONFIRMED',
    issued_by: mpc.id,
    issued_at: '2026-03-02',
    confirmed_by: mpc.id,
    confirmed_at: '2026-03-02',
  });

  const [outputSp75658] = await db
    .insert(work_order_outputs)
    .values({
      work_order_id: woStamping75658.id,
      product_id: sp75658.id,
      shift: 'A',
      quantity_ok: 380,
      quantity_repair: 5,
      quantity_ng: 5,
      ng_reason: 'Bengkok',
      lot_number: 'LOT-75658SP-020326-01',
      recorded_by: stamping.id,
      recorded_at: '2026-03-02',
    })
    .returning();

  // Product lot SINGLE_PARTS → ke LINE_STORE
  const [lotSp75658] = await db
    .insert(product_lots)
    .values({
      product_id: sp75658.id,
      lot_number: 'LOT-75658SP-020326-01',
      supplier_lot_number: null,
      quantity: 380,
      source: 'PRODUCED',
      received_date: '2026-03-02',
      parent_lot_id: null,
      is_active: 1,
      work_order_output_id: outputSp75658.id,
    })
    .returning();

  // ============================================================
  // INVENTORY - LINE STORE (SINGLE_PARTS 75658)
  // ============================================================
  console.log('🏪 Seeding inventories...');
  const [invSp75658] = await db
    .insert(inventories)
    .values({
      product_lot_id: lotSp75658.id,
      store: 'LINE_STORE',
      quantity: 380,
      status: 'ACTIVE',
      scanned_by: inventory.id,
      scanned_at: '2026-03-02',
      confirmed_by: inventory.id,
      confirmed_at: '2026-03-02',
    })
    .returning();

  // ============================================================
  // WORK ORDER - WELDING (SINGLE_PARTS → FINISH_GOODS 75658)
  // ============================================================
  const [woWelding75658] = await db
    .insert(work_orders)
    .values({
      wo_number: 'WO-WLD-030326-001',
      type: 'WELDING',
      product_id: null,
      group_id: group75658.id,
      quantity: 300,
      status: 'IN_PROGRESS',
      created_by: planner.id,
      scheduled_date: '2026-03-03',
      created_at: '2026-03-03',
    })
    .returning();

  // Pre-generated planned lots (qty 300 / std packing 50 = 6 labels)
  await db.insert(work_order_planned_lots).values([
    { work_order_id: woWelding75658.id, product_id: fg75658a.id, lot_number: 'LOT-75658AFG-030326-01', quantity: 50 },
    { work_order_id: woWelding75658.id, product_id: fg75658a.id, lot_number: 'LOT-75658AFG-030326-02', quantity: 50 },
    { work_order_id: woWelding75658.id, product_id: fg75658a.id, lot_number: 'LOT-75658AFG-030326-03', quantity: 50 },
    { work_order_id: woWelding75658.id, product_id: fg75658b.id, lot_number: 'LOT-75658BFG-030326-01', quantity: 50 },
    { work_order_id: woWelding75658.id, product_id: fg75658b.id, lot_number: 'LOT-75658BFG-030326-02', quantity: 50 },
    { work_order_id: woWelding75658.id, product_id: fg75658b.id, lot_number: 'LOT-75658BFG-030326-03', quantity: 50 },
  ]);

  // Issue SINGLE_PARTS + BAUT-M8 ke WO Welding
  await db.insert(work_order_issues).values([
    {
      work_order_id: woWelding75658.id,
      product_lot_id: lotSp75658.id,
      quantity: 300,
      status: 'CONFIRMED',
      issued_by: inventory.id,
      issued_at: '2026-03-03',
      confirmed_by: inventory.id,
      confirmed_at: '2026-03-03',
    },
    {
      work_order_id: woWelding75658.id,
      product_lot_id: lotBautM8.id,
      quantity: 1200, // 300 * 4 baut
      status: 'CONFIRMED',
      issued_by: inventory.id,
      issued_at: '2026-03-03',
      confirmed_by: inventory.id,
      confirmed_at: '2026-03-03',
    },
  ]);

  // Update inventory LINE_STORE → ISSUED
  await db
    .update(inventories)
    .set({ status: 'ISSUED' })
    .where(eq(inventories.id, invSp75658.id));

  // ============================================================
  // INVENTORY - PC STORE
  // (Delivery receipt WO Welding + FINISH_GOODS dari stamping 767)
  // ============================================================

  // PC Store dari WO Welding 75658 (sudah sesuai std packing, tidak perlu split)
  const [lotFg75658a, lotFg75658b] = await db
    .insert(product_lots)
    .values([
      {
        product_id: fg75658a.id,
        lot_number: 'LOT-75658AFG-030326-01',
        supplier_lot_number: null,
        quantity: 150, // 3 label * 50
        source: 'PRODUCED',
        received_date: '2026-03-03',
        parent_lot_id: null,
        is_active: 1,
        work_order_output_id: null, // dari planned lots welding
      },
      {
        product_id: fg75658b.id,
        lot_number: 'LOT-75658BFG-030326-01',
        supplier_lot_number: null,
        quantity: 150,
        source: 'PRODUCED',
        received_date: '2026-03-03',
        parent_lot_id: null,
        is_active: 1,
        work_order_output_id: null,
      },
    ])
    .returning();

  await db.insert(inventories).values([
    // Hasil welding 75658-A → PC_STORE (no split)
    {
      product_lot_id: lotFg75658a.id,
      store: 'PC_STORE',
      quantity: 150,
      status: 'ACTIVE',
      scanned_by: delivery.id,
      scanned_at: '2026-03-03',
      confirmed_by: delivery.id,
      confirmed_at: '2026-03-03',
    },
    // Hasil welding 75658-B → PC_STORE (no split)
    {
      product_lot_id: lotFg75658b.id,
      store: 'PC_STORE',
      quantity: 150,
      status: 'ACTIVE',
      scanned_by: delivery.id,
      scanned_at: '2026-03-03',
      confirmed_by: delivery.id,
      confirmed_at: '2026-03-03',
    },
    // Hasil stamping 767E6-FG → PC_STORE (perlu split sebelum shipment)
    {
      product_lot_id: lotFg767e6.id,
      store: 'PC_STORE',
      quantity: 230,
      status: 'ACTIVE',
      scanned_by: delivery.id,
      scanned_at: '2026-03-02',
      confirmed_by: delivery.id,
      confirmed_at: '2026-03-02',
    },
    // Hasil stamping 767E7-FG → PC_STORE (perlu split sebelum shipment)
    {
      product_lot_id: lotFg767e7.id,
      store: 'PC_STORE',
      quantity: 230,
      status: 'ACTIVE',
      scanned_by: delivery.id,
      scanned_at: '2026-03-02',
      confirmed_by: delivery.id,
      confirmed_at: '2026-03-02',
    },
  ]);

  // ============================================================
  // SPLIT LABEL - 767E6-FG (230 qty / std packing 100 = 2 split + sisa 30)
  // ============================================================
  console.log('✂️ Seeding split labels...');

  // Parent lot 767E6-FG di-hanguskan
  await db
    .update(product_lots)
    .set({ is_active: 0 })
    .where(eq(product_lots.id, lotFg767e6.id));

  // Generate split lots
  await db.insert(product_lots).values([
    {
      product_id: fg767e6.id,
      lot_number: 'LOT-767E6FG-020326-01-S1',
      supplier_lot_number: null,
      quantity: 100,
      source: 'PRODUCED',
      received_date: '2026-03-02',
      parent_lot_id: lotFg767e6.id,
      is_active: 1,
      work_order_output_id: outputFg767e6.id,
    },
    {
      product_id: fg767e6.id,
      lot_number: 'LOT-767E6FG-020326-01-S2',
      supplier_lot_number: null,
      quantity: 100,
      source: 'PRODUCED',
      received_date: '2026-03-02',
      parent_lot_id: lotFg767e6.id,
      is_active: 1,
      work_order_output_id: outputFg767e6.id,
    },
    {
      product_id: fg767e6.id,
      lot_number: 'LOT-767E6FG-020326-01-S3',
      supplier_lot_number: null,
      quantity: 30,
      source: 'PRODUCED',
      received_date: '2026-03-02',
      parent_lot_id: lotFg767e6.id,
      is_active: 1,
      work_order_output_id: outputFg767e6.id,
    },
  ]);

  // ============================================================
  // SHIPMENT
  // ============================================================
  console.log('🚚 Seeding shipments...');
  const [shipment1] = await db
    .insert(shipments)
    .values({
      shipment_number: 'SHP-030326-001',
      status: 'SHIPPED',
      created_by: delivery.id,
      created_at: '2026-03-04',
      shipped_at: '2026-03-04',
    })
    .returning();

  await db.insert(shipment_items).values([
    {
      shipment_id: shipment1.id,
      product_lot_id: lotFg75658a.id,
      quantity: 150,
    },
    {
      shipment_id: shipment1.id,
      product_lot_id: lotFg75658b.id,
      quantity: 150,
    },
  ]);

  console.log('✅ Seeding complete!');
  await client.end();
}

seed().catch((e) => {
  console.error('❌ Seeding failed:', e);
  process.exit(1);
});