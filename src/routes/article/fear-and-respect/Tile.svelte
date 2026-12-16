<script lang="ts">
	import { resolve } from '$app/paths';
	import { fearAndRespectArticle } from '$lib/articles';
	import Title from './Title.svelte';
</script>

<a class="fear-binding style-none" href={resolve(fearAndRespectArticle.path)}>
	<h2 id="fear-and-respect-heading"><Title /></h2>
	<span class="read">
		Read article
		<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
			<path
				d="M3 12h17m-7-7 7 7-7 7"
				stroke="currentColor"
				stroke-width="1.75"
				stroke-linecap="round"
				stroke-linejoin="round"
				fill="none"
			/>
		</svg>
	</span>
</a>

<style>
	a {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		height: 100%;
		min-height: 15.625rem;
		gap: 1.5rem;
		border-radius: inherit;
		container-type: inline-size;
	}

	h2 {
		scroll-margin-top: calc(var(--site-header-height) + var(--site-gap));
		font-size: min(11.6cqw, 5rem);
		line-height: 1;
	}

	.read {
		display: inline-flex;
		align-items: center;
		gap: 0.55rem;
		font: 500 0.875rem/1.5 var(--font-sans);
		text-underline-offset: 0.3em;
	}

	@container (width < 34rem) {
		h2 {
			display: grid;
			place-items: center;
			min-height: clamp(23rem, 120cqw, 35rem);
			font-size: min(21.5cqw, 4rem);
		}

		h2 :global(.fear-title) {
			flex-direction: column;
			align-items: center;
			gap: 0.3em;
		}

		.read {
			position: absolute;
			bottom: 2rem;
		}
	}

	a:focus-visible {
		outline: 2px solid currentColor;
		outline-offset: -0.35rem;
	}

	a:is(:hover, :focus-visible) .read {
		text-decoration: underline;
	}
</style>
