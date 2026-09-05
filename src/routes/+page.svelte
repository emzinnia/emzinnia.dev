<script lang="ts">
	import { onMount } from 'svelte';
	import AchievementBlock from '$lib/components/blocks/AchievementBlock.svelte';
	import AchievementInterlude from '$lib/components/blocks/AchievementInterlude.svelte';
	import ArtworkBlock from '$lib/components/blocks/ArtworkBlock.svelte';
	import ComponentLibraryOverlay from '$lib/components/blocks/ComponentLibraryOverlay.svelte';
	import ComponentLibraryBlock from '$lib/components/blocks/ComponentLibraryBlock.svelte';
	import DeferredHomepageBlock from '$lib/components/blocks/DeferredHomepageBlock.svelte';
	import DiscoBlock from '$lib/components/blocks/DiscoBlock.svelte';
	import DoodleBlock from '$lib/components/blocks/DoodleBlock.svelte';
	import PokemonBlock from '$lib/components/blocks/PokemonBlock.svelte';
	import WelcomeInternetBlock from '$lib/components/blocks/WelcomeInternetBlock.svelte';
	import HomeBlock from '$lib/components/blocks/site/HomeBlock.svelte';
	import { achievementsStore } from '$lib/stores/achievementsStore.svelte';
	import { homepageBlocksStore } from '$lib/stores/homepageBlocksStore.svelte';
	import type { HomepageBlock, HomepageBlockPlacement } from '$lib/types/homepage';
	import RedesigningArticle from './article/redesigning-article/RedesigningArticle.svelte';
	import ThreeMoatsArticle from './article/the-three-moats/ThreeMoatsArticle.svelte';

	onMount(() => {
		achievementsStore.init();
		homepageBlocksStore.init();
	});

	const visibleBlocks = $derived.by(() => {
		const hidden = homepageBlocksStore.hiddenIds;
		return homepageBlocksStore.getBlocksInDisplayOrder().filter((block) => !hidden.has(block.id));
	});

	function getGridLine({ columnSpan, columnStart }: HomepageBlockPlacement) {
		return columnStart && columnStart !== 'auto'
			? `${columnStart} / span ${columnSpan}`
			: `span ${columnSpan}`;
	}

	function getGridRow({ rowSpan, rowStart }: HomepageBlockPlacement) {
		return rowStart && rowStart !== 'auto' ? `${rowStart} / span ${rowSpan}` : `span ${rowSpan}`;
	}

	function getBlockElement(block: HomepageBlock): 'article' | 'div' {
		return isHomepageArticleBlock(block) ? 'div' : 'article';
	}

	function isHomepageArticleBlock(block: HomepageBlock) {
		return block.kind === 'redesigning-article' || block.kind === 'three-moats-article';
	}

	function getContentClass(block: HomepageBlock, baseClass = 'h-full w-full') {
		return [baseClass, block.settings?.contentClassName].filter(Boolean).join(' ');
	}
</script>

<svelte:head>
	<title>EMZINNIA</title>
	<meta name="description" content="emzinnia's personal site, projects, essays, and experiments." />
</svelte:head>

