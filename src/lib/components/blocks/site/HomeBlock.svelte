<script lang="ts">
	import type { Component } from 'svelte';
	import type { Attachment } from 'svelte/attachments';
	import { theme } from '$lib/stores';
	import seattleDayPlate from '$lib/images/optimized/seattle-day.webp';
	import seattleNightPlate from '$lib/images/optimized/seattle-night.webp';

	interface HomeBlockProps {
		class?: string;
	}

	let { class: className }: HomeBlockProps = $props();
	let isDark = $derived($theme === 'dark');
	let reflectionImage = $derived(isDark ? seattleNightPlate : seattleDayPlate);
	let imageAlt = $derived(isDark ? 'Seattle skyline at night' : 'Seattle skyline during daytime');
	let SpaceNeedleModel = $state<Component<{
		variant: 'overlay';
		reflectionImage: string;
		reflectionIsDark: boolean;
	}> | null>(null);
	let isLoadingModel = false;

	async function loadModel() {
		if (SpaceNeedleModel || isLoadingModel) return;

		isLoadingModel = true;
		const module = await import('$lib/components/hero/SpaceNeedleHeroModel.svelte');
		SpaceNeedleModel = module.default;
	}

	const loadModelOnIntent: Attachment<HTMLDivElement> = (element) => {
		const handleIntent = () => void loadModel();
		element.addEventListener('pointerenter', handleIntent, { once: true });
		element.addEventListener('pointerdown', handleIntent, { once: true });
		element.addEventListener('focusin', handleIntent, { once: true });

		return () => {
			element.removeEventListener('pointerenter', handleIntent);
			element.removeEventListener('pointerdown', handleIntent);
			element.removeEventListener('focusin', handleIntent);
		};
	};
</script>

<div
	class="home-block relative overflow-hidden rounded-lg border border-(--border-color) {className}"
>
	<img
		src={reflectionImage}
		alt={imageAlt}
		class="home-image"
		width="1200"
		height="1800"
		decoding="async"
		fetchpriority="high"
	/>

	<div {@attach loadModelOnIntent} class="home-model" aria-label="Interactive Space Needle model">
		{#if SpaceNeedleModel}
			<SpaceNeedleModel variant="overlay" {reflectionImage} reflectionIsDark={isDark} />
		{/if}
	</div>

	<div
		class="pointer-events-none absolute inset-0 z-20 bg-gradient-to-t from-black/60 via-black/10 to-transparent"
	></div>

	<div class="pointer-events-none absolute inset-0 z-30 flex items-end justify-between p-5">
		<span class="font-serif text-xl text-white drop-shadow-lg">Home</span>
		<span class="font-serif text-lg text-white/90 drop-shadow-lg">Seattle, WA</span>
	</div>
</div>

<style>
	.home-block {
		aspect-ratio: 4 / 3;
		background: var(--card-bg);
	}

	/* When spanning rows, fill the full height instead of using aspect-ratio */
	:global(.md\:row-span-2).home-block {
		aspect-ratio: unset;
		height: 100%;
	}

	@media (min-width: 48rem) {
		:global(.md\:row-span-2).home-block {
			aspect-ratio: unset;
			height: 100%;
		}
	}

	.home-image {
		position: absolute;
		top: 0;
		left: 0;
		width: 100%;
		height: 100%;
		object-fit: cover;
		object-position: center 40%;
		opacity: 1;
		transition: opacity 0.6s ease-in-out;
	}

	.home-model {
		position: absolute;
		inset: 0;
		z-index: 10;
		opacity: 1;
		filter: drop-shadow(0 2rem 2.5rem rgb(0 0 0 / 0.32));
		pointer-events: auto;
	}
</style>
