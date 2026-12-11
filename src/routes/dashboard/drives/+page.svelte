<script lang="ts">
	import { tick } from 'svelte';
	import DriveThumbnail from '$lib/components/DriveThumbnail.svelte';
	import PageHeader from '$lib/components/PageHeader.svelte';
	import { deviceState } from '$lib/stores/device.svelte';
	import { DeviceError, getPeer } from '$lib/sunnyconf/connection';
	import { cameras, listDrives, loadVideo, type Camera, type Drive } from '$lib/sunnyconf/drives';
	import { locale, t } from '$lib/i18n/i18n.svelte';

	let deviceId = $derived(deviceState.selectedDeviceId);
	let drives = $state<Drive[]>([]);
	let indexing = $state(false);
	let listLoading = $state(false);
	let listError = $state('');
	let listRevision = $state(0);
	let day = $state<string>();
	let days = $derived(groupSegments(drives));
	let recordingDates = $derived([...days.keys()].filter((date) => date !== 'unknown'));
	let daySegments = $derived(days.get(day ?? '') ?? []);
	let player = $state<HTMLElement>();
	let route = $state('');
	let drive = $derived(drives.find((item) => item.route === route));
	let segment = $state<number | undefined>();
	let camera = $state<Camera>('q');
	let videoRevision = $state(0);
	let playbackError = $state(false);
	let videoLoading = $state(false);
	let videoError = $state('');
	let videoUrl = $state('');

	function errorMessage(error: unknown, kind: 'list' | 'video') {
		if (error instanceof DeviceError) {
			if (error.status === 401 || error.status === 403) {
				return 'The device rejected the pairing credentials. Pair the device again.';
			}
			if (kind === 'video' && error.status === 500 && error.message === 'video_remux_failed') {
				return 'The recording file exists, but the device could not package it as MP4.';
			}
			if (error.status === 404 && error.message !== 'device_not_paired') {
				return kind === 'list'
					? 'This SunnyConf version does not provide the recordings API.'
					: 'Video is unavailable for this segment and camera.';
			}
		}
		return kind === 'list'
			? 'Could not load recordings. Check the device connection and try again.'
			: 'Could not load video. Check the device connection and try again.';
	}

	type Recording = { drive: Drive; segment: number; time: number };

	function groupSegments(drives: Drive[]) {
		const groups = new Map<string, Recording[]>();
		for (const drive of drives) {
			const first = drive.segs.reduce((min, value) => Math.min(min, value), Infinity);
			for (const segment of drive.segs) {
				// Older SunnyConf versions only provide the route start time.
				const start =
					drive.segment_start_unix?.[segment] ??
					(drive.start_unix > 0 ? drive.start_unix + (segment - first) * 60 : 0);
				const time = start > 0 ? Math.round(start * 1000) : 0;
				const date = new Date(time);
				const day =
					time && Number.isFinite(date.getTime())
						? [date.getFullYear(), date.getMonth() + 1, date.getDate()]
								.map((value) => String(value).padStart(2, '0'))
								.join('-')
						: 'unknown';
				const recordings = groups.get(day) ?? [];
				recordings.push({ drive, segment, time: Number.isFinite(date.getTime()) ? time : 0 });
				groups.set(day, recordings);
			}
		}
		return new Map(
			[...groups]
				.sort(([a], [b]) =>
					a === b ? 0 : a === 'unknown' ? 1 : b === 'unknown' ? -1 : b.localeCompare(a)
				)
				.map(([day, recordings]) => [
					day,
					recordings.sort((a, b) => b.time - a.time || b.segment - a.segment)
				])
		);
	}

	function formatTime(time: number) {
		return new Date(time).toLocaleTimeString(locale.language === 'zh' ? 'zh-CN' : 'en', {
			hour: '2-digit',
			minute: '2-digit'
		});
	}

	function selectDay(next: string) {
		day = next;
		route = '';
		segment = undefined;
	}

	async function play(recording: Recording) {
		route = recording.drive.route;
		segment = recording.segment;
		await tick();
		player?.focus();
	}

	$effect(() => {
		const id = deviceId;
		void listRevision;
		const controller = new AbortController();
		drives = [];
		route = '';
		segment = undefined;
		indexing = false;
		listError = '';
		listLoading = !!id;
		if (!id) return;

		async function refresh(id: string) {
			try {
				const result = await listDrives(getPeer(id), controller.signal);
				if (controller.signal.aborted) return;
				drives = result.drives;
				const available = groupSegments(result.drives);
				if (!day || !available.has(day)) day = available.keys().next().value;
				indexing = !!result.indexing?.running;
			} catch (error) {
				if (!controller.signal.aborted) listError = errorMessage(error, 'list');
			} finally {
				if (!controller.signal.aborted) listLoading = false;
			}
		}

		void refresh(id);
		return () => controller.abort();
	});

	$effect(() => {
		const id = deviceId;
		const selectedDrive = drive;
		const selectedSegment = segment;
		const selectedCamera = camera;
		void videoRevision;
		videoUrl = '';
		videoLoading = false;
		videoError = '';
		playbackError = false;
		if (!id || !selectedDrive || selectedSegment === undefined) return;

		const controller = new AbortController();
		let url = '';
		videoLoading = true;

		async function load(id: string, drive: Drive, segment: number) {
			try {
				const video = await loadVideo(
					getPeer(id),
					drive,
					selectedCamera,
					segment,
					controller.signal
				);
				if (controller.signal.aborted) return;
				url = URL.createObjectURL(video);
				videoUrl = url;
			} catch (error) {
				if (!controller.signal.aborted) videoError = errorMessage(error, 'video');
			} finally {
				if (!controller.signal.aborted) videoLoading = false;
			}
		}

		void load(id, selectedDrive, selectedSegment);
		return () => {
			controller.abort();
			if (url) URL.revokeObjectURL(url);
		};
	});
