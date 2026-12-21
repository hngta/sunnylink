import { isModelManifest, type ModelBundle } from '$lib/types/models';

export function modelBundles(value: unknown): ModelBundle[] | null {
	if (typeof value === 'string') {
		try {
			value = JSON.parse(value);
		} catch {
			return null;
		}
	}
	return isModelManifest(value) && value.bundles.length ? value.bundles : null;
}

// Each source falls back independently; never replace a valid device catalog with a remote one.
export async function loadModelCatalog(
	readCache: () => Promise<ModelBundle[] | null>,
	url?: string
): Promise<ModelBundle[] | null> {
	const cached = await readCache().catch(() => null);
	if (cached?.length) return cached;
	if (!url) return null;

	const controller = new AbortController();
	const timeout = setTimeout(() => controller.abort(), 15_000);
	try {
		const response = await fetch(url, { signal: controller.signal });
		return response.ok ? modelBundles(await response.json()) : null;
	} catch (error) {
		console.warn('Model catalog unavailable:', error);
		return null;
	} finally {
		clearTimeout(timeout);
	}
}
