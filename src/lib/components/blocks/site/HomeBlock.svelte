<script lang="ts">
	import LocationCaption from '../LocationCaption.svelte';
	import { onMount } from 'svelte';
	import { theme } from '$lib/stores';
	import seattleDaySmall from '$lib/images/optimized/seattle-day-small.avif';
	import seattleNightSmall from '$lib/images/optimized/seattle-night-small.avif';
	import seattleDayPreview from '$lib/images/optimized/seattle-day.avif';
	import seattleNightPreview from '$lib/images/optimized/seattle-night.avif';
	import seattleDayPlate from '$lib/images/optimized/seattle-day.webp';
	import seattleNightPlate from '$lib/images/optimized/seattle-night.webp';

	const daySources = seattleDaySmall + ' 420w, ' + seattleDayPreview + ' 640w';
	const nightSources = seattleNightSmall + ' 420w, ' + seattleNightPreview + ' 640w';
	const sizes = 'auto, (min-width: 62rem) 16.1rem, 48vw';

	interface HomeBlockProps {
		class?: string;
	}

	let { class: className }: HomeBlockProps = $props();
	// The HTML can pick the system theme while the saved preference is loading.
	let hydrated = $state(false);
	onMount(() => {
		hydrated = true;
	});
	let isDark = $derived($theme === 'dark');
	let reflectionImage = $derived(isDark ? seattleNightPlate : seattleDayPlate);
	let imageAlt = $derived(isDark ? 'Seattle skyline at night' : 'Seattle skyline during daytime');
	let modelRequested = $state(false);

	function requestModel() {
		modelRequested = true;
	}
</script>

<div class="home-block relative overflow-hidden rounded-3xl {className}">
	<picture>
		{#if !hydrated}
			<source
				media="(prefers-color-scheme: dark) and (max-resolution: 2dppx)"
				type="image/avif"
				srcset={nightSources}
				{sizes}
			/>
			<source media="(prefers-color-scheme: dark)" srcset={seattleNightPlate} />
		{/if}
		<source
			srcset={isDark ? nightSources : daySources}
			{sizes}
			type="image/avif"
			media="(max-resolution: 2dppx)"
		/>
		<img
			src={reflectionImage}
			alt={imageAlt}
			class="home-image"
			width="900"
			height="1350"
			decoding="async"
			loading="lazy"
			fetchpriority="low"
		/>
	</picture>

	<div
		onpointerenter={requestModel}
		onpointerdown={requestModel}
		onfocusin={requestModel}
		class="home-model"
		role="group"
		aria-label="Interactive Space Needle model"
	>
		{#if modelRequested}
			{#await import('$lib/components/hero/SpaceNeedleHeroModel.svelte') then { default: SpaceNeedleModel }}
				<SpaceNeedleModel {reflectionImage} reflectionIsDark={isDark} />
			{/await}
		{/if}
	</div>

	<LocationCaption label="Home" city="Seattle, WA" />
</div>

<style>
	.home-block {
		background: var(--card-bg);
	}

	.home-image {
		position: absolute;
		top: 0;
		left: 0;
		width: 100%;
		height: 100%;
		object-fit: cover;
		object-position: center 40%;
	}

	.home-model {
		position: absolute;
		inset: 0;
		z-index: 10;
		filter: drop-shadow(0 2rem 2.5rem rgb(0 0 0 / 0.32));
	}
</style>
