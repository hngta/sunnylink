<script lang="ts">
	import { onDestroy } from 'svelte';
	import { t } from '$lib/i18n/i18n.svelte';
	import { getPeer, request } from '$lib/sunnyconf/connection';

	let { deviceId }: { deviceId: string } = $props();
	let loading = $state(false);
	let failed = $state(false);
	let url = $state('');
	let filename = $state('');
	let controller: AbortController | undefined;

	async function prepareExport() {
		const pending = new AbortController();
		controller = pending;
		if (url) URL.revokeObjectURL(url);
		url = '';
		loading = true;
		failed = false;
		try {
			const backup = await request<{ sunnyconf_backup: number }>(getPeer(deviceId), '/backup', {
				signal: pending.signal
			});
			if (pending.signal.aborted) return;
			if (backup?.sunnyconf_backup !== 1) throw new Error('Invalid SunnyConf backup');
			filename = `sunnyconf-settings-${new Date().toISOString().slice(0, 10)}.json`;
			url = URL.createObjectURL(
				new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' })
			);
		} catch {
			if (!pending.signal.aborted) failed = true;
		} finally {
			if (!pending.signal.aborted) loading = false;
		}
	}

	onDestroy(() => {
		controller?.abort();
		if (url) URL.revokeObjectURL(url);
	});
</script>

<div class="flex flex-wrap items-center gap-2">
	<button type="button" class="btn btn-outline btn-sm" disabled={loading} onclick={prepareExport}>
		{t(loading ? 'Reading device settings…' : 'Export Settings JSON')}
	</button>
	{#if url}
		<a class="btn btn-sm btn-primary" href={url} download={filename}>{t('Download JSON')}</a>
	{/if}
</div>
{#if failed}
	<p class="mt-2 text-sm text-error" role="alert">
		{t('Could not export settings. Check the device connection and try again.')}
	</p>
{/if}
