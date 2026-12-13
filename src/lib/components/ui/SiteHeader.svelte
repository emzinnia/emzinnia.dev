<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import logo from '$lib/images/optimized/emzinnia-logo.webp';
	import ThemeToggle from './ThemeToggle.svelte';
</script>

<header class="sticky top-0 z-50 bg-(--header-bg) backdrop-blur-sm transition-colors duration-300">
	<div class="site-bar">
		<a class="brand style-none" href={resolve('/')} aria-label="EMZINNIA home">
			<img
				src={logo}
				class="size-9"
				width="144"
				height="144"
				alt=""
				decoding="async"
				draggable="false"
			/>
			<span class="wordmark">emzinnia</span>
			<span class="tooltip" role="tooltip">emzinnia.dev</span>
		</a>
		<nav class="flex items-center gap-3 sm:gap-5">
			{#if page.url.pathname !== '/'}
				<a
					href={resolve('/')}
					class="style-none inline-flex min-h-11 items-center rounded px-1 text-sm font-medium text-(--text-secondary) underline-offset-4 transition-colors hover:text-(--text-primary) hover:underline focus-visible:outline-2 focus-visible:-outline-offset-2"
					>Home</a
				>
			{/if}
			<ThemeToggle />
		</nav>
	</div>
</header>

<style>
	.site-bar {
		display: flex;
		align-items: center;
		justify-content: space-between;
		width: var(--site-width);
		min-height: var(--site-header-height);
		margin: auto;
	}

	.brand {
		position: relative;
		display: flex;
		align-items: center;
		gap: 0.5rem;
		color: var(--text-primary);
	}

	.wordmark {
		font:
			400 1.65rem/1 'Wordmark',
			'DM Serif Text',
			'Wordmark Fallback',
			var(--font-serif);
		letter-spacing: -0.045em;
		transition: color 160ms;
	}

	.brand:hover .wordmark {
		color: var(--link-hover);
	}

	.tooltip {
		position: absolute;
		top: calc(100% + 0.5rem);
		left: 0;
		pointer-events: none;
		background: var(--tooltip-bg);
		color: var(--tooltip-fg);
		border: 1px solid var(--border-color);
		border-radius: 0.25rem;
		padding: 0.25rem 0.5rem;
		font: 500 0.75rem/1rem var(--font-sans);
		box-shadow: 0 4px 12px #0002;
		visibility: hidden;
	}

	.tooltip::before {
		content: '';
		position: absolute;
		bottom: 100%;
		left: 0.875rem;
		border: 4px solid transparent;
		border-bottom-color: var(--tooltip-bg);
	}

	.brand:is(:hover, :focus-visible) .tooltip {
		visibility: visible;
		transition: visibility 0s 200ms;
	}
</style>
