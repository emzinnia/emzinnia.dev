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
		<nav class="flex items-center gap-1 sm:gap-3">
			{#if page.url.pathname !== '/'}
				<a
					href={resolve('/')}
					class="style-none inline-flex min-h-11 items-center rounded px-1 text-sm font-medium text-(--text-secondary) underline-offset-4 transition-colors hover:text-(--text-primary) hover:underline focus-visible:outline-2 focus-visible:-outline-offset-2"
					>Home</a
				>
			{/if}
			<a
				href="https://github.com/emzinnia"
				target="_blank"
				rel="me noopener noreferrer"
				aria-label="Emma’s GitHub profile (opens in a new tab)"
				class="style-none relative inline-flex size-11 shrink-0 items-center justify-center rounded-full text-(--text-primary) transition-colors hover:bg-(--page-bg-subtle) focus-visible:outline-2 focus-visible:-outline-offset-2"
			>
				<svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
					<path
						d="M10.226 17.284c-2.965-.36-5.054-2.493-5.054-5.256 0-1.123.404-2.336 1.078-3.144-.292-.741-.247-2.314.09-2.965.898-.112 2.111.36 2.83 1.01.853-.269 1.752-.404 2.853-.404 1.1 0 1.999.135 2.807.382.696-.629 1.932-1.1 2.83-.988.315.606.36 2.179.067 2.942.72.854 1.101 2 1.101 3.167 0 2.763-2.089 4.852-5.098 5.234.763.494 1.28 1.572 1.28 2.807v2.336c0 .674.561 1.056 1.235.786 4.066-1.55 7.255-5.615 7.255-10.646C23.5 6.188 18.334 1 11.978 1 5.62 1 .5 6.188.5 12.545c0 4.986 3.167 9.12 7.435 10.669.606.225 1.19-.18 1.19-.786V20.63a2.9 2.9 0 0 1-1.078.224c-1.483 0-2.359-.808-2.987-2.313-.247-.607-.517-.966-1.034-1.033-.27-.023-.359-.135-.359-.27 0-.27.45-.471.898-.471.652 0 1.213.404 1.797 1.235.45.651.921.943 1.483.943.561 0 .92-.202 1.437-.719.382-.381.674-.718.944-.943"
					/>
				</svg>
				<span class="tooltip" role="tooltip">@emzinnia</span>
			</a>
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

	@media (width < 22rem) {
		.wordmark {
			font-size: 1.25rem;
		}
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

	a:is(:hover, :focus-visible) .tooltip {
		visibility: visible;
		transition: visibility 0s 200ms;
	}
</style>