</script>

<div class="mx-auto max-w-2xl space-y-5 px-4 py-6">
	<PageHeader title={t('Drive recordings')} backLabel={t('Dashboard')} backHref="/dashboard" />

	<section
		class="space-y-4 rounded-xl border border-[var(--sl-border)] bg-[var(--sl-bg-surface)] p-4"
	>
		<button class="btn btn-outline btn-sm" onclick={() => listRevision++} disabled={listLoading}>
			{t('Refresh recordings')}
		</button>
		{#if listLoading}
			<p role="status">{t('Loading recordings…')}</p>
		{:else if listError}
			<p role="alert">{t(listError)}</p>
		{:else}
			{#if indexing}
				<p role="status">
					{t('The device is indexing recordings. Refresh to see newly indexed trips.')}
				</p>
			{/if}
			{#if days.size === 0}
				{#if !indexing}<p>{t('No drive recordings found.')}</p>{/if}
			{:else}
				<div class="grid gap-3 sm:grid-cols-2">
					<div class="grid gap-1">
						<label for="drive-date">{t('Recording date')}</label>
						<input
							id="drive-date"
							type="date"
							class="input w-full min-w-0"
							value={day === 'unknown' ? '' : (day ?? '')}
							min={recordingDates.at(-1)}
							max={recordingDates[0]}
							disabled={recordingDates.length === 0}
							onchange={(event) => selectDay(event.currentTarget.value)}
						/>
						{#if days.has('unknown')}
							<button
								type="button"
								class="btn justify-self-start btn-outline btn-sm"
								aria-pressed={day === 'unknown'}
								onclick={() => selectDay('unknown')}
							>
								{t('Unknown recording date')}
							</button>
						{/if}
					</div>
					<div class="grid gap-1">
						<label for="drive-camera">{t('Camera')}</label>
						<select id="drive-camera" class="select w-full" bind:value={camera}>
							{#each Object.entries(cameras) as [value, label] (value)}
								<option {value}>{t(label)}</option>
							{/each}
						</select>
					</div>
				</div>
			{/if}
		{/if}

		{#if drive && segment !== undefined}
			<h2 bind:this={player} tabindex="-1" class="font-semibold">
				{t('Segment {number}', { number: segment + 1 })}
			</h2>
			{#if videoLoading}
				<p role="status">{t('Loading video…')}</p>
			{:else if videoError}
				<p role="alert">{t(videoError)}</p>
				<button class="btn btn-outline btn-sm" onclick={() => videoRevision++}
					>{t('Retry video')}</button
				>
			{:else if videoUrl}
				{#if playbackError}
					<p role="status">
						{t('This browser could not play this video. You can still download the MP4.')}
					</p>
				{:else}
					<!-- Device recordings do not include caption tracks. -->
					<!-- svelte-ignore a11y_media_has_caption -->
					<video
						class="aspect-video w-full rounded-lg bg-black"
						controls
						playsinline
						src={videoUrl}
						onerror={() => (playbackError = true)}
					></video>
				{/if}
				<a
					class="btn btn-primary"
					href={videoUrl}
					download={drive.route + '-' + camera + '-' + segment + '.mp4'}
				>
					{t('Download MP4')}
				</a>
			{/if}
		{/if}
		{#if !listLoading && !listError && deviceId && days.size > 0}
			{#if daySegments.length === 0}
				<p role="status">{t('No recordings for this date.')}</p>
			{/if}
			{#key deviceId}
				<ul class="grid grid-cols-2 gap-3 sm:grid-cols-3">
					{#each daySegments as recording (recording.drive.route + '/' + recording.segment)}
						<li>
							<button
								class="w-full overflow-hidden rounded-lg border border-[var(--sl-border)] text-start hover:border-primary focus-visible:outline-2"
								aria-pressed={recording.drive.route === route && recording.segment === segment}
								onclick={() => play(recording)}
							>
								<DriveThumbnail
									{deviceId}
									route={recording.drive.route}
									segment={recording.segment}
									{camera}
									available={camera !== 'q' ||
										(recording.drive.thumbs?.includes(recording.segment) ?? true)}
								/>
								<span class="flex flex-wrap items-center justify-between gap-x-2 px-2 py-2 text-sm">
									<span>{t('Segment {number}', { number: recording.segment + 1 })}</span>
									<span>{recording.time ? formatTime(recording.time) : recording.drive.route}</span>
								</span>
							</button>
						</li>
					{/each}
				</ul>
			{/key}
		{/if}
	</section>
</div>
