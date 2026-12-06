import {
	BufferSource,
	BufferTarget,
	Conversion,
	Input,
	MPEG_TS,
	Mp4OutputFormat,
	Output
} from 'mediabunny';
import { DeviceError } from './connection';

export async function remuxTransportStream(
	buffer: ArrayBuffer,
	signal: AbortSignal
): Promise<Blob> {
	const input = new Input({ source: new BufferSource(buffer), formats: [MPEG_TS] });
	const target = new BufferTarget();
	const output = new Output({
		format: new Mp4OutputFormat({ fastStart: 'in-memory' }),
		target
	});
	try {
		const conversion = await Conversion.init({
			input,
			output,
			copy: { mode: 'forced' },
			showWarnings: false
		});
		signal.throwIfAborted();
		if (!conversion.isValid || !output.tracks.some((track) => track.type === 'video')) {
			throw new DeviceError('invalid_video', 502);
		}
		await conversion.execute({ pauseSignal: signal });
		signal.throwIfAborted();
		if (!target.buffer?.byteLength) throw new DeviceError('invalid_video', 502);
		return new Blob([target.buffer], { type: 'video/mp4' });
	} finally {
		input.dispose();
	}
}
