import { jsPDF } from 'jspdf';
import QRCode from 'qrcode';

// ─── Types ───────────────────────────────────────────────────────────────────
export type LotLabelData = {
	lot_number: string;
	product_code: string;
	category: string;
	quantity: number;
	unit?: string;
	specs?: string;
	shift?: string;
	supplier?: string;
	received_date?: string;
};

// ─── Label dimensions: 80mm wide × 120mm tall (portrait) ─────────────────────
const W = 80;
const H = 120;

// ─── Layout zones ─────────────────────────────────────────────────────────────
const HEADER_TOP = 3;
const HEADER_H = 10;
const QR_TOP = HEADER_TOP + HEADER_H; // 13
const QR_H = 34;
const DIVIDER_TOP = QR_TOP + QR_H; // 47
const DIVIDER_H = 2;
const DETAILS_TOP = DIVIDER_TOP + DIVIDER_H; // 49
const FOOTER_TOP = 110;
const FOOTER_H = H - FOOTER_TOP; // 10

// QR image: 26×26mm, centered horizontally
const QR_SIZE = 26;
const QR_X = (W - QR_SIZE) / 2; // 27
const QR_Y = QR_TOP + 2.5; // 15.5

// ─── Detail zone layout constants ────────────────────────────────────────────
const MARGIN = 5;
const COL1_X = MARGIN; // 5
const COL2_X = 46; // awal kolom kanan (46mm dari kiri)
const COL1_W = COL2_X - MARGIN; // 41mm
const COL2_W = W - MARGIN - COL2_X; // 29mm
const FULL_W = COL1_W + COL2_W; // 70mm

const ROW_LABEL_H = 3.5; // tinggi untuk teks label (fieldLabel)
const ROW_VALUE_H = 6; // tinggi untuk teks value
const ROW_GAP = 2; // jarak dari value ke garis pemisah
const ROW_POST_GAP = 2; // jarak dari garis ke baris berikutnya

// ─── Colors ───────────────────────────────────────────────────────────────────
const C = {
	black: [26, 26, 26] as [number, number, number],
	white: [255, 255, 255] as [number, number, number],
	grayBg: [246, 246, 246] as [number, number, number],
	grayLine: [215, 215, 215] as [number, number, number],
	grayLabel: [148, 148, 148] as [number, number, number],
	grayFoot: [120, 120, 120] as [number, number, number],
	grayMuted: [130, 130, 130] as [number, number, number],
	blue: [0, 136, 204] as [number, number, number],
	blueDark: [0, 22, 38] as [number, number, number],
	blueBg: [237, 247, 253] as [number, number, number],
	amber: [198, 124, 58] as [number, number, number],
	amberDark: [40, 28, 0] as [number, number, number],
	amberBg: [254, 249, 238] as [number, number, number],
	amberText: [118, 74, 0] as [number, number, number]
};

// ─── Helpers ──────────────────────────────────────────────────────────────────
function formatCategoryDisplay(category: string): string {
	return category.replace(/^RAW_MATERIALS_/, '');
}

// ─── QR Code ─────────────────────────────────────────────────────────────────
async function makeQR(data: string, dark: [number, number, number] = C.black): Promise<string> {
	const hex = '#' + dark.map((v) => v.toString(16).padStart(2, '0')).join('');
	return QRCode.toDataURL(data, {
		errorCorrectionLevel: 'M',
		type: 'image/png',
		margin: 1,
		width: 340,
		color: { dark: hex, light: '#FFFFFF' }
	});
}

// ─── Text primitives ─────────────────────────────────────────────────────────

/** Small uppercase label in gray */
function fieldLabel(
	doc: jsPDF,
	text: string,
	x: number,
	y: number,
	opts: { align?: 'left' | 'center' | 'right' } = {}
): void {
	const { align = 'left' } = opts;
	doc.setFontSize(5);
	doc.setFont('helvetica', 'bold');
	doc.setTextColor(...C.grayLabel);
	doc.text(text.toUpperCase(), x, y, { align });
}

/** Standard field value */
function fieldValue(
	doc: jsPDF,
	text: string,
	x: number,
	y: number,
	opts: { size?: number; bold?: boolean; color?: [number, number, number]; maxWidth?: number } = {}
): void {
	const { size = 8, bold = false, color = C.black, maxWidth } = opts;
	doc.setFontSize(size);
	doc.setFont('helvetica', bold ? 'bold' : 'normal');
	doc.setTextColor(...color);
	const options: any = {};
	if (maxWidth !== undefined) options.maxWidth = maxWidth;
	doc.text(text, x, y, options);
}