<section class="home-page" aria-label="Homepage highlights">
	<div class="home-grid">
		{#each visibleBlocks as block (block.id)}
			<svelte:element
				this={getBlockElement(block)}
				class={['home-grid__block', block.settings?.className]}
				aria-hidden={block.settings?.decorative ? 'true' : undefined}
				aria-label={isHomepageArticleBlock(block) || block.settings?.decorative
					? undefined
					: block.settings?.ariaLabel}
				aria-labelledby={block.settings?.labelledBy}
				style:--home-block-column={getGridLine(block.layout.desktop)}
				style:--home-block-row={getGridRow(block.layout.desktop)}
				style:--home-block-min-height={block.layout.minHeight ?? 'auto'}
				style:--home-block-mobile-min-height={block.layout.mobileMinHeight ?? 'auto'}
				style:--home-block-overflow={block.layout.overflow ?? 'hidden'}
			>
				{#if block.kind === 'welcome-internet'}
					<WelcomeInternetBlock class={getContentClass(block)} />
				{:else if block.kind === 'home'}
					<HomeBlock class={getContentClass(block)} />
				{:else if block.kind === 'redesigning-article'}
					<RedesigningArticle />
				{:else if block.kind === 'three-moats-article'}
					<ThreeMoatsArticle />
				{:else if block.kind === 'disco'}
					<DiscoBlock
						class={getContentClass(block, '')}
						image={block.settings.image}
						alt={block.settings.alt}
						caption={block.settings.caption}
					/>
				{:else if block.kind === 'component-library'}
					<ComponentLibraryBlock
						blockId={block.id}
						class={getContentClass(block)}
						backgroundColor={block.settings.backgroundColor}
						ariaLabel={block.settings.ariaLabel}
					/>
				{:else if block.kind === 'empty'}
					<div class="home-grid__empty-card" aria-hidden="true">FREE SPACE</div>
				{:else if block.kind === 'spacer'}
					<div class="home-grid__spacer" aria-hidden="true"></div>
				{:else if block.kind === 'pokemon'}
					<PokemonBlock class={getContentClass(block)} />
				{:else if block.kind === 'houston'}
					<DeferredHomepageBlock kind="houston" class={getContentClass(block)} />
				{:else if block.kind === 'doodle'}
					<DoodleBlock class={getContentClass(block)} />
				{:else if block.kind === 'sticker'}
					<DeferredHomepageBlock kind="sticker" class={getContentClass(block)} />
				{:else if block.kind === 'achievement'}
					<AchievementBlock class={getContentClass(block)} />
				{:else if block.kind === 'changelog'}
					<DeferredHomepageBlock kind="changelog" class={getContentClass(block)} />
				{:else if block.kind === 'gallery'}
					<DeferredHomepageBlock kind="gallery" class={getContentClass(block)} />
				{:else if block.kind === 'artwork'}
					<ArtworkBlock
						class={getContentClass(block)}
						image={block.settings.image}
						alt={block.settings.alt}
						title={block.settings.title}
					/>
				{/if}
			</svelte:element>
		{/each}
	</div>

	<ComponentLibraryOverlay />

	{#if achievementsStore.activeInterlude}
		<AchievementInterlude
			achievementName={achievementsStore.getName(achievementsStore.activeInterlude.id)}
			interludeKey={achievementsStore.activeInterlude.key}
		/>
	{/if}
</section>

<style>
	.home-page {
		width: min(100%, 72rem);
		margin: 0 auto;
		padding: 2rem 1rem 4rem;
		scroll-margin-top: var(--site-header-height, 5rem);
	}

	.home-grid {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 22rem), 1fr));
		grid-auto-rows: minmax(12rem, auto);
		gap: 1.5rem;
		align-items: stretch;
		font-family: var(--font-pixel), var(--font-sans);
	}

	.home-grid__block {
		min-width: 0;
		min-height: var(--home-block-mobile-min-height, auto);
		overflow: var(--home-block-overflow, hidden);
		border-radius: 1.5rem;
		image-rendering: pixelated;
	}

	.home-grid__block :global(img),
	.home-grid__block :global(canvas),
	.home-grid__block :global(svg),
	.home-grid__block :global(svg image) {
		image-rendering: pixelated;
	}

	.home-grid__empty-card {
		display: grid;
		place-items: center;
		height: 100%;
		min-height: inherit;
		border: 1px solid color-mix(in srgb, var(--border-color) 58%, transparent);
		border-radius: 1.5rem;
		background: var(--card-bg);
	}

	.home-grid__spacer {
		height: 100%;
		min-height: inherit;
	}

	@media (min-width: 48rem) {
		.home-page {
			padding: 3rem 2rem 5rem;
		}

		.home-grid {
			grid-template-columns: repeat(4, minmax(0, 1fr));
			grid-auto-rows: minmax(clamp(12rem, 18vw, 15rem), auto);
		}

		.home-grid__block {
			grid-column: var(--home-block-column, auto);
			grid-row: var(--home-block-row, auto);
			min-height: var(--home-block-min-height, 100%);
		}
	}
</style>
