<script lang="ts">
	import LocationCaption from '../LocationCaption.svelte';
	import { onMount } from 'svelte';
	import { MediaQuery } from 'svelte/reactivity';
	import { theme } from '$lib/stores';
	import seattleDaySmall from '$lib/images/optimized/seattle-day-small.avif';
	import seattleNightSmall from '$lib/images/optimized/seattle-night-small.avif';
	import seattleDayPreview from '$lib/images/optimized/seattle-day.avif';
	import seattleNightPreview from '$lib/images/optimized/seattle-night.avif';
	import seattleDayPlate from '$lib/images/optimized/seattle-day.webp';
	import seattleNightPlate from '$lib/images/optimized/seattle-night.webp';
	import seattleDayWide from '$lib/images/optimized/seattle-day-wide.webp';
	import seattleDayWidePreview from '$lib/images/optimized/seattle-day-wide-preview.webp?inline';
	import seattleNightWide from '$lib/images/optimized/seattle-night-wide.webp';
	import seattleNightWidePreview from '$lib/images/optimized/seattle-night-wide-preview.webp?inline';
	import seattleMap from '$lib/images/optimized/seattle-map.svg';

	const daySources = seattleDaySmall + ' 420w, ' + seattleDayPreview + ' 640w';
	const nightSources = seattleNightSmall + ' 420w, ' + seattleNightPreview + ' 640w';
	const sizes = 'auto, (min-width: 62rem) 16.1rem, 48vw';
	// The expanded area becomes wider than the portrait when the hero splits into columns.
	const wideLayout = new MediaQuery('(min-width: 48rem)');

	interface HomeBlockProps {
		expanded: boolean;
		onexpand: (expanded: boolean) => void;
	}

	let { expanded, onexpand }: HomeBlockProps = $props();
	const mapId = $props.id();
	// The HTML can pick the system theme while the saved preference is loading.
	let hydrated = $state(false);
	onMount(() => {
		// A click before hydration opens the native map. Carry it into the animated card.
		const map = document.getElementById(mapId);
		if (map?.popover && map.matches(':popover-open')) toggle();
		hydrated = true;
		return () => window.clearTimeout(modelTimer);
	});
	let isDark = $derived($theme === 'dark');
	let reflectionImage = $derived(isDark ? seattleNightPlate : seattleDayPlate);
	let imageAlt = $derived(isDark ? 'Seattle skyline at night' : 'Seattle skyline during daytime');
	let hasOpened = $state(false);
	let modelRequested = $state(false);
	let modelTimer: number;
	let press = $state<{ x: number; y: number }>();
	let dragged = $state(false);

	// Give a quick click priority over starting WebGL on a cold page.
	function requestModel(delay = 120) {
		if (modelRequested) return;
		window.clearTimeout(modelTimer);
		modelTimer = window.setTimeout(() => (modelRequested = true), delay);
	}

	function startPress(event: PointerEvent) {
		press = { x: event.clientX, y: event.clientY };
		dragged = false;
	}

	function trackDrag(event: PointerEvent) {
		// Rotating the Space Needle can also generate a click on release.
		if (press && !dragged && Math.hypot(event.clientX - press.x, event.clientY - press.y) > 6) {
			modelRequested = true;
			dragged = true;
		}
	}

	function toggle(event?: MouseEvent) {
		if (dragged && event?.detail) return;
		hasOpened = true;
		requestModel(500);
		onexpand(!expanded);
	}

	function handleKey(event: KeyboardEvent) {
		if (expanded && event.key === 'Escape') onexpand(false);
	}
</script>

<svelte:window onkeydown={handleKey} />