/** Right-aligned field value */
function fieldValueR(
	doc: jsPDF,
	text: string,
	x: number,
	y: number,
	opts: { size?: number; bold?: boolean; color?: [number, number, number] } = {}
): void {
	const { size = 8, bold = false, color = C.black } = opts;
	doc.setFontSize(size);
	doc.setFont('helvetica', bold ? 'bold' : 'normal');
	doc.setTextColor(...color);
	doc.text(text, x, y, { align: 'right' });
}

/** Horizontal rule */
function hRule(doc: jsPDF, y: number): void {
	doc.setDrawColor(...C.grayLine);
	doc.setLineWidth(0.25);
	doc.line(MARGIN, y, W - MARGIN, y);
}

// ─── Shared frame ─────────────────────────────────────────────────────────────
async function drawFrame(
	doc: jsPDF,
	opts: {
		accent: [number, number, number];
		headerBg: [number, number, number];
		typeLabel: string;
		qrBg: [number, number, number];
		qrBorderColor: [number, number, number];
		qrDataUrl: string;
		qrText: string;
		qrTextColor: [number, number, number];
	}
): Promise<void> {
	// Accent stripe
	doc.setFillColor(...opts.accent);
	doc.rect(0, 0, W, 3, 'F');

	// Header band
	doc.setFillColor(...opts.headerBg);
	doc.rect(0, HEADER_TOP, W, HEADER_H, 'F');

	doc.setFontSize(7.5);
	doc.setFont('helvetica', 'bold');
	doc.setTextColor(...C.white);
	doc.text('MESA', MARGIN, HEADER_TOP + 7);

	doc.setFontSize(5);
	doc.setFont('helvetica', 'bold');
	doc.setTextColor(175, 175, 175);
	doc.text(opts.typeLabel, W - MARGIN, HEADER_TOP + 7, { align: 'right' });

	// QR zone background
	doc.setFillColor(...opts.qrBg);
	doc.rect(0, QR_TOP, W, QR_H, 'F');

	// QR border + image
	doc.setDrawColor(...opts.qrBorderColor);
	doc.setLineWidth(0.5);
	doc.rect(QR_X - 0.5, QR_Y - 0.5, QR_SIZE + 1, QR_SIZE + 1);
	doc.addImage(opts.qrDataUrl, 'PNG', QR_X, QR_Y, QR_SIZE, QR_SIZE);

	// Lot ID text centered below QR
	doc.setFontSize(5.5);
	doc.setFont('helvetica', 'bold');
	doc.setTextColor(...opts.qrTextColor);
	doc.text(opts.qrText, W / 2, QR_Y + QR_SIZE + 4, { align: 'center', maxWidth: W - 10 });

	// Divider band
	doc.setFillColor(...opts.headerBg);
	doc.rect(0, DIVIDER_TOP, W, DIVIDER_H, 'F');

	// Footer band
	doc.setFillColor(...opts.headerBg);
	doc.rect(0, FOOTER_TOP, W, FOOTER_H, 'F');

	doc.setFontSize(4.5);
	doc.setFont('helvetica', 'normal');
	doc.setTextColor(...C.grayFoot);
	doc.text('Manufacturing Execution System ASI', MARGIN, FOOTER_TOP + 6.5);
	doc.text('v1.0', W - MARGIN, FOOTER_TOP + 6.5, { align: 'right' });
}

