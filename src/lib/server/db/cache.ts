interface CacheEntry<T> {
	data: T;
	timestamp: number;
}

export class SimpleCache<T> {
	private cache = new Map<string, CacheEntry<T>>();
	private ttl: number;

	constructor(ttlSeconds: number = 300) {
		this.ttl = ttlSeconds * 1000;
	}

	get(key: string): T | undefined {
		const entry = this.cache.get(key);
		if (!entry) return undefined;

		if (Date.now() - entry.timestamp > this.ttl) {
			this.cache.delete(key);
			return undefined;
		}

		return entry.data;
	}

	set(key: string, data: T): void {
		this.cache.set(key, { data, timestamp: Date.now() });
	}

	delete(key: string): void {
		this.cache.delete(key);
	}

	clear(): void {
		this.cache.clear();
	}

	has(key: string): boolean {
		const entry = this.cache.get(key);
		if (!entry) return false;

		if (Date.now() - entry.timestamp > this.ttl) {
			this.cache.delete(key);
			return false;
		}

		return true;
	}
}

export const productCache = new SimpleCache<any[]>(300);
export const productGroupCache = new SimpleCache<any[]>(300);
export const userCache = new SimpleCache<Record<number, string>>(300);
