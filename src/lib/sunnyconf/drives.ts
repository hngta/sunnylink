import { DeviceError, request, requestResponse, type Peer } from './connection';

export const cameras = {
	q: 'Road (standard)',
	road: 'Road (HD)',
	wide: 'Wide road (HD)',
	driver: 'Driver (HD)'
} as const;

export type Camera = keyof typeof cameras;
export interface Drive {
	route: string;
	start_unix: number;
	segs: number[];
	thumbs?: number[];
	segment_start_unix?: Record<string, number>;
}

export function listDrives(peer: Peer, signal: AbortSignal) {
	return request<{ drives: Drive[]; indexing?: { running?: boolean } }>(peer, '/drives', {
		signal
	});
}

function validateSegment(route: string, segment: number) {
	if (!/^[0-9a-f]{8}--[0-9a-f]{10}$/.test(route) || !Number.isSafeInteger(segment) || segment < 0) {
		throw new DeviceError('invalid_segment', 400);
	}
}

export async function loadThumbnail(
	peer: Pick<Peer, 'origin' | 'token'>,
	route: string,
	segment: number,
	camera: Camera,
	signal: AbortSignal
) {
	validateSegment(route, segment);
	const path = camera === 'q' ? `thumb/${segment}` : `thumb/${camera}/${segment}`;
	const response = await requestResponse(peer, `/drives/${route}/${path}`, {
		signal: AbortSignal.any([signal, AbortSignal.timeout(camera === 'q' ? 6500 : 15_000)])
	});
	return response.blob();
}

export async function loadVideo(
	peer: Pick<Peer, 'origin' | 'token'>,
	drive: Drive,
	camera: Camera,
	segment: number,
	signal: AbortSignal
) {
	validateSegment(drive.route, segment);
	const path = `/drives/${drive.route}`;
	try {
		const response = await requestResponse(peer, `${path}/video/${camera}/${segment}.mp4`, {
			// Allow time for a cold remux and HD transfer without extending the JSON request timeout.
			signal: AbortSignal.any([signal, AbortSignal.timeout(120_000)])
		});
		const blob = await response.blob();
		if (blob.size === 0 || blob.type !== 'video/mp4') throw new DeviceError('invalid_video', 502);
		return blob;
	} catch (error) {
		if (
			camera !== 'q' ||
			!(error instanceof DeviceError) ||
			!(
				(error.status === 404 && error.message === 'no_segment') ||
				(error.status === 500 && error.message === 'video_remux_failed')
			)
		) {
			throw error;
		}
	}

	signal.throwIfAborted();
	const response = await requestResponse(peer, `${path}/qcam/${segment}.ts`, {
		signal: AbortSignal.any([signal, AbortSignal.timeout(120_000)])
	});
	const transportStream = await response.arrayBuffer();
	const { remuxTransportStream } = await import('./drive-remux');
	signal.throwIfAborted();
	return remuxTransportStream(transportStream, signal);
}
