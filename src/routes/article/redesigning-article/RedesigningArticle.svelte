<script lang="ts">
	import { onNavigate } from '$app/navigation';
	import { resolve } from '$app/paths';
	import marble from '$lib/images/optimized/doric-marble.webp';
	import roll from '$lib/images/optimized/doric-roll.webp';
	import olive from '$lib/images/optimized/olive-sprig.webp';

	let { mode = 'tile' }: { mode?: 'tile' | 'page' } = $props();
	const articleRoute = '/article/redesigning-article';
	const articleHref = resolve(articleRoute);
	let frames: HTMLImageElement | undefined;

	function canAnimate() {
		return (
			!!document.startViewTransition &&
			!window.matchMedia('(prefers-reduced-motion: reduce)').matches
		);
	}

	// Fetch the roll only on intent. A slow image must never delay navigation.
	function prepareRoll() {
		if (frames || !canAnimate()) return;
		frames = new Image();
		frames.src = roll;
	}

	onNavigate((navigation) => {
		const from = navigation.from?.route.id;
		const to = navigation.to?.route.id;
		const opening = from === '/' && to === articleRoute;
		const returning = from === articleRoute && to === '/';
		if ((!opening && !returning) || !canAnimate()) return;

		prepareRoll();
		return new Promise<void>((resume) => {
			const classes = document.documentElement.classList;
			// Farther down the article, there is no visible title to morph back into the card.
			const heading = document.querySelector('.redesigning__page-header');
			classes.toggle(
				'article-from-body',
				returning && !!heading && heading.getBoundingClientRect().bottom <= 0
			);
			const transition = document.startViewTransition(async () => {
				resume();
				await navigation.complete;
				// Back restores the previous scroll position. On a fresh Home navigation
				// keep the landing card in view even when it starts below the fold.
				if (returning && navigation.type !== 'popstate' && !navigation.to?.url.hash) {
					const tile = document.querySelector('.redesigning--tile');
					if (tile && tile.getBoundingClientRect().bottom > window.innerHeight) {
						tile.scrollIntoView({ block: 'center', behavior: 'instant' });
					}
				}
				classes.toggle('article-return', returning);
				classes.toggle('doric-roll', !!frames?.complete && frames.naturalWidth > 0);
			});
			const cleanup = () => classes.remove('doric-roll', 'article-return', 'article-from-body');
			void transition.finished.then(cleanup, cleanup);
		});
	});
</script>

