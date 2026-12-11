<script lang="ts">
	import { onDestroy } from 'svelte';
	import { t } from '$lib/i18n/i18n.svelte';
	import { getPeer, request } from '$lib/sunnyconf/connection';

	let { deviceId }: { deviceId: string } = $props();
	let loading = $state(false);
	let failed = $state(false);
	let controller: AbortController | undefined;

	async function exportConfig() {
		const pending = new AbortController();
		controller = pending;
		loading = true;
		failed = false;
		try {
			const backup = await request<{ sunnyconf_backup: number }>(getPeer(deviceId), '/backup', {
				signal: pending.signal
			});
			if (pending.signal.aborted) return;
			if (backup?.sunnyconf_backup !== 1) throw new Error('Invalid SunnyConf backup');
			const url = URL.createObjectURL(
				new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' })
			);
			const link = document.createElement('a');
			link.href = url;
			link.download = `sunnyconf-settings-${new Date().toISOString().slice(0, 10)}.json`;
			link.hidden = true;
			document.body.append(link);
			try {
				link.click();
			} finally {
				link.remove();
				// Give the browser time to open the blob before releasing it.
				setTimeout(() => URL.revokeObjectURL(url), 1000);
			}
		} catch {
			if (!pending.signal.aborted) failed = true;
		} finally {
			if (!pending.signal.aborted) loading = false;
		}
	}

	onDestroy(() => {
		controller?.abort();
	});
</script>

<button type="button" class="btn btn-outline btn-sm" disabled={loading} onclick={exportConfig}>
	{t(loading ? 'Reading device settings…' : 'Export Settings JSON')}
</button>
{#if failed}
	<p class="mt-2 text-sm text-error" role="alert">
		{t('Could not export settings. Check the device connection and try again.')}
	</p>
{/if}
