<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import AchievementBlock from '$lib/components/blocks/AchievementBlock.svelte';
	import ArtworkBlock from '$lib/components/blocks/ArtworkBlock.svelte';
	import DeferredHomepageBlock from '$lib/components/blocks/DeferredHomepageBlock.svelte';
	import DiscoBlock from '$lib/components/blocks/DiscoBlock.svelte';
	import DoodleBlock from '$lib/components/blocks/DoodleBlock.svelte';
	import PokemonBlock from '$lib/components/blocks/PokemonBlock.svelte';
	import VisitorCounterBlock from '$lib/components/blocks/VisitorCounterBlock.svelte';
	import WelcomeInternetBlock from '$lib/components/blocks/WelcomeInternetBlock.svelte';
	import HomeBlock from '$lib/components/blocks/site/HomeBlock.svelte';
	import { counterEditor } from '$lib/components/editor/counters/variants';
	import { homepageBlocks } from '$lib/registry/homepage';
	import { homepageBlocksStore } from '$lib/stores/homepageBlocksStore.svelte';
	import FearAndRespectTile from './article/fear-and-respect/Tile.svelte';
	import RedesigningArticle from './article/redesigning-article/RedesigningArticle.svelte';

	let seattleExpanded = $state(false);

	// The grid cell keeps its place. Only the card inside it grows over the earlier rows.
	function expandSeattle(grid: HTMLElement) {
		const slot = grid.querySelector<HTMLElement>('[data-kind="home"]');
		const hero = grid.querySelector('[data-kind="welcome-internet"]') ?? grid.firstElementChild;
		if (!slot || !hero) return;

		const others = Array.from(grid.children).filter(
			(item): item is HTMLElement => item instanceof HTMLElement && item !== slot && !item.inert
		);
		const measure = () => {
			const cell = slot.getBoundingClientRect();
			const start = hero.getBoundingClientRect();
			// On two-column layouts Seattle shares its row with Houston, below the full-width hero.
			const end = grid.getBoundingClientRect().right;
			const covered = others.map((item) => item.getBoundingClientRect().top < cell.bottom);
			slot.style.setProperty('--seattle-top', `${start.top - cell.top}px`);
			slot.style.setProperty('--seattle-left', `${start.left - cell.left}px`);
			slot.style.setProperty('--seattle-right', `${cell.right - end}px`);
			others.forEach((item, index) => (item.inert = covered[index]));
		};
		measure();
		const observer = new ResizeObserver(measure);
		observer.observe(slot);
		observer.observe(grid);
		observer.observe(hero);
		return () => {
			observer.disconnect();
			// Keep the measured offsets for the reverse transition back into the cell.
			for (const item of others) item.inert = false;
		};
	}

	const preview = $derived.by(() => {
		if (!counterEditor) return;
		const requested = page.url.searchParams.get('counter');
		return counterEditor.variants.find(({ id }) => id === requested)?.id;
	});
	// An explicit preview can show a hidden counter without changing the editor's saved choices.
	const blocks = $derived(
		preview
			? homepageBlocks.filter(
					(block) => block.kind === 'visitor-counter' || homepageBlocksStore.isVisible(block.id)
				)
			: homepageBlocksStore.visibleBlocks
	);

	onMount(() => {
		homepageBlocksStore.init();
	});
</script>

<svelte:head>
	<title>EMZINNIA</title>
	<meta
		name="description"
		content="Emma’s personal site, writing, art, and interactive experiments."
	/>
</svelte:head>

<section
	class="home-grid"
	aria-label="Homepage highlights"
	{@attach seattleExpanded ? expandSeattle : undefined}