{#snippet ornament(side: 'left' | 'right')}
	<div class={['ornament', side]} aria-hidden="true">
		<img class="column" src={marble} width="324" height="900" alt="" draggable="false" />
		<img class="sprig" src={olive} width="640" height="384" alt="" draggable="false" />
	</div>
{/snippet}

{#if mode === 'page'}
	<article class="redesigning redesigning--page" aria-labelledby="redesigning-title">
		<div class="redesigning__page-shell">
			{@render ornament('left')}
			{@render ornament('right')}
			<header class="redesigning__page-header">
				<h1 id="redesigning-title">Redesigning This Website, Again</h1>
				<p class="redesigning__dek">I have an actual problem.</p>
			</header>

			<div class="redesigning__article-body">
				<p>
					Redesigning things is fun. It's basically the easiest way to achieve literally nothing
					while feeling amazing about it.
				</p>
				<p>
					I've been redesiging my personal website since December. AI has given my ADHD too much
					power, honestly. I redesigned it dozens of times, I tweaked every thing every day for an
					eternity.
				</p>
				<p>
					The most previous iteration of this website was a much more simplistic list of articles. I
					actually wrote stuff back then. It was all a custom rolled microframework that rendered
					all sorts of markdown and configuration files. I honestly didn't hate it. I feel like
					rolling your own framework is the kind of trite, eternal toiling they speak of in the The
					Old Testament.
				</p>
				<p>
					This site is Sveltekit and some threejs. I will probably have to defend my usage of
					standard CSS. I think it's good. I'd pick tailwind for a team of 2 or more, but enough of
					the modern css features are ergonomically annoying to express that I'd rather use css
					here. I think the problem is that once you're writing css, everything can get really
					fragmented and deliver bloat.
				</p>
				<p>
					Anywho, this website should feel like I have too many ideas. I think that's both a weapon
					and a liability in the age of AI. Restraint is a virtue. At the same time, I think we are
					entering an era of fun. We need to evolve past the sick stagnation of the corporate
					Memphis era. I think we got to be more destined than that.
				</p>
				<p>
					I kind of think some people will hate the AI generated art on here. A lot of it is my own
					art, or art I fed into AI and mangled to my heart's content. I kind of like the give and
					take here, I think it's a central thesis in some way to how I wanted to make this website.
				</p>
				<p></p>
			</div>
		</div>
	</article>
{:else}
	<article class="redesigning redesigning--tile" aria-labelledby="redesigning-tile-title">
		<a
			class="redesigning__hitbox style-none"
			href={articleHref}
			onpointerenter={prepareRoll}
			onpointerdown={prepareRoll}
			onfocus={prepareRoll}
		>
			{@render ornament('left')}
			<div class="redesigning__tile-copy">
				<h2 id="redesigning-tile-title">Redesigning This Website, Again</h2>
				<span class="redesigning__read">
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
			</div>
			{@render ornament('right')}
		</a>
	</article>
{/if}

<style>
	.redesigning {
		--paper: #ffcc61;
		--ink: #221b39;
		--lapis: #283586;
		position: relative;
		isolation: isolate;
		min-width: 0;
		overflow: hidden;
		color: var(--ink);
		background: var(--paper);
	}

	.redesigning::before {
		content: '';
		position: absolute;
		inset: 0;
		z-index: -1;
		pointer-events: none;
		background: url('$lib/images/optimized/article-concrete-texture.webp') center / cover no-repeat;
		background-image: image-set(
			url('$lib/images/optimized/article-concrete-texture.avif') type('image/avif'),
			url('$lib/images/optimized/article-concrete-texture.webp') type('image/webp')
		);
		mix-blend-mode: multiply;
		opacity: 0.23;
	}

	.redesigning--tile {
		height: 100%;
		min-height: clamp(12rem, 24vw, 15.625rem);
		border-radius: 1.5rem;
	}

	.redesigning__hitbox {
		display: grid;
		width: 100%;
		height: 100%;
		position: relative;
		place-items: center;
		border-radius: inherit;
		text-align: center;
		text-decoration: none;
		cursor: pointer;
	}

	.redesigning__hitbox:focus-visible {
		outline: 3px solid var(--lapis);
		outline-offset: -0.35rem;
	}

	.ornament {
		position: absolute;
		z-index: 1;
		aspect-ratio: 9 / 25;
		pointer-events: none;
		user-select: none;
	}

	.left {
		left: var(--inset);
		transform: translateX(-50%);
	}
	.right {
		right: var(--inset);
		transform: translateX(50%) scaleX(-1);
	}

	.column,
	.sprig {
		position: absolute;
		max-width: none;
		filter: drop-shadow(0.1rem 0.35rem 0.2rem rgb(73 30 15 / 24%));
	}

	.column {
		inset: 0;
		width: 100%;
		height: 100%;
	}

	.sprig {
		width: 212%;
		bottom: -7%;
		left: -56%;
		transform-origin: 10% 75%;
	}

	.redesigning--tile .ornament {
		--inset: 12%;
		top: 7%;
		height: 86%;
	}

	.redesigning--tile .column {
		transform: rotate(7deg);
	}

	.redesigning__tile-copy {
		display: grid;
		position: relative;
		width: min(63%, 31.25rem);
		padding-block: 1.25rem;
		place-items: center;
		gap: clamp(0.9rem, 1.8vw, 1.25rem);
	}

	.redesigning h1,
	.redesigning h2 {
		margin: 0;
		color: var(--ink);
		font:
			400 clamp(2rem, 4.85vw, 3.35rem)/1.02 'Article Title',
			'IM Fell English',
			'Article Title Fallback',
			serif;
		letter-spacing: -0.04em;
		text-wrap: balance;
	}

	.redesigning__read {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 0.65rem;
		min-height: 2.75rem;
		padding: 0.6rem 1.25rem;
		border-radius: 2rem;
		background: var(--lapis);
		color: #fffaf0;
		font: 720 0.925rem/1.2 var(--font-sans);
	}

	.redesigning__hitbox:is(:hover, :focus-visible) .redesigning__read {
		background: #152054;
	}

	.redesigning--page {
		min-height: 100svh;
		padding-block: clamp(1.25rem, 4vw, 4rem);
	}

	.redesigning__page-shell {
		position: relative;
		margin: auto;
		width: min(75%, 58rem);
		padding: clamp(2rem, 5vw, 4.75rem) clamp(3rem, 6vw, 6rem);
		border: 1px solid #7747104f;
		border-radius: 2rem;
		background: #fff8e8;
		box-shadow: 0 0.65rem 1.6rem #7643071a;
	}

	.redesigning--page .ornament {
		--inset: -4.2%;
		width: min(13vw, 10.25rem);
		top: clamp(3rem, 9svh, 7rem);
	}

	.redesigning--page .sprig {
		width: 132%;
		left: -16%;
		bottom: -7%;
	}

	.redesigning__page-header {
		display: grid;
		justify-items: center;
		text-align: center;
		gap: 1rem;
	}

	.redesigning h1 {
		font-size: clamp(2rem, 4.8vw, 3.8rem);
		max-width: 11.5em;
		letter-spacing: -0.03em;
	}

	.redesigning__dek {
		color: var(--lapis);
		font-size: clamp(1.05rem, 2vw, 1.35rem);
		line-height: 1.6;
		font-weight: 600;
	}

	.redesigning__article-body {
		--bleed: clamp(1rem, 4vw, 2.6rem);
		--paragraph-gap: 1.15rem;
		--link-color: var(--lapis);
		--link-hover: var(--ink);
		display: grid;
		max-width: 37.18em;
		gap: var(--paragraph-gap);
		margin: clamp(1.75rem, 3.5vw, 3rem) auto 0;
		font-size: clamp(1rem, 1.6vw, 1.18rem);
		line-height: 1.8;
	}

	.redesigning p {
		margin: 0;
	}

	@media (max-width: 42rem) {
		.redesigning--tile .ornament {
			--inset: 11.5%;
			height: min(36vw, 78%);
			top: 50%;
			margin-top: max(-18vw, -4.6rem);
		}
		.redesigning--tile .sprig {
			width: 156%;
			left: -28%;
			bottom: -10%;
		}
		.redesigning h2 {
			font-size: clamp(1.45rem, 7.3vw, 2.45rem);
		}
		.redesigning__read {
			font-size: 0.83rem;
			padding-inline: 1rem;
		}
		.redesigning--page {
			padding: 0.8rem;
		}
		.redesigning__page-shell {
			width: 100%;
			padding: 2rem clamp(1.25rem, 6vw, 2rem);
			border-radius: 1.4rem;
		}
		.redesigning--page .ornament {
			--inset: 8%;
			top: 1.3rem;
			width: clamp(2rem, 10vw, 3.25rem);
		}
		.redesigning h1 {
			font-size: clamp(1.74rem, 7.8vw, 2.55rem);
			width: 80%;
		}
		.redesigning__dek {
			font-size: clamp(0.91rem, 4.3vw, 1.05rem);
		}
	}

	@media (prefers-reduced-motion: no-preference) {
		.redesigning--tile :is(.column, .sprig, .redesigning__read svg) {
			transition: transform 260ms ease-out;
		}
		.redesigning__hitbox:is(:hover, :focus-visible) .redesigning__read svg {
			transform: translateX(0.22rem);
		}
		.redesigning__hitbox:is(:hover, :focus-visible) .sprig {
			transform: rotate(-6deg);
		}
		.redesigning__hitbox:is(:hover, :focus-visible) .column {
			transform: translateY(-2%) rotate(4deg);
		}

		.redesigning {
			view-transition-name: redesigning-article;
		}
		.redesigning__article-body {
			view-transition-name: article-copy;
		}
		.left .column {
			view-transition-name: doric-left;
		}
		.right .column {
			view-transition-name: doric-right;
		}
		.left .sprig {
			view-transition-name: olive-left;
		}
		.right .sprig {
			view-transition-name: olive-right;
		}

		:global(html.article-from-body) .redesigning--page,
		:global(html.article-from-body)
			.redesigning--page
			:is(.column, .sprig, .redesigning__article-body) {
			view-transition-name: none;
		}

		:global(::view-transition-group(redesigning-article)) {
			animation-duration: 640ms;
			animation-timing-function: cubic-bezier(0.22, 0.78, 0.18, 1);
		}
		:global(::view-transition-image-pair(redesigning-article)) {
			animation: open-card 480ms ease-out both;
			overflow: clip;
			background: #ffcc61;
		}
		:global(::view-transition-old(redesigning-article)) {
			mix-blend-mode: normal;
			animation: fade-paper 155ms ease-out reverse both;
		}
		:global(::view-transition-new(redesigning-article)) {
			mix-blend-mode: normal;
			animation: fade-paper 360ms ease-out both;
		}
		:global(::view-transition-group(article-copy)) {
			z-index: 1;
		}
		:global(::view-transition-new(article-copy)) {
			animation: reveal-copy 300ms 425ms ease-out both;
		}
		:global(::view-transition-old(article-copy)) {
			animation: reveal-copy 180ms ease-in reverse both;
		}

		:global(::view-transition-group(doric-left)),
		:global(::view-transition-group(doric-right)),
		:global(::view-transition-group(olive-left)),
		:global(::view-transition-group(olive-right)) {
			z-index: 2;
			animation-duration: 820ms;
			animation-timing-function: cubic-bezier(0.33, 0.04, 0.16, 1);
		}

		:global(::view-transition-group(olive-left)),
		:global(::view-transition-group(olive-right)) {
			z-index: 3;
			animation-duration: 940ms;
		}

		:global(::view-transition-image-pair(olive-left)),
		:global(::view-transition-image-pair(olive-right)) {
			animation: unfurl 940ms ease-in-out both;
			transform-origin: 15% 75%;
		}

		/* The browser interpolates the positions. The strip shows 36 actual 3D poses. */
		:global(html.doric-roll::view-transition-image-pair(doric-left)),
		:global(html.doric-roll::view-transition-image-pair(doric-right)) {
			background: url('$lib/images/optimized/doric-roll.webp') no-repeat 0 0 / 3600% 100%;
			animation: roll-forward 820ms steps(36, jump-none) both;
		}
		:global(html.doric-roll::view-transition-old(doric-left)),
		:global(html.doric-roll::view-transition-old(doric-right)) {
			animation: none;
			opacity: 0;
		}
		:global(html.doric-roll::view-transition-new(doric-left)),
		:global(html.doric-roll::view-transition-new(doric-right)) {
			animation: settle 820ms linear both;
		}

		/* The browser already swaps the endpoints of the position animations. */
		:global(html.article-return::view-transition-group(doric-left)),
		:global(html.article-return::view-transition-group(doric-right)),
		:global(html.article-return::view-transition-group(olive-left)),
		:global(html.article-return::view-transition-group(olive-right)) {
			animation-timing-function: cubic-bezier(0.13, 0.8, 0.28, 1);
		}
		:global(html.article-return::view-transition-image-pair(redesigning-article)) {
			background: transparent;
		}
		:global(html.article-from-body::view-transition-group(doric-left)),
		:global(html.article-from-body::view-transition-group(doric-right)),
		:global(html.article-from-body::view-transition-group(olive-left)),
		:global(html.article-from-body::view-transition-group(olive-right)) {
			animation: land-on-card 640ms ease-out both;
		}
		:global(html.article-return::view-transition-image-pair(redesigning-article)),
		:global(html.article-return::view-transition-image-pair(olive-left)),
		:global(html.article-return::view-transition-image-pair(olive-right)),
		:global(html.article-return::view-transition-image-pair(doric-left)),
		:global(html.article-return::view-transition-image-pair(doric-right)) {
			animation-direction: reverse;
		}
	}

	@keyframes fade-paper {
		from {
			opacity: 0;
		}
		to {
			opacity: 1;
		}
	}
	@keyframes land-on-card {
		from {
			opacity: 0;
			translate: 0 -2.5rem;
		}
		40% {
			opacity: 1;
		}
		to {
			opacity: 1;
			translate: 0 0;
		}
	}
	@keyframes open-card {
		from {
			border-radius: 1.5rem;
		}
		to {
			border-radius: 0;
		}
	}
	@keyframes reveal-copy {
		from {
			opacity: 0;
			transform: translateY(0.65rem);
		}
		to {
			opacity: 1;
			transform: translateY(0);
		}
	}
	@keyframes roll-forward {
		from {
			background-position-x: 0%;
		}
		to {
			background-position-x: 100%;
		}
	}
	@keyframes settle {
		0%,
		94% {
			opacity: 0;
		}
		to {
			opacity: 1;
		}
	}
	@keyframes unfurl {
		0%,
		100% {
			transform: rotate(0deg);
		}
		37% {
			transform: rotate(-22deg) translateY(-14%);
		}
		78% {
			transform: rotate(4deg);
		}
	}
</style>
