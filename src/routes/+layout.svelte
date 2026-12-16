<script lang="ts">
	import '../app.css';
	import { theme } from '$lib/stores';
	import { onMount } from 'svelte';
	import { inject, pageview } from '@vercel/analytics';
	import { injectSpeedInsights } from '@vercel/speed-insights/sveltekit-next';
	import { afterNavigate } from '$app/navigation';
	import { asset } from '$app/paths';
	import { publicUrl, rssPath } from '$lib/articles';
	import AchievementInterlude from '$lib/components/blocks/AchievementInterlude.svelte';
	import { achievementsStore } from '$lib/stores/achievementsStore.svelte';
	import StickerLayer from '$lib/components/stickers/StickerLayer.svelte';
	import SiteHeader from '$lib/components/ui/SiteHeader.svelte';
	import { browser, dev } from '$app/env';

	let { children } = $props();

	// Keep debug scripts off the dev server and local previews.
	if (browser && !dev && !['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)) {
		// The Analytics SvelteKit 2 entry point still depends on the removed $app/stores.
		inject(
			{
				framework: 'sveltekit',
				disableAutoTrack: true,
				basePath: import.meta.env.VITE_VERCEL_OBSERVABILITY_BASEPATH
			},
			import.meta.env.VITE_VERCEL_OBSERVABILITY_CLIENT_CONFIG
		);
		afterNavigate(({ to }) => {
			if (to?.route.id) pageview({ route: to.route.id, path: to.url.pathname });
		});
		injectSpeedInsights();
	}

	onMount(() => {
		achievementsStore.init();
		return theme.init();
	});
</script>

<svelte:head>
	<link rel="icon" type="image/png" href={asset('favicon.png')} />
	<link
		rel="alternate"
		type="application/rss+xml"
		title="EMZINNIA articles"
		href={publicUrl(rssPath)}
	/>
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
