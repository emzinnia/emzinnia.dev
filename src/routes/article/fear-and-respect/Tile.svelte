<script lang="ts">
	import { resolve } from '$app/paths';
	import { fearAndRespectArticle } from '$lib/articles';
	import Title from './Title.svelte';
</script>

<a class="fear-binding style-none" href={resolve(fearAndRespectArticle.path)}>
	<h2 id="fear-and-respect-heading"><Title /></h2>
	<span class="read">
		Read article
		<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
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
		flex: none;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 0.25rem;
		width: 5.25rem;
		aspect-ratio: 1;
		padding: 0.5rem;
		border: 1px solid transparent;
		background: #f5e8d8;
		color: #41211e;
		font: 600 0.9375rem/1.2 var(--font-sans);
		text-align: center;
	}

	@container (width < 34rem) {
		h2 {
			display: grid;
			place-items: center;
			flex: 1;
			min-height: clamp(16.5rem, 80cqw, 26rem);
			padding-top: 1.5rem;
			font-size: min(21.5cqw, 4rem);
		}

		h2 :global(.fear-title) {
			flex-direction: column;
			align-items: center;
			gap: 0.3em;
		}

		.read {
			margin-bottom: 2rem;
		}
	}

	a:focus-visible {
		outline: 2px solid currentColor;
		outline-offset: -0.35rem;
	}

	a:is(:hover, :focus-visible) .read {
		background: #efc0aa;
	}

	a:active .read {
		background: #dda48a;
	}
</style>
