<script lang="ts">
	import type { Snippet } from 'svelte';
	import { onNavigate } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { redesigningArticle } from '$lib/articles';
	import AchievementBadge from '$lib/components/blocks/AchievementBadge.svelte';
	import { achievementsStore } from '$lib/stores/achievementsStore.svelte';
	import marble from '$lib/images/optimized/doric-marble.webp';
	import roll from '$lib/images/optimized/doric-roll.webp';
	import olive from '$lib/images/optimized/olive-sprig.webp';
	import gallop from '$lib/images/optimized/muybridge-gallop.webp';

	let { mode = 'tile', children }: { mode?: 'tile' | 'page'; children?: Snippet } = $props();
	const articleRoute = redesigningArticle.path;
	const articleHref = resolve(articleRoute);
	const articleAchievement = 'read-the-first-article';
	const claimed = $derived(achievementsStore.hasUnlocked(articleAchievement));
	let frames: HTMLImageElement | undefined;

	// Muybridge's plate 626, animated by Waugsberg. The GIF's 15 frames are
	// packed horizontally so scrolling can seek in either direction, then stop.
	function scrollGallop(image: HTMLImageElement) {
		const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
		function update() {
			const frame = reduced.matches ? 0 : Math.floor(Math.max(0, window.scrollY) / 16) % 15;
			image.style.objectPosition = `${(frame / 14) * 100}% center`;
		}
		const observer = new IntersectionObserver(([entry]) => {
			if (entry.isIntersecting) {
				update();
				window.addEventListener('scroll', update, { passive: true });
			} else {
				window.removeEventListener('scroll', update);
			}
		});
		observer.observe(image);
		reduced.addEventListener('change', update);
		return () => {
			observer.disconnect();
			window.removeEventListener('scroll', update);
			reduced.removeEventListener('change', update);
		};
	}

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
				<h1 id="redesigning-title">{redesigningArticle.title}</h1>
				<p class="redesigning__dek">I have an actual problem.</p>
			</header>

			<div class="redesigning__article-body">
				<p>
					Redesigning things is fun. It’s basically the easiest way to achieve literally nothing
					while feeling amazing about it.
				</p>
				<p>
					My personal website has always been my little guinea pig for new ideas. It’s been with me
					since 2012, although the domain name keeps changing like someone’s smashing a keyboard.
				</p>
				<p class="pastels">
					<svg class="swatches" viewBox="0 0 5 1" preserveAspectRatio="none" aria-hidden="true">
						<path fill="#39b3a2" d="M0 0h1v1H0z" />
						<path fill="#83cce0" d="M1 0h1v1H1z" />
						<path fill="#acaad9" d="M2 0h1v1H2z" />
						<path fill="#ffab99" d="M3 0h1v1H3z" />
						<path fill="#ffe492" d="M4 0h1v1H4z" />
					</svg>
					It was with me through the “flat” era, when skeuomorphism died its gruesome death. I went with
					a beautiful palette of seafoam green and sanguine pastels. I ripped my profile picture straight
					from my ex’s Instagram. I posted it on a design feedback forum once and it got ripped to shreds.
					:')
					<svg viewBox="0 0 740 90" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
						<circle cx="530" cy="49" r="38" fill="#ffe492" />
						<path
							fill="#fff9e7"
							d="M94 32a12 12 0 0 1 13-11 18 18 0 0 1 34 1 11 11 0 0 1 14 10zm301 11a9 9 0 0 1 12-9 13 13 0 0 1 24 2 8 8 0 0 1 10 7z"
						/>
						<path
							fill="#acaad9"
							d="M0 71 90 45l55 25L276 5l77 51 47-10 75 26 110-24 155 29v13H0z"
						/>
						<path fill="#8e92c9" d="m276 5 77 51-46 8z" />
						<path fill="#fff8ec" d="m231 27 45-22 34 22-24-5-9 8-13-10z" />
						<path fill="#ffab99" d="m290 90 109-27 68 8 110-39 86 37 77-27v48z" />
						<path fill="#5dbdb0" d="M0 26 137 63l62-14 154 33 96-13 77 9 139-60 75 31v41H0z" />
						<path
							fill="#22877d"
							d="m0 67 95-26 106 33 53-11 96 27H0zm523 23 105-35 45 8 67-24v51z"
						/>
					</svg>
				</p>
				<p class="minimalist">
					At one point, I decided to that my design sensibilities needed to "mature," which resulted
					in this serif, minimalist design that looked like Medium if whoever designed Medium also
					had no money. (Was that company ever actually profitable? I digress.)
				</p>
				<p>
					And my article titles were hilariously pretentious. Take “The Cost of Our Sins:
					Trigonometry in CSS,” for instance. That article was basically the worst way to learn
					either trigonometry or CSS.
				</p>
				<p class="motion-study">
					<span>
						Granted, I did like one piece I wrote about how web animation would make us the
						<a
							href="https://www.youtube.com/watch?v=heRuLp7CyTM"
							rel="noopener noreferrer"
							target="_blank">Muybridges of the future</a
						>.
					</span>
					<a
						class="horse style-none"
						href="https://commons.wikimedia.org/wiki/File:Muybridge_race_horse_animated_184px.gif"
						rel="noopener noreferrer"
						target="_blank"
						title="Eadweard Muybridge, Animal Locomotion, plate 626"
					>
						<img
							{@attach scrollGallop}
							src={gallop}
							alt="Muybridge’s photographs of Annie G. galloping with a rider"
							width="184"
							height="135"
							loading="lazy"
							decoding="async"
						/>
					</a>
				</p>
				<p class="scrawlings">
					I was probably most active on my website in <time datetime="2016">2016</time>, shortly
					after I dropped out of college. From then on, the design was pretty simple—a list of
					articles and their tags
					<span class="scrawlings__tags">
						<span>#redesign</span>
						<span>#writing</span>
						<span>#creation</span>
						<span>#destruction</span>
					</span>. I wrote a lot about TypeScript and TC39 proposals. I’m still holding out hope for
					the
					<a
						href="https://github.com/tc39/proposal-pipeline-operator"
						rel="noopener noreferrer"
						target="_blank">pipeline operator</a
					>.
				</p>
				<p>
					That was also around the time I switched to GitHub Pages and a custom-rolled
					microframework. You could tell how much my website sucked by the
					<img
						class="redesigning__badge"
						src="https://img.shields.io/badge/github-badge-green"
						width="88"
						height="20"
						alt="GitHub badge"
					/>
					and how red it was that day.
				</p>
				<p>
					Honestly, as charmless as that version of my website was, it lasted the longest. Even
					though I “redesigned” it several times, the list of articles and projects stayed at the
					heart of the site for over a decade.
				</p>
				<p>
					So that brings us to now. I’m not even sure
					<a
						href="https://share.google/aimode/dCOWim6gvIuPSBEKV"
						rel="noopener noreferrer"
						target="_blank">anyone reads tech articles anymore</a
					>. Somehow, that makes me even more bullish on the tech article. What excites me is the
					idea that an article can embody the very technology it’s trying to teach—a sublimation of
					the tech itself.
				</p>
				<p>
					AI has blown apart everything we used to gatekeep—about design, about technology, about
					writing, about creating. The only way to preserve the humanity of this website is to make
					it wildly human, to let it reflect every creative craving I’ve ever had.
				</p>
				<p>
					Pat yourself on the back—you’ve earned
					<button
						class="redesigning__claim"
						type="button"
						disabled={claimed}
						onclick={() => achievementsStore.unlock(articleAchievement, { animate: true })}
					>
						<span aria-hidden="true">
							{#if claimed}
								<svg
									viewBox="0 0 20 20"
									fill="none"
									stroke="currentColor"
									stroke-width="2.5"
									stroke-linecap="round"
									stroke-linejoin="round"
								>
									<path d="m3 10 4 4 10-10" />
								</svg>
							{:else}
								<AchievementBadge />
							{/if}
						</span>
						this achievement.
					</button>
					<span class="redesigning__claim-status" role="status">
						{#if claimed}
							Unlocked “{achievementsStore.getName(articleAchievement)}”
						{/if}
					</span>
				</p>
				<p>
					I hope you enjoy this redesign as much as I’ve enjoyed making it—and as much as I’ll enjoy
					destroying it and reimagining it on a whim.
				</p>
				{@render children?.()}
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
				<h2 id="redesigning-tile-title">{redesigningArticle.title}</h2>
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

	.redesigning__badge {
		display: inline-block;
		width: 4.62em;
		height: 1.05em;
		vertical-align: -0.15em;
	}

	.redesigning__claim {
		display: inline-flex;
		align-items: center;
		vertical-align: middle;
		gap: 0.35em;
		padding: 0.24em 0.65em 0.24em 0.45em;
		border-radius: 2em;
		background: #ffdb5d;
		color: #251b51;
		font: 700 0.93em/1.35 var(--font-sans);
		cursor: pointer;
	}

	.redesigning__claim span {
		width: 1.25em;
	}

	.redesigning__claim:enabled:hover {
		background: #ffc532;
	}

	.redesigning__claim:focus-visible {
		outline: 3px solid var(--lapis);
		outline-offset: 3px;
	}

	.redesigning__claim:disabled {
		background: #d9efd8;
		color: #164929;
		cursor: default;
	}

	.redesigning__claim-status {
		display: block;
		color: #225636;
		font-size: 0.84em;
		font-weight: 600;
	}

	.redesigning p {
		margin: 0;
	}

	.redesigning .pastels,
	.redesigning .minimalist,
	.redesigning .scrawlings {
		margin-inline: calc(-1 * var(--bleed));
		padding: 1.6rem var(--bleed);
	}

	.redesigning .pastels {
		position: relative;
		overflow: hidden;
		background: #bcf0e3;
		color: #173e4a;
		font:
			500 1.06em/1.57 'Trebuchet MS',
			Verdana,
			sans-serif;
		padding-bottom: calc(1rem + clamp(3.6rem, 8vw, 6rem));
	}

	.pastels svg {
		position: absolute;
		inset: auto 0 0;
		width: 100%;
		height: clamp(3.6rem, 8vw, 6rem);
	}
	.pastels .swatches {
		top: 0;
		height: 0.42rem;
	}

	.redesigning .minimalist {
		background: white;
		color: #252525;
		margin-top: calc(-1 * var(--paragraph-gap));
		font:
			400 1.18em/1.52 Georgia,
			'Times New Roman',
			serif;
		letter-spacing: -0.015em;
	}

	.minimalist::first-letter {
		float: left;
		margin: 0.055em 0.095em 0 0;
		font:
			bold 3.7em/0.77 Georgia,
			'Times New Roman',
			serif;
	}

	.minimalist::after {
		content: '';
		display: block;
		width: 0.22em;
		height: 0.22em;
		margin: 1.15em auto 0.1em;
		border-radius: 50%;
		background: #555;
		box-shadow:
			-1em 0 #555,
			1em 0 #555;
	}

	.motion-study {
		display: grid;
		grid-template-columns: minmax(0, 1fr) clamp(5.5rem, 31%, 9.5rem);
		align-items: center;
		gap: clamp(0.8rem, 2vw, 1.45rem);
		text-wrap: pretty;
	}

	.horse {
		width: 100%;
		aspect-ratio: 184 / 135;
		outline: 1px solid #533a2559;
		outline-offset: 3px;
	}

	.horse:focus-visible {
		outline: 3px solid var(--lapis);
	}

	.horse img {
		width: 100%;
		height: 100%;
		object-fit: cover;
		object-position: left center;
		filter: sepia(0.35);
	}

	.scrawlings {
		--link-color: #205fbf;
		--link-hover: #123b83;
		background: #fff;
		color: #242830;
		font:
			400 1.09em/1.5 Georgia,
			serif;
		text-wrap: pretty;
	}

	:global(.dark) .scrawlings {
		--link-color: #96c1ff;
		--link-hover: #c7deff;
		background: #242830;
		color: #efefef;
	}

	.scrawlings time {
		font:
			0.86em ui-monospace,
			monospace;
	}

	.scrawlings__tags {
		color: #242830;
		font-size: 0.84em;
	}

	.scrawlings__tags span {
		padding: 0.1em 0.35em;
		background: #e8bd7d;
	}

	.scrawlings__tags span:nth-child(2) {
		background: #7de8a8;
	}

	.scrawlings__tags span:nth-child(3) {
		background: #e87dbd;
	}

	.scrawlings__tags span:nth-child(4) {
		background: #7da8e8;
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
