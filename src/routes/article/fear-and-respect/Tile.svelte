<script lang="ts">
	import { resolve } from '$app/paths';
	import { fearAndRespectArticle } from '$lib/articles';
	import Title from './Title.svelte';
</script>

<a class="fear-binding style-none" href={resolve(fearAndRespectArticle.path)}>
	<h2 id="fear-and-respect-heading"><Title /></h2>
	<span class="read">
		Read article
		<svg width="68" height="24" viewBox="0 0 80 28" aria-hidden="true" fill="currentColor">
			<path
				d="M1 16C11 22 28 15 28 8C28 1 17 2 17 9C17 17 32 23 65 15
				C62 18 60 21 58 25C65 18 72 15 79 13C72 12 65 9 58 4
				C60 8 62 11 65 13C39 19 19 17 19 9C19 5 25 4 25 8C25 14 11 21 1 16Z"
			/>
		</svg>
	</span>
</a>

<style>
	a {
		display: grid;
		grid-template-rows: 3fr 1fr;
		height: 100%;
		min-height: 15.625rem;
		border-radius: inherit;
		container-type: inline-size;
	}

	h2 {
		display: grid;
		place-items: center;
		scroll-margin-top: calc(var(--site-header-height) + var(--site-gap));
		font-size: min(11.6cqw, 5rem);
		line-height: 1;
	}

	.read {
		position: relative;
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 1rem;
		background: #f7dfbe url('$lib/images/optimized/article-concrete-texture.avif') center / cover;
		background-blend-mode: soft-light;
		color: #51271b;
		font: italic 400 clamp(1.25rem, 9.25cqw, 1.625rem) / 1.15 var(--font-serif);
	}

	.read::before {
		content: '';
		position: absolute;
		inset: 0.5rem;
		border: 3px double #95593799;
		border-radius: 0 0 1rem 1rem;
	}

	.read svg {
		color: #873526;
	}

	@container (width < 34rem) {
		h2 {
			min-height: clamp(19rem, 90cqw, 26rem);
			font-size: min(21.5cqw, 4rem);
		}

		h2 :global(.fear-title) {
			flex-direction: column;
			align-items: center;
			gap: 0.3em;
		}

		.read {
			flex-direction: column;
			gap: 0.25rem;
			padding-top: 0.625rem;
		}
	}

	a:focus-visible {
		outline: 3px solid currentColor;
		outline-offset: -0.4rem;
	}

	a:is(:hover, :focus-visible) .read {
		background-color: #f6cc9e;
	}

	a:focus-visible .read::before {
		border-color: currentColor;
	}

	a:active .read {
		background-color: #e7b288;
	}

	@media (prefers-reduced-motion: no-preference) {
		.read {
			transition: background-color 180ms;
		}

		.read svg {
			transition: transform 260ms ease-out;
		}

		a:is(:hover, :focus-visible) .read svg {
			transform: translateX(0.25rem) scaleX(1.1);
		}
	}
</style>
