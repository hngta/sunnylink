import { afterEach, expect, it, vi } from 'vitest';
import { loadThumbnail, loadVideo } from './drives';

const peer = { origin: 'http://device.test:8765', token: 'test-token' };
const drive = { route: '00000000--123456789a', start_unix: 0, segs: [25] };
const signal = new AbortController().signal;

vi.mock('./drive-remux', () => ({
	remuxTransportStream: (buffer: ArrayBuffer) => new Blob([buffer], { type: 'video/mp4' })
}));

afterEach(() => vi.unstubAllGlobals());

it('fetches a segment thumbnail through the paired device without requesting video', async () => {
	const fetch = vi
		.fn()
		.mockResolvedValue(new Response(new Blob(['thumbnail'], { type: 'image/jpeg' })));
	vi.stubGlobal('fetch', fetch);

	const image = await loadThumbnail(peer, drive.route, 25, 'q', signal);

	expect(image.type).toBe('image/jpeg');
	expect(fetch).toHaveBeenCalledTimes(1);
	expect(fetch.mock.calls[0]?.[0]).toBe(`${peer.origin}/drives/${drive.route}/thumb/25`);
	expect(new Headers(fetch.mock.calls[0]?.[1].headers).get('Authorization')).toBe(
		'Bearer test-token'
	);
});

it.each(['road', 'wide', 'driver'] as const)(
	'requests only the selected %s preview',
	async (camera) => {
		const fetch = vi.fn().mockResolvedValue(Response.json({ error: 'no_thumb' }, { status: 404 }));
		vi.stubGlobal('fetch', fetch);

		await expect(loadThumbnail(peer, drive.route, 25, camera, signal)).rejects.toMatchObject({
			status: 404
		});
		expect(fetch.mock.calls.map(([url]) => url)).toEqual([
			`${peer.origin}/drives/${drive.route}/thumb/${camera}/25`
		]);
	}
);

it.each([
	[404, 'no_segment'],
	[500, 'video_remux_failed']
] as const)('fetches raw standard-definition video after HTTP %s (%s)', async (status, error) => {
	const fetch = vi
		.fn()
		.mockResolvedValueOnce(Response.json({ error }, { status }))
		.mockResolvedValueOnce(new Response(new Uint8Array([0x47])));
	vi.stubGlobal('fetch', fetch);

	const video = await loadVideo(peer, drive, 'q', 25, signal);
	expect(video.type).toBe('video/mp4');
	expect(new Uint8Array(await video.arrayBuffer())).toEqual(new Uint8Array([0x47]));
	expect(fetch.mock.calls.map(([url]) => url)).toEqual([
		`${peer.origin}/drives/${drive.route}/video/q/25.mp4`,
		`${peer.origin}/drives/${drive.route}/qcam/25.ts`
	]);
	for (const [, init] of fetch.mock.calls) {
		expect(new Headers(init.headers).get('Authorization')).toBe('Bearer test-token');
	}
});

it('preserves the original MP4 download when the device provides one', async () => {
	const blob = new Blob(['video'], { type: 'video/mp4' });
	const fetch = vi.fn().mockResolvedValue(new Response(blob));
	vi.stubGlobal('fetch', fetch);
	const video = await loadVideo(peer, drive, 'q', 25, signal);
	expect(video.type).toBe('video/mp4');
	expect(await video.text()).toBe('video');
	expect(fetch).toHaveBeenCalledTimes(1);
});

it.each([
	['q', 401, 'unauthorized'],
	['q', 403, 'forbidden'],
	['q', 404, 'not_found'],
	['road', 404, 'no_segment'],
	['road', 500, 'video_remux_failed']
] as const)('does not fall back from %s on HTTP %s (%s)', async (camera, status, error) => {
	const fetch = vi.fn().mockResolvedValue(Response.json({ error }, { status }));
	vi.stubGlobal('fetch', fetch);
	await expect(loadVideo(peer, drive, camera, 25, signal)).rejects.toMatchObject({
		status,
		message: error
	});
	expect(fetch).toHaveBeenCalledTimes(1);
});
