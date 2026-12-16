<script lang="ts">
	import { resolve } from '$app/paths';
	import { fearAndRespectArticle } from '$lib/articles';
	import Title from './Title.svelte';
</script>

<a class="fear-binding fear-frame style-none" href={resolve(fearAndRespectArticle.path)}>
	<h2 id="fear-and-respect-heading"><Title /></h2>
	<span class="read">
		Read article
		<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
			<path
				d="M3 12h17m-7-7 7 7-7 7"
				stroke="currentColor"
				stroke-width="2.25"
				stroke-linecap="round"
				stroke-linejoin="round"
				fill="none"
			/>
		</svg>
	</span>
</a>

<style>
	a {
		--frame-size: clamp(2.8rem, 15cqw, 5.25rem);
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		height: 100%;
		min-height: clamp(12rem, 36vw, 15.625rem);
		gap: 1.25rem;
		padding-block: 2rem;
		border-radius: inherit;
		container-type: inline-size;
	}

	h2 {
		font-size: min(14.2cqw, 6rem);
		line-height: 1;
		filter: drop-shadow(0 0.035em 0 #330b07);
	}

	.read {
		display: inline-flex;
		align-items: center;
		gap: 0.65rem;
		min-height: 2.75rem;
		padding: 0.6rem 1.25rem;
		border-radius: 2rem;
		background: #ffda92;
		color: #431511;
		font: 720 0.925rem/1.2 var(--font-sans);
	}

	@media (min-width: 48rem) {
		a {
			min-height: clamp(12rem, 22vw, 15.625rem);
		}
	}

	a:focus-visible {
		outline: 3px solid #fff2d5;
		outline-offset: -0.3rem;
	}

	a:is(:hover, :focus-visible) .read {
		background: #fff2d5;
	}

	@media (prefers-reduced-motion: no-preference) {
		svg,
		h2 :global(.ampersand) {
			transition: transform 260ms ease-out;
		}

		a:is(:hover, :focus-visible) svg {
			transform: translateX(0.22rem);
		}

		a:is(:hover, :focus-visible) h2 :global(.ampersand) {
			transform: scale(1.08) rotate(-7deg);
		}
	}
</style>
