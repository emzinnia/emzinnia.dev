<script lang="ts">
	import PortraitReveal from '$lib/components/hero/PortraitReveal.svelte';
	interface Props {
		class?: string;
	}

	let { class: className = '' }: Props = $props();
</script>

<div class="welcome-internet {className}">
	<div class="welcome-internet__portrait"><PortraitReveal /></div>
	<div class="welcome-internet__copy">
		<h1 id="welcome-internet-heading" class="welcome-internet__title">
			welcome to <em>my internet</em>
		</h1>
		<p class="welcome-internet__intro">
			my name's emma and my biggest passion is making stuff with code. i'm into startups, fashion,
			finance, and AI.
		</p>
	</div>
</div>

<style>
	@font-face {
		font-family: 'Welcome Italic';
		src: url('$lib/assets/fonts/welcome.woff2') format('woff2');
		font-style: italic;
		font-weight: 400 700;
		font-display: swap;
	}
	@font-face {
		font-family: 'Welcome Italic Fallback';
		font-display: swap;
		font-style: italic;
		src:
			local('Times New Roman Italic'), local('TimesNewRomanPS-ItalicMT'),
			local('Liberation Serif Italic'), local('Tinos Italic');
		size-adjust: 118.28%;
		ascent-override: 82.01%;
		descent-override: 22.83%;
		line-gap-override: 0%;
	}

	.welcome-internet {
		position: relative;
		isolation: isolate;
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		min-height: 100%;
		background: #24318a;
		color: #fff4e8;
		border-radius: inherit;
		overflow: hidden;
	}

	.welcome-internet__portrait,
	.welcome-internet__copy {
		min-width: 0;
	}

	.welcome-internet__copy {
		position: relative;
		z-index: 1;
		display: flex;
		flex-direction: column;
		justify-content: center;
		gap: 1rem;
		padding: 1.6rem clamp(1.35rem, 6vw, 2.5rem) 2rem;
	}
	@media (min-width: 48rem) {
		.welcome-internet {
			grid-template-columns: 1fr 1fr;
			min-height: 22rem;
		}

		.welcome-internet__copy {
			padding: 2.5rem clamp(1.75rem, 4vw, 3.5rem);
		}
	}

	.welcome-internet__title {
		font-family: var(--font-serif);
		font-size: clamp(2.25rem, 5vw, 3.65rem);
		font-weight: 400;
		line-height: 1.06;
		letter-spacing: -0.055em;
		text-wrap: balance;
		color: #fff4e8;
	}

	.welcome-internet__title em {
		font-family: 'Welcome Italic', 'Welcome Italic Fallback', var(--font-serif);
		display: block;
		color: #ffcf9f;
	}

	.welcome-internet__intro {
		font-family: var(--font-sans);
		font-size: clamp(1rem, 1.5vw, 1.125rem);
		line-height: 1.6;
		/* 39ch in Noto Sans, independent of the fallback font. */
		max-width: 22.308em;
		text-wrap: pretty;
		color: #f5f4ff;
	}
</style>
