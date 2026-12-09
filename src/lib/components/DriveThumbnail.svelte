<script lang="ts">
	import { t } from '$lib/i18n/i18n.svelte';
	import { getPeer } from '$lib/sunnyconf/connection';
	import { loadThumbnail, type Camera } from '$lib/sunnyconf/drives';

	let {
		deviceId,
		route,
		segment,
		camera,
		available
	}: {
		deviceId: string;
		route: string;
		segment: number;
		camera: Camera;
		available: boolean;
	} = $props();

	let visible = $state(false);
	let imageUrl = $state('');
	let failed = $state(false);

	function watchThumbnail(node: HTMLElement) {
		if (typeof IntersectionObserver === 'undefined') {
			visible = true;
			return;
		}
		const observer = new IntersectionObserver(
			([entry]) => {
				if (entry?.isIntersecting) {
					visible = true;
					observer.disconnect();
				}
			},
			{ rootMargin: '160px' }
		);
		observer.observe(node);
		return { destroy: () => observer.disconnect() };
	}

	$effect(() => {
		const id = deviceId;
		const selectedRoute = route;
		const selectedSegment = segment;
		const selectedCamera = camera;
		imageUrl = '';
		failed = false;
		if (!visible || !available) return;

		const controller = new AbortController();
		let url = '';
		async function load() {
			try {
				const image = await loadThumbnail(
					getPeer(id),
					selectedRoute,
					selectedSegment,
					selectedCamera,
					controller.signal
				);
				if (controller.signal.aborted) return;
				url = URL.createObjectURL(image);
				imageUrl = url;
			} catch {
				if (!controller.signal.aborted) failed = true;
			}
		}

		void load();
		return () => {
			controller.abort();
			if (url) URL.revokeObjectURL(url);
		};
	});
</script>

<span class="relative grid aspect-video place-items-center bg-base-200" use:watchThumbnail>
	{#if !available || failed}
		<span class="text-xs">{t('No thumbnail')}</span>
	{:else if imageUrl}
		<img
			class="absolute inset-0 h-full w-full object-contain"
			src={imageUrl}
			alt=""
			onerror={() => (failed = true)}
		/>
	{/if}
</span>
