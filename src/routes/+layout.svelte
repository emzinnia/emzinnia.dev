<script lang="ts">
	import '../app.css';
	import { theme } from '$lib/stores';
	import { onMount } from 'svelte';
	import { injectAnalytics } from '@vercel/analytics/sveltekit';
	import { injectSpeedInsights } from '@vercel/speed-insights/sveltekit';
	import { asset } from '$app/paths';
	import AchievementInterlude from '$lib/components/blocks/AchievementInterlude.svelte';
	import { achievementsStore } from '$lib/stores/achievementsStore.svelte';
	import StickerLayer from '$lib/components/stickers/StickerLayer.svelte';
	import SiteHeader from '$lib/components/ui/SiteHeader.svelte';
	import { browser, dev } from '$app/environment';

	let { children } = $props();

	// Local previews have no Vercel endpoints and should not produce analytics events.
	const localPreview =
		browser && !dev && ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
	if (browser && !localPreview) {
		injectAnalytics({ mode: dev ? 'development' : 'production' });
		injectSpeedInsights();
	}

	onMount(() => {
		achievementsStore.init();
		return theme.init();
	});
</script>

<svelte:head>
	<link rel="icon" type="image/png" href={asset('/favicon.png')} />
	<script>
		(function () {
			const root = document.documentElement;
			let stored;
			try {
				stored = localStorage.getItem('theme');
				const settings = JSON.parse(localStorage.getItem('emzinnia:user-settings'));
				if (settings?.theme === 'light' || settings?.theme === 'dark') stored = settings.theme;
			} catch {}
			const automatic = stored !== 'light' && stored !== 'dark';
			root.toggleAttribute('data-system-theme', automatic);
			root.classList.toggle(
				'dark',
				automatic ? window.matchMedia('(prefers-color-scheme: dark)').matches : stored === 'dark'
			);
		})();
	</script>
</svelte:head>

<SiteHeader />

<main>
	{@render children()}
</main>

<StickerLayer />

{#if achievementsStore.activeInterlude}
	<AchievementInterlude
		achievementName={achievementsStore.getName(achievementsStore.activeInterlude.id)}
		interludeKey={achievementsStore.activeInterlude.key}
	/>
{/if}

<style>
	main {
		min-height: calc(100svh - var(--site-header-height, 4rem));
	}
</style>
