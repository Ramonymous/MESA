import { jsPDF } from 'jspdf';

type LotLabelData = {
	lot_number: string;
	product_code: string;
	category: string;
	quantity: number;
	specs?: string;
	supplier?: string;
	received_date?: string;
};

export function generateLotLabel(data: LotLabelData): jsPDF {
	const doc = new jsPDF({
		orientation: 'portrait',
		unit: 'mm',
		format: [76, 50] // Standard label size
	});

	doc.setFontSize(8);
	doc.setFont('helvetica', 'bold');
	doc.text(data.product_code, 5, 8);

	doc.setFontSize(10);
	doc.text(data.lot_number, 5, 15);

	doc.setFontSize(8);
	doc.setFont('helvetica', 'normal');
	doc.text(`Qty: ${data.quantity}`, 5, 22);
	doc.text(`Cat: ${data.category}`, 5, 27);

	if (data.supplier) {
		doc.text(`Sup: ${data.supplier}`, 5, 32);
	}

	if (data.specs && data.specs !== '-') {
		doc.setFontSize(6);
		doc.text(data.specs.substring(0, 30), 5, 37);
	}

	doc.setFontSize(6);
	doc.text(data.received_date || new Date().toISOString().slice(0, 10), 5, 45);

	// Add barcode placeholder (QR code style)
	doc.rect(45, 5, 28, 28);
	doc.setFontSize(5);
	doc.text('SCAN HERE', 59, 30);

	return doc;
}

export function generateMultipleLabels(labels: LotLabelData[]): jsPDF {
	if (labels.length === 1) {
		return generateLotLabel(labels[0]);
	}

	const doc = new jsPDF({
		orientation: 'portrait',
		unit: 'mm',
		format: 'A4'
	});

	const labelWidth = 76;
	const labelHeight = 50;
	const marginX = 10;
	const marginY = 10;
	const gapX = 5;
	const gapY = 5;

	const cols = Math.floor((210 - 2 * marginX) / (labelWidth + gapX));
	const rows = Math.floor((297 - 2 * marginY) / (labelHeight + gapY));

	labels.forEach((label, index) => {
		const col = index % cols;
		const row = Math.floor(index / cols);

		if (row >= rows) {
			doc.addPage();
			const labelPdf = generateLotLabel(label);
			const labelData = labelPdf.output('arraybuffer');
			doc.addImage(
				Buffer.from(labelData),
				'PNG',
				marginX,
				marginY,
				labelWidth - 10,
				labelHeight - 10
			);
		} else {
			const x = marginX + col * (labelWidth + gapX);
			const y = marginY + row * (labelHeight + gapY);
			const labelPdf = generateLotLabel(label);
			const labelData = labelPdf.output('arraybuffer');
			doc.addImage(Buffer.from(labelData), 'PNG', x, y, labelWidth - 10, labelHeight - 10);
		}
	});

	return doc;
}

export function generateWOLabel(woNumber: string, type: string, quantity: number): jsPDF {
	const doc = new jsPDF({
		orientation: 'portrait',
		unit: 'mm',
		format: [76, 50]
	});

	doc.setFontSize(8);
	doc.setFont('helvetica', 'bold');
	doc.text('WORK ORDER', 5, 8);

	doc.setFontSize(12);
	doc.text(woNumber, 5, 18);

	doc.setFontSize(8);
	doc.setFont('helvetica', 'normal');
	doc.text(`Type: ${type}`, 5, 26);
	doc.text(`Qty: ${quantity}`, 5, 32);

	doc.setFontSize(6);
	doc.text(new Date().toISOString().slice(0, 10), 5, 45);

	return doc;
}

export function generateSplitLabel(
	parentLot: string,
	childLot: string,
	productCode: string,
	quantity: number,
	splitNumber: number,
	totalSplits: number
): jsPDF {
	const doc = new jsPDF({
		orientation: 'portrait',
		unit: 'mm',
		format: [76, 50]
	});

	doc.setFontSize(7);
	doc.setFont('helvetica', 'bold');
	doc.text(productCode, 5, 7);

	doc.setFontSize(8);
	doc.text(childLot, 5, 14);

	doc.setFontSize(7);
	doc.setFont('helvetica', 'normal');
	doc.text(`Split ${splitNumber}/${totalSplits}`, 5, 20);
	doc.text(`Qty: ${quantity}`, 5, 25);
	doc.text(`Parent: ${parentLot.substring(0, 20)}`, 5, 30);

	doc.setFontSize(5);
	doc.text(new Date().toISOString().slice(0, 10), 5, 45);

	return doc;
}
