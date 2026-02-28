# MESA - Full Production Flow

## Roles & Responsibilities

| Role | Tanggung Jawab |
|------|---------------|
| ADMIN | Master data, users, products, BOM |
| PLANNER | Buat Work Order (Blanking, Stamping, Welding) |
| MPC | Receive material, Issue material ke WO Stamping/Blanking |
| STAMPING | Input achievement WO Blanking & Stamping, handle repair |
| INVENTORY | Scan receipt ke LINE_STORE, Issue material ke WO Welding |
| DELIVERY | Receipt WO Welding ke PC_STORE, split label, shipment |

---

## 1. Master Data Setup (ADMIN)

```
Tambah products (COIL, BLANKING, SHEET, STANDARD_PARTS, SINGLE_PARTS, FINISH_GOODS)
    ↓
Tambah product_groups (untuk produk separating)
    ↓
Tambah bill_of_materials (resep tiap produk)
```

**Catatan meta_data per category:**
- `RAW_MATERIALS_*` → `{ spec, thickness, width, length, pitch, weight_per_sheet, qty_per_sheet }`
- `SINGLE_PARTS` → `{ model, variant }`
- `FINISH_GOODS` → `{ model, variant, standard_packing: 102 }`

---

## 2. Receive Material (MPC)

```
MPC receive COIL / BLANKING / SHEET / STANDARD_PARTS dari supplier
    ↓
Input ke product_lots:
    - lot_number (internal)
    - supplier_lot_number
    - quantity
    - source: PURCHASED
    - received_date
    ↓
AUTO print label → tempel ke material
```

---

## 3. Work Order Blanking (COIL → BLANKING)

```
Planner buat WO Blanking
    ↓ type: BLANKING
    ↓ pilih product BLANKING / BLANKING_SEPARATING
      (atau group kalau BLANKING_SEPARATING)
    ↓ input quantity & scheduled_date
    ↓ status: DRAFT

MPC lihat WO → input issue COIL dari product_lots
    ↓ work_order_issues status: DRAFT
MPC konfirmasi issue
    ↓ work_order_issues status: CONFIRMED
    ↓ WO status: IN_PROGRESS
    ↓ stock COIL berkurang

STAMPING input achievement:
    ↓ pilih shift (A / B / C)
    ↓ input quantity_ok, quantity_repair, quantity_ng
    ↓ input ng_reason (kalau quantity_ng > 0)
    ↓ WO status: COMPLETED
    ↓ AUTO generate product_lots (source: PRODUCED)
    ↓ AUTO print label BLANKING

Kalau ada quantity_repair → masuk flow Repair (lihat bagian 6)
```

---

## 4. Work Order Stamping (BLANKING/SHEET → SINGLE_PARTS / FINISH_GOODS)

```
Planner buat WO Stamping
    ↓ type: STAMPING
    ↓ pilih product / group (kalau separating)
    ↓ input quantity & scheduled_date
    ↓ status: DRAFT

MPC lihat WO → input issue BLANKING/SHEET dari product_lots
    (bisa dari lot PURCHASED maupun PRODUCED, tidak ada bedanya)
    ↓ work_order_issues status: DRAFT
MPC konfirmasi issue
    ↓ work_order_issues status: CONFIRMED
    ↓ WO status: IN_PROGRESS
    ↓ stock BLANKING/SHEET berkurang

STAMPING input achievement:
    ↓ pilih shift (A / B / C)
    ↓ input quantity_ok, quantity_repair, quantity_ng
    ↓ input ng_reason (kalau quantity_ng > 0)
    ↓ kalau SEPARATING → 2 baris work_order_outputs (misal E6-FG & E7-FG)
    ↓ WO status: COMPLETED
    ↓ AUTO generate product_lots (source: PRODUCED)
    ↓ AUTO print label

Kalau ada quantity_repair → masuk flow Repair (lihat bagian 6)

Cek category output:
    SINGLE_PARTS → masuk LINE_STORE (lihat bagian 7)
    FINISH_GOODS → masuk PC_STORE (lihat bagian 8)
```

---

## 5. Work Order Welding/Assembly (SINGLE_PARTS → FINISH_GOODS)

```
Planner buat WO Welding
    ↓ type: WELDING
    ↓ pilih product / group (kalau separating)
    ↓ input quantity & scheduled_date
    ↓ status: DRAFT
    ↓ AUTO generate work_order_planned_lots
      (qty / standard_packing → pre-generated lot numbers)
    ↓ AUTO print kertas WO + labels planned

INVENTORY lihat WO → input issue SINGLE_PARTS dari LINE_STORE
    ↓ work_order_issues status: DRAFT
INVENTORY konfirmasi issue
    ↓ work_order_issues status: CONFIRMED
    ↓ WO status: IN_PROGRESS
    ↓ stock LINE_STORE berkurang

Tim Welding kerjain (tidak update sistem, cukup kertas WO)

DELIVERY receipt WO → scan planned labels → konfirmasi
    ↓ AUTO generate product_lots (source: PRODUCED) dari planned_lots
    ↓ WO status: COMPLETED
    ↓ stock masuk PC_STORE (sudah sesuai standard_packing, tidak perlu split)
```

