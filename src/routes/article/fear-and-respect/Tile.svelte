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
		min-height: clamp(12rem, 36vw, 15.625rem);
		gap: 1.5rem;
		padding-block: 2rem;
		border-radius: inherit;
		container-type: inline-size;
	}

	h2 {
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

	@media (min-width: 48rem) {
		a {
			min-height: clamp(12rem, 22vw, 15.625rem);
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
