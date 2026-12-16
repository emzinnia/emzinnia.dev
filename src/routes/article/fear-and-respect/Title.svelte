<script module lang="ts">
	// The outgoing and incoming titles are separate component instances.
	let activeTransition: ViewTransition | undefined;
	let curlFrames: HTMLImageElement | undefined;
</script>

<script lang="ts">
	import { afterNavigate, onNavigate } from '$app/navigation';
	import { prefersReducedMotion } from 'svelte/motion';
	import { MediaQuery } from 'svelte/reactivity';
	import { fearAndRespectArticle } from '$lib/articles';
	import tail from '$lib/images/optimized/devil-tail.webp';
	import curl from '$lib/images/optimized/devil-tail-curl.webp';
	import tailLeft from '$lib/images/optimized/devil-tail-left.webp';
	import tailTop from '$lib/images/optimized/devil-tail-top.webp';
	import wings from '$lib/images/optimized/angel-wings.webp';
	import halo from '$lib/images/optimized/angel-halo.webp';
	import '$lib/assets/fear-and-respect/cover.css';

	let { reader = false }: { reader?: boolean } = $props();
	const path = fearAndRespectArticle.path;
	const sideWrap = new MediaQuery('(width > 42rem)');

	// Only the longer side wrap needs the Blender poses. Warm them as the
	// artwork approaches the viewport, without ever waiting on them to navigate.
	function prepareCurl(image: HTMLImageElement) {
		if (
			curlFrames ||
			!document.startViewTransition ||
			prefersReducedMotion.current ||
			!sideWrap.current
		)
			return;

		const observer = new IntersectionObserver(
			([entry]) => {
				if (!entry.isIntersecting) return;
				observer.disconnect();
				curlFrames = new Image();
				curlFrames.src = curl;
			},
			{ rootMargin: '240px' }
		);
		observer.observe(image);
		return () => observer.disconnect();
	}

	function artworkInView() {
		const bounds = document.querySelector('.fear-wings')?.getBoundingClientRect();
		const header = document.querySelector('.site-bar')?.getBoundingClientRect();
		return !!bounds && bounds.bottom > (header?.bottom ?? 0) && bounds.top < window.innerHeight;
	}

	// Kit restores scroll before this hook. Keep Back's position when the card is
	// visible, and give Home a visible destination before the next snapshot.
	afterNavigate(({ from, to }) => {
		if (from?.route.id !== path || to?.route.id !== '/' || to.url.hash || artworkInView()) return;
		document
			.querySelector('a.fear-binding')
			?.scrollIntoView({ block: 'center', behavior: 'instant' });
	});

	// The title is mounted on both the cover and the reading page.
	onNavigate(({ from, to, complete }) => {
		const opening = from?.route.id === '/' && to?.route.id === path;
		const closing = from?.route.id === path && to?.route.id === '/';
		if ((!opening && !closing) || !document.startViewTransition || prefersReducedMotion.current)
			return;

		return new Promise<void>((resume) => {
			const classes = document.documentElement.classList;
			classes.add('fear-transition');
			classes.toggle('fear-return', closing);
			// Capture each side independently. From deep in the essay, only the
			// arriving artwork participates, so it can settle directly on the card.
			const sourceVisible = artworkInView();
			classes.toggle('fear-transfer', sourceVisible);
			const transition = document.startViewTransition(async () => {
				resume();
				await complete;
				if (activeTransition !== transition) return;
				const targetVisible = artworkInView();
				const canUnwind = sideWrap.current && curlFrames?.complete && curlFrames.naturalWidth > 0;
				classes.toggle('fear-transfer', targetVisible);
				classes.toggle('fear-unwind', sourceVisible && targetVisible && !!canUnwind);
			});
			activeTransition = transition;
			const cleanup = () => {
				// A quick Back can start the return before the opening animation finishes.
				if (activeTransition !== transition) return;
				activeTransition = undefined;
				classes.remove('fear-transition', 'fear-transfer', 'fear-return', 'fear-unwind');
			};
			void transition.finished.then(cleanup, cleanup);
		});
	});
</script>

<span class="fear-title">
	<span class="fear">Fear</span> <span class="ampersand">&amp;</span>
	<span class="respect">Respect</span>
</span>
<picture>
	{#if reader}
		<source media="(width > 42rem)" srcset={tailLeft} width="544" height="1044" />
	{/if}
	<img
		{@attach prepareCurl}
		class="fear-tail"
		src={reader ? tailTop : tail}
		width="544"
		height="800"
		draggable="false"
		alt=""
	/>
</picture>
<span class="fear-angel" aria-hidden="true">
	<img class="fear-wings" src={wings} width="800" height="432" draggable="false" alt="" />
	<img class="fear-halo" src={halo} width="480" height="176" draggable="false" alt="" />
</span>

<style>
	picture {
		display: contents;
	}

	/* The wide cover is also used when the neighboring counter is hidden. */
	@container fear-cover (width >= 34rem) {
		.fear-tail {
			width: min(15cqw, 56cqh);
			left: 4%;
			bottom: 7%;
			transform: rotate(-10deg);
		}

		.fear-angel {
			width: min(20cqw, 93cqh);
			right: 2%;
			bottom: 18%;
			transform: rotate(8deg);
		}
	}

	@container fear-cover (width < 34rem) {
		.fear-title {
			flex-direction: column;
			align-items: center;
			gap: 0.2em;
			font-size: min(21.5cqw, 14.5cqh);
			transform: translateY(-13.5cqh);
		}

		.fear-tail {
			width: min(38cqw, 25cqh);
			left: 4%;
			bottom: -4.5%;
			transform: rotate(-7deg);
		}

		.fear-angel {
			width: min(52cqw, 35cqh);
			right: 5%;
			bottom: -1%;
			transform: rotate(8deg);
		}
	}

	/* When there's room beside the ampersand, let the sculptures flank it. */
	@container fear-cover (width < 34rem) and (aspect-ratio >= 4/5) {
		.fear-title {
			font-size: min(21.5cqw, 18cqh, 4.5rem);
			gap: 0.83em;
			transform: none;
		}

		.fear-title .ampersand {
			font-size: 0.82em;
			translate: -0.12em;
		}

		.fear-tail {
			width: min(29cqw, 26cqh);
			left: 5%;
			bottom: 50%;
			translate: 0 50%;
		}

		.fear-angel {
			width: min(36cqw, 37cqh);
			right: 3.5%;
			bottom: 46%;
			transform: translateY(50%) rotate(-9deg);
		}
	}
</style>