// ─── LOT LABEL ───────────────────────────────────────────────────────────────
export async function generateLotLabel(data: LotLabelData): Promise<jsPDF> {
	const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: [H, W] });
	const qrDataUrl = await makeQR(data.lot_number);

	await drawFrame(doc, {
		accent: C.black,
		headerBg: C.black,
		typeLabel: 'LOT LABEL',
		qrBg: C.grayBg,
		qrBorderColor: C.black,
		qrDataUrl,
		qrText: data.lot_number,
		qrTextColor: C.black
	});

	// ── Details zone ─────────────────────────────────────────────────────────
	let y = DETAILS_TOP + 5;
	const isFinishGoods = data.category === 'FINISH_GOODS';

	// Baris 1: PRODUCT (kiri) + QUANTITY (kanan)
	fieldLabel(doc, 'PRODUCT', COL1_X, y);
	fieldLabel(doc, 'QUANTITY', W - MARGIN, y, { align: 'right' });

	const yValue1 = y + ROW_LABEL_H + 1;
	fieldValue(doc, data.product_code, COL1_X, yValue1, {
		size: 12,
		bold: true,
		maxWidth: COL1_W
	});

	const qtyStr = String(data.quantity);
	fieldValueR(doc, qtyStr, W - MARGIN, yValue1, { size: 16, bold: true });

	// Unit di bawah quantity (jarak 2.5 mm)
	doc.setFontSize(5);
	doc.setFont('helvetica', 'normal');
	doc.setTextColor(...C.grayLabel);
	doc.text(data.unit ?? 'pcs', W - MARGIN, yValue1 + 2.5, { align: 'right' });

	const yGaris1 = yValue1 + ROW_VALUE_H + ROW_GAP;
	hRule(doc, yGaris1);
	y = yGaris1 + ROW_POST_GAP;

	// Baris 2: CATEGORY + date label (RECEIVED or PRODUCTION DATE)
	fieldLabel(doc, 'CATEGORY', COL1_X, y);
	fieldLabel(doc, isFinishGoods ? 'PRODUCTION DATE' : 'RECEIVED', COL2_X, y);

	const yValue2 = y + ROW_LABEL_H + 1;
	fieldValue(doc, formatCategoryDisplay(data.category), COL1_X, yValue2, {
		size: 7,
		maxWidth: COL1_W
	});
	fieldValue(doc, data.received_date ?? new Date().toISOString().slice(0, 10), COL2_X, yValue2, {
		size: 7,
		maxWidth: COL2_W
	});

	const yGaris2 = yValue2 + ROW_VALUE_H + ROW_GAP;
	hRule(doc, yGaris2);
	y = yGaris2 + ROW_POST_GAP;

	// Baris 3: SUPPLIER (full width)
	if (data.supplier) {
		fieldLabel(doc, 'SUPPLIER', COL1_X, y);
		const yValue3 = y + ROW_LABEL_H + 1;
		fieldValue(doc, data.supplier, COL1_X, yValue3, {
			size: 7,
			maxWidth: FULL_W
		});
		const yGaris3 = yValue3 + ROW_VALUE_H + ROW_GAP;
		hRule(doc, yGaris3);
		y = yGaris3 + ROW_POST_GAP;
	}

	// Baris 4: SHIFT for finish goods, otherwise SPECS
	if (isFinishGoods && data.shift) {
		fieldLabel(doc, 'SHIFT', COL1_X, y);
		const yValue4 = y + ROW_LABEL_H + 1;
		fieldValue(doc, data.shift, COL1_X, yValue4, {
			size: 7,
			bold: true,
			maxWidth: FULL_W
		});
	} else if (data.specs) {
		fieldLabel(doc, 'SPECS', COL1_X, y);
		const yValue4 = y + ROW_LABEL_H + 1;
		fieldValue(doc, data.specs, COL1_X, yValue4, {
			size: 6.5,
			color: C.grayMuted,
			maxWidth: FULL_W
		});
	}

	return doc;
}