>
	{#each blocks as block (block.id)}
		{#if block.kind === 'redesigning-article'}
			<div class="home-grid__block" data-kind={block.kind}>
				<RedesigningArticle />
			</div>
		{:else}
			<article
				class="home-grid__block"
				data-kind={block.kind}
				aria-label={block.settings?.ariaLabel}
				aria-labelledby={block.settings?.labelledBy}
			>
				{#if block.kind === 'welcome-internet'}
					<WelcomeInternetBlock class="h-full w-full" />
				{:else if block.kind === 'home'}
					<HomeBlock expanded={seattleExpanded} onexpand={(value) => (seattleExpanded = value)} />
				{:else if block.kind === 'disco'}
					<DiscoBlock
						class="h-full w-full"
						image={block.settings.image}
						alt={block.settings.alt}
						caption={block.settings.caption}
					/>
				{:else if block.kind === 'pokemon'}
					<PokemonBlock class="h-full w-full" />
				{:else if block.kind === 'doodle'}
					<DoodleBlock class="h-full w-full" />
				{:else if block.kind === 'achievement'}
					<AchievementBlock class="h-full w-full" />
				{:else if block.kind === 'fear-and-respect'}
					<FearAndRespectTile />
				{:else if block.kind === 'visitor-counter'}
					{#if counterEditor && preview}
						<counterEditor.Preview variant={preview} />
					{:else}
						<VisitorCounterBlock />
					{/if}
				{:else if block.kind === 'artwork'}
					<ArtworkBlock
						class="h-full w-full"
						image={block.settings.image}
						alt={block.settings.alt}
						previewSrcset={block.settings.previewSrcset}
						title={block.settings.title}
					/>
				{:else}
					<DeferredHomepageBlock kind={block.kind} class="h-full w-full" />
				{/if}
			</article>
		{/if}
	{/each}
</section>

<style>
	.home-grid {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		grid-auto-flow: dense;
		gap: var(--site-gap);
		width: var(--site-width);
		margin-inline: auto;
		padding-block: var(--site-gap) calc(2 * var(--site-gap));
		scroll-margin-top: var(--site-header-height);
	}

	.home-grid__block {
		grid-column: span 2;
		min-width: 0;
		min-height: 0;
		border-radius: 1.5rem;
		overflow: hidden;
	}

	[data-kind='home'],
	[data-kind='houston'],
	[data-kind='artwork'],
	[data-kind='disco'] {
		grid-column: span 1;
		min-height: clamp(11rem, 48vw, 19rem);
	}

	[data-kind='changelog'] {
		height: 16rem;
	}

	[data-kind='home'] {
		position: relative;
		z-index: 1;
		overflow: visible;
	}

	[data-kind='sticker'],
	[data-kind='doodle'] {
		min-height: clamp(24rem, 112vw, 32rem);
	}

	@media (min-width: 36rem) {
		[data-kind='sticker'] {
			grid-column: span 1;
			grid-row: span 2;
		}
	}

	@media (min-width: 34rem) {
		[data-kind='pokemon'] {
			min-height: 28rem;
		}

		[data-kind='achievement'] {
			min-height: 15rem;
		}
	}

	/* If either card is hidden in the editor, its neighbor keeps the full row. */
	@media (min-width: 36rem) {
		[data-kind='fear-and-respect']:has(+ [data-kind='visitor-counter']) {
			grid-column: 1;
			grid-row: span 2;
		}

		[data-kind='fear-and-respect'] + [data-kind='visitor-counter'] {
			grid-column: 2 / -1;
			grid-row: span 2;
		}
	}

	@media (min-width: 62rem) {
		.home-grid {
			grid-template-columns: repeat(4, minmax(0, 1fr));
			grid-auto-rows: minmax(clamp(14rem, 22vw, 15.625rem), auto);
		}

		.home-grid__block {
			grid-column: span 1;
			min-height: 0;
			height: auto;
		}

		[data-kind='welcome-internet'],
		[data-kind='fear-and-respect'],
		[data-kind='visitor-counter'] {
			grid-column: 1 / -1;
		}

		[data-kind='redesigning-article'] {
			grid-column: span 3;
		}

		[data-kind='pokemon'],
		[data-kind='doodle'] {
			grid-column: span 2;
			grid-row: span 2;
		}

		[data-kind='changelog'] {
			grid-column: span 2;
		}
	}
</style>