<div class={['home-block', { expanded, dragging: press && dragged }]}>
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
			media={expanded && !wideLayout.current ? 'not all' : '(max-resolution: 2dppx)'}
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

	{#if wideLayout.current && (hasOpened || modelRequested)}
		<img
			class="panorama"
			style:background-image={`url("${isDark ? seattleNightWidePreview : seattleDayWidePreview}")`}
			src={isDark ? seattleNightWide : seattleDayWide}
			width="1659"
			height="948"
			alt=""
			decoding="async"
		/>
	{/if}

	{#if !hydrated || hasOpened}
		<img
			id={mapId}
			popover={hydrated ? undefined : 'auto'}
			loading={hydrated ? 'eager' : 'lazy'}
			class="home-map"
			src={isDark ? seattleMap + '#night' : seattleMap}
			alt={!hydrated || expanded
				? 'Map of central Seattle with Capitol Hill highlighted in green east of the Space Needle'
				: ''}
		/>
	{/if}

	<button
		type="button"
		class="home-toggle"
		popovertarget={hydrated ? undefined : mapId}
		aria-label={expanded ? 'Collapse Seattle, WA' : 'Expand Seattle, WA'}
		aria-expanded={hydrated ? expanded : undefined}
		onclick={toggle}
		onpointerenter={() => requestModel()}
		onpointerdown={startPress}
		onpointermove={trackDrag}
		onpointerup={() => (press = undefined)}
		onpointercancel={() => (press = undefined)}
	>
		<span class="home-model">
			{#if modelRequested}
				{#await import('$lib/components/hero/SpaceNeedleHeroModel.svelte') then { default: SpaceNeedleModel }}
					<SpaceNeedleModel {reflectionImage} reflectionIsDark={isDark} dragOnly={expanded} />
				{/await}
			{/if}
		</span>
		<span class="home-action" aria-hidden="true">
			<svg
				width="20"
				height="20"
				viewBox="0 0 24 24"
				fill="none"
				stroke="currentColor"
				stroke-width="2"
				stroke-linecap="round"
				stroke-linejoin="round"
			>
				{#if expanded}
					<path d="m6 6 12 12M6 18 18 6" />
				{:else}
					<path d="M14 4h6v6m0-6-6 6M10 20H4v-6m0 6 6-6" />
				{/if}
			</svg>
		</span>
	</button>

	<LocationCaption label="Home" city="Seattle, WA" {expanded} />
</div>

<style>
	/* Only animate opening and closing. Changes to the measured edges follow a resize directly. */
	@property --seattle-expansion {
		syntax: '<number>';
		inherits: true;
		initial-value: 0;
	}

	.home-block {
		--seattle-expansion: 0;
		position: absolute;
		top: calc(var(--seattle-top, 0px) * var(--seattle-expansion));
		right: calc(var(--seattle-right, 0px) * var(--seattle-expansion));
		bottom: 0;
		left: calc(var(--seattle-left, 0px) * var(--seattle-expansion));
		isolation: isolate;
		overflow: clip;
		border-radius: inherit;
		background: var(--card-bg);
	}

	@media (prefers-reduced-motion: no-preference) {
		.home-block {
			transition: --seattle-expansion 480ms cubic-bezier(0.22, 1, 0.36, 1);
		}
		.home-image,
		.panorama {
			transition:
				object-position 480ms cubic-bezier(0.22, 1, 0.36, 1),
				filter 200ms;
		}
		.home-model {
			transition: opacity 180ms;
		}
		.home-map {
			transition:
				filter 200ms,
				opacity 200ms;
		}
		.expanded .home-map {
			/* Let the card open halfway before bringing in the street labels. */
			transition-delay: 0s, 65ms;
		}
	}

	.home-image,
	.panorama {
		position: absolute;
		top: 0;
		left: 0;
		width: 100%;
		height: 100%;
		object-fit: cover;
		object-position: center 40%;
	}

	/* Match the compact crop at the start, then reveal the full-width skyline. */
	.panorama {
		background: center 40% / cover;
		opacity: min(1, calc(6 * var(--seattle-expansion)));
		transform-origin: center 40%;
		transform: scale(calc(1.5 - 0.5 * var(--seattle-expansion)));
	}

	.home-map {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		pointer-events: none;
		opacity: 0;
	}

	.expanded .home-map {
		opacity: 0.81;

		/* An already visible native preview stays visible through hydration. */
		@starting-style {
			opacity: 0;
		}
	}

	.home-map[popover] {
		display: none;
	}

	.home-map:popover-open {
		display: block;
		position: fixed;
		pointer-events: auto;
		width: min(68rem, 92vw);
		height: min(39rem, 76svh);
		margin: auto;
		border-radius: 1.5rem;
		opacity: 1;
	}

	@supports (position-area: center) {
		.home-map:popover-open {
			/* The preview is exactly over its button, so a second click can dismiss it. */
			position-area: center;
			pointer-events: none;
			width: anchor-size(width);
			height: anchor-size(height);
		}
	}

	.expanded {
		--seattle-expansion: 1;
		--needle-touch-action: pan-y pinch-zoom;
	}

	.expanded .home-image {
		object-position: center 18%;
	}

	/* Keep the skyline clear until the visitor rotates the model. */
	.expanded .home-model {
		opacity: 0;
	}

	.expanded.dragging .home-model {
		opacity: 1;
	}

	.expanded.dragging:has(:global(canvas)) :is(.home-image, .panorama, .home-map) {
		filter: brightness(0.6) blur(12px);
	}

	.home-toggle {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		display: grid;
		place-items: start end;
		padding: 0.75rem;
		border-radius: inherit;
		cursor: pointer;
	}

	.home-toggle:focus-visible {
		outline: 3px solid var(--transit-yellow-500);
		outline-offset: -5px;
	}

	.home-model {
		position: absolute;
		inset: 0;
		filter: drop-shadow(0 2rem 2.5rem rgb(0 0 0 / 0.32));
	}

	.home-action {
		position: sticky;
		top: calc(var(--site-header-height) + 0.75rem);
		display: grid;
		place-items: center;
		width: 2.75rem;
		height: 2.75rem;
		border-radius: 50%;
		color: white;
		background: rgb(4 9 21 / 65%);
	}

	@media (hover: hover) {
		.home-toggle:not([aria-expanded='true'], :hover, :focus-visible) .home-action {
			opacity: 0;
		}
	}
</style>
