export function loadRecord(key: string, version: number): Record<string, unknown> | undefined {
	try {
		const record = JSON.parse(localStorage.getItem(key) ?? 'null');
		if (record?.version === version) return record;
	} catch {
		// Start fresh when storage is blocked or the record is malformed.
	}
}

export function saveRecord(key: string, version: number, data: object) {
	try {
		localStorage.setItem(key, JSON.stringify({ version, ...data }));
	} catch {
		// Blocked or full storage only costs persistence. The page keeps working.
	}
}
