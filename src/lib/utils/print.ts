export async function printLot(lotId: number): Promise<{ success: boolean; error?: string }> {
	const formData = new FormData();
	formData.append('action', 'printLot');
	formData.append('lot_id', String(lotId));

	const response = await fetch('/api/print', { method: 'POST', body: formData });
	if (!response.ok) {
		const err = await response.text();
		return { success: false, error: err };
	}
	const blob = await response.blob();
	const url = URL.createObjectURL(blob);
	const a = document.createElement('a');
	a.href = url;
	a.download = `lot-${lotId}.pdf`;
	a.click();
	URL.revokeObjectURL(url);
	return { success: true };
}

export async function printLots(lotIds: number[]): Promise<{ success: boolean; error?: string }> {
	const formData = new FormData();
	formData.append('action', 'printLots');
	formData.append('lot_ids', lotIds.join(','));

	const response = await fetch('/api/print', { method: 'POST', body: formData });
	if (!response.ok) {
		const err = await response.text();
		return { success: false, error: err };
	}
	const blob = await response.blob();
	const url = URL.createObjectURL(blob);
	const a = document.createElement('a');
	a.href = url;
	a.download = 'labels.pdf';
	a.click();
	URL.revokeObjectURL(url);
	return { success: true };
}

export async function printWO(
	woNumber: string,
	woType: string,
	quantity: number
): Promise<{ success: boolean; error?: string }> {
	const formData = new FormData();
	formData.append('action', 'printWO');
	formData.append('wo_number', woNumber);
	formData.append('wo_type', woType);
	formData.append('quantity', String(quantity));

	const response = await fetch('/api/print', { method: 'POST', body: formData });
	if (!response.ok) {
		const err = await response.text();
		return { success: false, error: err };
	}
	const blob = await response.blob();
	const url = URL.createObjectURL(blob);
	const a = document.createElement('a');
	a.href = url;
	a.download = `${woNumber}.pdf`;
	a.click();
	URL.revokeObjectURL(url);
	return { success: true };
}

export async function printPlannedLabels(
	woId: number
): Promise<{ success: boolean; error?: string }> {
	const formData = new FormData();
	formData.append('action', 'printPlannedLabels');
	formData.append('wo_id', String(woId));

	const response = await fetch('/api/print', { method: 'POST', body: formData });
	if (!response.ok) {
		const err = await response.text();
		return { success: false, error: err };
	}
	const blob = await response.blob();
	const url = URL.createObjectURL(blob);
	const a = document.createElement('a');
	a.href = url;
	a.download = 'planned-labels.pdf';
	a.click();
	URL.revokeObjectURL(url);
	return { success: true };
}