---

## 6. Repair (STAMPING)

```
quantity_repair dari work_order_outputs → AUTO create repairs (status: PENDING)

STAMPING lihat antrian repair
    ↓ update status: IN_REPAIR

STAMPING selesai repair → input:
    ↓ shift (A / B / C)
    ↓ quantity_ok  → AUTO generate product_lots (source: PRODUCED) + print label
    ↓ quantity_ng  → scrap, catat ng_reason
    ↓ status: COMPLETED

Cek category output:
    SINGLE_PARTS → masuk LINE_STORE
    FINISH_GOODS → masuk PC_STORE
```

---

## 7. LINE_STORE (INVENTORY)

```
Hasil stamping SINGLE_PARTS tiba di LINE_STORE
    ↓
INVENTORY scan label
    ↓ inventories status: PENDING
INVENTORY konfirmasi
    ↓ inventories status: ACTIVE
    ↓ stock LINE_STORE bertambah

Menunggu WO Welding dari planner...
    ↓ issue ke WO Welding (lihat bagian 5)
    ↓ inventories status: ISSUED
    ↓ stock LINE_STORE berkurang
```

---

## 8. PC_STORE (DELIVERY)

```
Stock masuk PC_STORE dari dua sumber:
    A. Hasil stamping langsung (FINISH_GOODS)
    B. Hasil WO Welding (sudah sesuai std packing)

DELIVERY scan label
    ↓ inventories status: PENDING
DELIVERY konfirmasi
    ↓ inventories status: ACTIVE
    ↓ stock PC_STORE bertambah

--- KHUSUS SUMBER A (hasil stamping langsung) ---
DELIVERY split label:
    LBL-010326-01 (qty: 510, is_active: 0) ← hangus, tersimpan sebagai history
        ↓ split jadi (sesuai standard_packing)
    LBL-010326-01-S1 (qty: 102, parent_lot_id: LBL-010326-01)
    LBL-010326-01-S2 (qty: 102, parent_lot_id: LBL-010326-01)
    LBL-010326-01-S3 (qty: 102, parent_lot_id: LBL-010326-01)
    LBL-010326-01-S4 (qty: 102, parent_lot_id: LBL-010326-01)
    LBL-010326-01-S5 (qty: 102, parent_lot_id: LBL-010326-01)
    ↓ AUTO print label baru hasil split

--- SUMBER B (hasil welding) ---
Tidak perlu split, sudah sesuai std packing dari awal.
```

---

## 9. Shipment (DELIVERY)

```
DELIVERY buat shipment baru
    ↓ shipment_number, status: DRAFT

DELIVERY tambah lot ke shipment
    ↓ scan / pilih product_lots dari PC_STORE
    ↓ tambah ke shipment_items
    ↓ inventories status: SHIPPED

DELIVERY konfirmasi shipment
    ↓ status: CONFIRMED

DELIVERY kirim
    ↓ status: SHIPPED
    ↓ shipped_at diisi
```

---

## Diagram Keseluruhan

```
SUPPLIER
    ↓ [MPC] receive
product_lots (PURCHASED) ──────────────────────────────┐
    ↓ [MPC] issue                                       │
WO BLANKING ──────────────────────────────────         │
    ↓ [STAMPING] achievement                           │
product_lots BLANKING (PRODUCED)                       │
    ↓ [MPC] issue                                      │
WO STAMPING                                            │
    ↓ [STAMPING] achievement                           │
    ├── SINGLE_PARTS ──→ LINE_STORE                    │
    │       ↓ [INVENTORY] issue                        │
    │   WO WELDING ←── planned_lots                    │
    │       ↓ [DELIVERY] receipt                       │
    │   PC_STORE (std packing, no split)               │
    │       ↓                                          │
    └── FINISH_GOODS ──→ PC_STORE                      │
            ↓ [DELIVERY] split label                   │
        PC_STORE (split, sesuai std packing)           │
            ↓ [DELIVERY] shipment                      │
        SHIPPED ←─────────────────────────────────────┘

REPAIR (kalau ada quantity_repair di stamping):
    work_order_outputs
        ↓ AUTO create repair (PENDING)
    [STAMPING] proses repair
        ↓ quantity_ok → product_lots → LINE/PC STORE
        ↓ quantity_ng → scrap
```

---

## Status Transitions

### Work Order
```
DRAFT → CONFIRMING → IN_PROGRESS → COMPLETED
  ↓
CANCELLED (hanya dari DRAFT)
```

### Work Order Issues
```
DRAFT → CONFIRMED
```

### Repair
```
PENDING → IN_REPAIR → COMPLETED
```

### Inventory
```
PENDING → ACTIVE → ISSUED (LINE_STORE)
PENDING → ACTIVE → SHIPPED (PC_STORE)
```

### Shipment
```
DRAFT → CONFIRMED → SHIPPED
```