// ─── WORK ORDER LABEL ─────────────────────────────────────────────────────────
export async function generateWOLabel(
	woNumber: string,
	type: string,
	quantity: number,
	priority?: 'HIGH' | 'NORMAL' | 'LOW',
	status?: string
): Promise<jsPDF> {
	const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: [H, W] });
	const qrDataUrl = await makeQR(woNumber, C.blue);

	await drawFrame(doc, {
		accent: C.blue,
		headerBg: C.blueDark,
		typeLabel: 'WORK ORDER',
		qrBg: C.blueBg,
		qrBorderColor: C.blue,
		qrDataUrl,
		qrText: woNumber,
		qrTextColor: C.blue
	});

	let y = DETAILS_TOP + 5;

	// Baris 1: WO Number + Quantity
	fieldLabel(doc, 'WORK ORDER', COL1_X, y);
	fieldLabel(doc, 'QUANTITY', W - MARGIN, y, { align: 'right' });

	const yValue1 = y + ROW_LABEL_H + 1;
	fieldValue(doc, woNumber, COL1_X, yValue1, {
		size: 11,
		bold: true,
		maxWidth: COL1_W
	});

	const qtyStr = String(quantity);
	fieldValueR(doc, qtyStr, W - MARGIN, yValue1, { size: 16, bold: true, color: C.blue });

	doc.setFontSize(5);
	doc.setFont('helvetica', 'normal');
	doc.setTextColor(...C.grayLabel);
	doc.text('pcs', W - MARGIN, yValue1 + 2.5, { align: 'right' });

	const yGaris1 = yValue1 + ROW_VALUE_H + ROW_GAP;
	hRule(doc, yGaris1);
	y = yGaris1 + ROW_POST_GAP;

	// Baris 2: Type + Date
	fieldLabel(doc, 'TYPE', COL1_X, y);
	fieldLabel(doc, 'DATE', COL2_X, y);

	const yValue2 = y + ROW_LABEL_H + 1;
	fieldValue(doc, type, COL1_X, yValue2, { size: 7, maxWidth: COL1_W });
	fieldValue(doc, new Date().toISOString().slice(0, 10), COL2_X, yValue2, {
		size: 7,
		maxWidth: COL2_W
	});

	const yGaris2 = yValue2 + ROW_VALUE_H + ROW_GAP;
	hRule(doc, yGaris2);
	y = yGaris2 + ROW_POST_GAP;

	// Baris 3: Priority (kiri) + Status (kanan)
	const priorityColors: Record<string, [number, number, number]> = {
		HIGH: [190, 45, 0],
		NORMAL: [0, 115, 60],
		LOW: [90, 90, 90]
	};

	if (priority || status) {
		// Label priority (selalu ditampilkan jika priority ada)
		if (priority) {
			fieldLabel(doc, 'PRIORITY', COL1_X, y);
		}
		if (status) {
			fieldLabel(doc, 'STATUS', COL2_X, y);
		}

		const yValue3 = y + ROW_LABEL_H + 1;

		if (priority) {
			fieldValue(doc, priority, COL1_X, yValue3, {
				size: 8,
				bold: true,
				color: priorityColors[priority] ?? C.black,
				maxWidth: COL1_W
			});
		}
		if (status) {
			fieldValue(doc, status.toUpperCase(), COL2_X, yValue3, {
				size: 7.5,
				bold: true,
				color: [0, 115, 60],
				maxWidth: COL2_W
			});
		}

		// Garis setelah baris ketiga (jika perlu)
		const yGaris3 = yValue3 + ROW_VALUE_H + ROW_GAP;
		hRule(doc, yGaris3);
		// y = yGaris3 + ROW_POST_GAP; // tidak digunakan lagi
	}

	return doc;
}

// ─── SPLIT LABEL ──────────────────────────────────────────────────────────────
export async function generateSplitLabel(
	parentLot: string,
	childLot: string,
	productCode: string,
	quantity: number,
	splitNumber: number,
	totalSplits: number,
	unit?: string
): Promise<jsPDF> {
	const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: [H, W] });
	const qrDataUrl = await makeQR(childLot, C.amber);

	await drawFrame(doc, {
		accent: C.amber,
		headerBg: C.amberDark,
		typeLabel: 'SPLIT LABEL',
		qrBg: C.amberBg,
		qrBorderColor: C.amber,
		qrDataUrl,
		qrText: childLot,
		qrTextColor: C.amberText
	});

	let y = DETAILS_TOP + 5;

	// Baris 1: Product + Split indicator
	fieldLabel(doc, 'PRODUCT', COL1_X, y);
	fieldLabel(doc, 'SPLIT', W - MARGIN, y, { align: 'right' });

	const yValue1 = y + ROW_LABEL_H + 1;
	fieldValue(doc, productCode, COL1_X, yValue1, {
		size: 12,
		bold: true,
		maxWidth: COL1_W
	});

	fieldValueR(doc, `${splitNumber}/${totalSplits}`, W - MARGIN, yValue1, {
		size: 16,
		bold: true,
		color: C.amber
	});

	doc.setFontSize(5);
	doc.setFont('helvetica', 'normal');
	doc.setTextColor(...C.grayLabel);
	doc.text('of total', W - MARGIN, yValue1 + 2.5, { align: 'right' });

	const yGaris1 = yValue1 + ROW_VALUE_H + ROW_GAP;
	hRule(doc, yGaris1);
	y = yGaris1 + ROW_POST_GAP;

	// Baris 2: Quantity (kiri) + Date (kanan)
	fieldLabel(doc, 'QUANTITY', COL1_X, y);
	fieldLabel(doc, 'DATE', COL2_X, y);

	const yValue2 = y + ROW_LABEL_H + 1;
	// Quantity value dengan warna amberText
	const qtyStr = String(quantity);
	fieldValue(doc, qtyStr, COL1_X, yValue2, {
		size: 12,
		bold: true,
		color: C.amberText,
		maxWidth: COL1_W
	});

	// Unit inline setelah quantity (mengukur lebar teks quantity)
	const qtyWidth = doc.getTextWidth(qtyStr);
	doc.setFontSize(6);
	doc.setFont('helvetica', 'normal');
	doc.setTextColor(...C.grayLabel);
	doc.text(unit ?? 'pcs', COL1_X + qtyWidth + 1.5, yValue2);

	// Date
	fieldValue(doc, new Date().toISOString().slice(0, 10), COL2_X, yValue2, {
		size: 7,
		maxWidth: COL2_W
	});

	const yGaris2 = yValue2 + ROW_VALUE_H + ROW_GAP;
	hRule(doc, yGaris2);
	y = yGaris2 + ROW_POST_GAP;

	// Baris 3: Parent lot (full width)
	fieldLabel(doc, 'PARENT LOT', COL1_X, y);
	const yValue3 = y + ROW_LABEL_H + 1;
	fieldValue(doc, parentLot, COL1_X, yValue3, {
		size: 6.5,
		color: C.amberText,
		maxWidth: FULL_W
	});

	// Tidak perlu garis setelah baris terakhir
	// const yGaris3 = yValue3 + ROW_VALUE_H + ROW_GAP;
	// hRule(doc, yGaris3);

	return doc;
}

