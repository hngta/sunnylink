import { afterEach, expect, it, vi } from 'vitest';
import { decodeParamValue, encodeParamValue } from './device';
import { loadModelCatalog, modelBundles } from './modelCatalog';

const manifest = { bundles: [{ display_name: '测试', models: [] }] };
const url = 'https://example.com/models.json';
afterEach(() => vi.unstubAllGlobals());

it.each(['String', 'Json'] as const)(
	'uses %s device cache without a remote request',
	async (type) => {
		const key = 'ModelManager_ModelsCache';
		const value = encodeParamValue({ key, type, value: JSON.stringify(manifest) });
		const cached = decodeParamValue({ key, type, value });
		const fetch = vi.fn();
		vi.stubGlobal('fetch', fetch);
		expect(await loadModelCatalog(async () => modelBundles(cached), url)).toEqual(manifest.bundles);
		expect(fetch).not.toHaveBeenCalled();
	}
);

it('only falls back for the missing source', async () => {
	const fetch = vi.fn().mockResolvedValue(Response.json(JSON.stringify(manifest)));
	vi.stubGlobal('fetch', fetch);
	const results = await Promise.all([
		loadModelCatalog(async () => modelBundles(manifest), url + '?small'),
		loadModelCatalog(async () => modelBundles({ bundles: [] }), url)
	]);
	expect(results).toEqual([manifest.bundles, manifest.bundles]);
	expect(fetch).toHaveBeenCalledExactlyOnceWith(url, expect.anything());
});

it('tolerates invalid caches, missing URLs and failed remote responses', async () => {
	const fetch = vi.fn().mockResolvedValue(new Response(null, { status: 404 }));
	vi.stubGlobal('fetch', fetch);
	expect(await loadModelCatalog(async () => modelBundles('{'))).toBeNull();
	expect(await loadModelCatalog(async () => Promise.reject(new Error('offline')), url)).toBeNull();
	expect(fetch).toHaveBeenCalledTimes(1);
});