// ─── Multiple Labels ──────────────────────────────────────────────────────────
export async function generateMultipleLabels(labels: LotLabelData[]): Promise<jsPDF> {
	if (labels.length === 0) throw new Error('No labels provided');
	if (labels.length === 1) return generateLotLabel(labels[0]);

	const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: [H, W] });

	for (let i = 0; i < labels.length; i++) {
		if (i > 0) doc.addPage([H, W], 'portrait');

		const data = labels[i];
		const qrDataUrl = await makeQR(data.lot_number);

		await drawFrame(doc, {
			accent: C.black,
			headerBg: C.black,
			typeLabel: 'LOT LABEL',
			qrBg: C.grayBg,
			qrBorderColor: C.black,
			qrDataUrl,
			qrText: data.lot_number,
			qrTextColor: C.black
		});

		let y = DETAILS_TOP + 5;
		const isFinishGoods = data.category === 'FINISH_GOODS';

		fieldLabel(doc, 'PRODUCT', COL1_X, y);
		fieldLabel(doc, 'QUANTITY', W - MARGIN, y, { align: 'right' });

		const yValue1 = y + ROW_LABEL_H + 1;
		fieldValue(doc, data.product_code, COL1_X, yValue1, { size: 12, bold: true, maxWidth: COL1_W });
		fieldValueR(doc, String(data.quantity), W - MARGIN, yValue1, { size: 16, bold: true });

		doc.setFontSize(5);
		doc.setFont('helvetica', 'normal');
		doc.setTextColor(...C.grayLabel);
		doc.text(data.unit ?? 'pcs', W - MARGIN, yValue1 + 2.5, { align: 'right' });

		const yGaras1 = yValue1 + ROW_VALUE_H + ROW_GAP;
		hRule(doc, yGaras1);
		y = yGaras1 + ROW_POST_GAP;

		fieldLabel(doc, 'CATEGORY', COL1_X, y);
		fieldLabel(doc, isFinishGoods ? 'PRODUCTION DATE' : 'RECEIVED', COL2_X, y);

		const yValue2 = y + ROW_LABEL_H + 1;
		fieldValue(doc, formatCategoryDisplay(data.category), COL1_X, yValue2, {
			size: 7,
			maxWidth: COL1_W
		});
		fieldValue(doc, data.received_date ?? new Date().toISOString().slice(0, 10), COL2_X, yValue2, {
			size: 7,
			maxWidth: COL2_W
		});

		const yGaras2 = yValue2 + ROW_VALUE_H + ROW_GAP;
		hRule(doc, yGaras2);
		y = yGaras2 + ROW_POST_GAP;

		if (data.supplier) {
			fieldLabel(doc, 'SUPPLIER', COL1_X, y);
			const yValue3 = y + ROW_LABEL_H + 1;
			fieldValue(doc, data.supplier, COL1_X, yValue3, { size: 7, maxWidth: FULL_W });
			const yGaras3 = yValue3 + ROW_VALUE_H + ROW_GAP;
			hRule(doc, yGaras3);
			y = yGaras3 + ROW_POST_GAP;
		}

		if (isFinishGoods && data.shift) {
			fieldLabel(doc, 'SHIFT', COL1_X, y);
			const yValue4 = y + ROW_LABEL_H + 1;
			fieldValue(doc, data.shift, COL1_X, yValue4, { size: 7, bold: true, maxWidth: FULL_W });
		} else if (data.specs) {
			fieldLabel(doc, 'SPECS', COL1_X, y);
			const yValue4 = y + ROW_LABEL_H + 1;
			fieldValue(doc, data.specs, COL1_X, yValue4, {
				size: 6.5,
				color: C.grayMuted,
				maxWidth: FULL_W
			});
		}
	}

	return doc;
}
