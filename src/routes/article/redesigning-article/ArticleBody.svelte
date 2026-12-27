<script lang="ts">
	import type { Snippet } from 'svelte';
	import AchievementBadge from '$lib/components/blocks/AchievementBadge.svelte';
	import { achievementsStore } from '$lib/stores/achievementsStore.svelte';
	import gallop from '$lib/images/optimized/muybridge-gallop.webp';

	let { children }: { children?: Snippet } = $props();
	const articleAchievement = 'read-the-first-article';
	const claimed = $derived(achievementsStore.hasUnlocked(articleAchievement));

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
</script>

<div class="article-body">
	<p>
		Redesigning things is fun. It’s basically the easiest way to achieve literally nothing while
		feeling amazing about it.
	</p>
	<p>
		My personal website has always been my little guinea pig for new ideas. It’s been with me since
		2012, although the domain name keeps changing like someone’s smashing a keyboard.
	</p>
	<p class="pastels">
		<svg class="swatches" viewBox="0 0 5 1" preserveAspectRatio="none" aria-hidden="true">
			<path fill="#39b3a2" d="M0 0h1v1H0z" />
			<path fill="#83cce0" d="M1 0h1v1H1z" />
			<path fill="#acaad9" d="M2 0h1v1H2z" />
			<path fill="#ffab99" d="M3 0h1v1H3z" />
			<path fill="#ffe492" d="M4 0h1v1H4z" />
		</svg>
		It was with me through the “flat” era, when skeuomorphism died its gruesome death. I went with a beautiful
		palette of seafoam green and sanguine pastels. I ripped my profile picture straight from my ex’s Instagram.
		I posted it on a design feedback forum once and it got ripped to shreds. :')
		<svg viewBox="0 0 740 90" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
			<circle cx="530" cy="49" r="38" fill="#ffe492" />
			<path
				fill="#fff9e7"
				d="M94 32a12 12 0 0 1 13-11 18 18 0 0 1 34 1 11 11 0 0 1 14 10zm301 11a9 9 0 0 1 12-9 13 13 0 0 1 24 2 8 8 0 0 1 10 7z"
			/>
			<path fill="#acaad9" d="M0 71 90 45l55 25L276 5l77 51 47-10 75 26 110-24 155 29v13H0z" />
			<path fill="#8e92c9" d="m276 5 77 51-46 8z" />
			<path fill="#fff8ec" d="m231 27 45-22 34 22-24-5-9 8-13-10z" />
			<path fill="#ffab99" d="m290 90 109-27 68 8 110-39 86 37 77-27v48z" />
			<path fill="#5dbdb0" d="M0 26 137 63l62-14 154 33 96-13 77 9 139-60 75 31v41H0z" />
			<path fill="#22877d" d="m0 67 95-26 106 33 53-11 96 27H0zm523 23 105-35 45 8 67-24v51z" />
		</svg>
	</p>
	<p class="minimalist">
		At one point, I decided to that my design sensibilities needed to "mature," which resulted in
		this serif, minimalist design that looked like Medium if whoever designed Medium also had no
		money. (Was that company ever actually profitable? I digress.)
	</p>
	<p>
		And my article titles were hilariously pretentious. Take “The Cost of Our Sins: Trigonometry in
		CSS,” for instance. That article was basically the worst way to learn either trigonometry or
		CSS.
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
		I was probably most active on my website in <time datetime="2016">2016</time>, shortly after I
		dropped out of college. From then on, the design was pretty simple—a list of articles and their
		tags
		<span class="scrawlings__tags">
			<span>#redesign</span>
			<span>#writing</span>
			<span>#creation</span>
			<span>#destruction</span>
		</span>. I wrote a lot about TypeScript and TC39 proposals. I’m still holding out hope for the
		<a
			href="https://github.com/tc39/proposal-pipeline-operator"
			rel="noopener noreferrer"
			target="_blank">pipeline operator</a
		>.
	</p>
	<p>
		That was also around the time I switched to GitHub Pages and a custom-rolled microframework. You
		could tell how much my website sucked by the
		<img
			class="badge"
			src="https://img.shields.io/badge/github-badge-green"
			width="88"
			height="20"
			alt="GitHub badge"
		/>
		and how red it was that day.
	</p>
	<p>
		Honestly, as charmless as that version of my website was, it lasted the longest. Even though I
		“redesigned” it several times, the list of articles and projects stayed at the heart of the site
		for over a decade.
	</p>
	<p>
		So that brings us to now. I’m not even sure
		<a
			href="https://share.google/aimode/dCOWim6gvIuPSBEKV"
			rel="noopener noreferrer"
			target="_blank">anyone reads tech articles anymore</a
		>. Somehow, that makes me even more bullish on the tech article. What excites me is the idea
		that an article can embody the very technology it’s trying to teach—a sublimation of the tech
		itself.
	</p>
	<p>
		AI has blown apart everything we used to gatekeep—about design, about technology, about writing,
		about creating. The only way to preserve the humanity of this website is to make it wildly
		human, to let it reflect every creative craving I’ve ever had.
	</p>
	<p>
		Pat yourself on the back—you’ve earned
		<button
			class="claim"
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
		<span class="claim-status" role="status">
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

<style>
	.article-body {
		--bleed: clamp(1rem, 4vw, 2.6rem);
		--link-color: var(--lapis);
		--link-hover: var(--ink);
	}

	.badge {
		display: inline-block;
		width: 4.62em;
		height: 1.05em;
		vertical-align: -0.15em;
	}

	.claim {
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

	.claim span {
		width: 1.25em;
	}

	.claim:enabled:hover {
		background: #ffc532;
	}

	.claim:focus-visible {
		outline: 3px solid var(--lapis);
		outline-offset: 3px;
	}

	.claim:disabled {
		background: #d9efd8;
		color: #164929;
		cursor: default;
	}

	.claim-status {
		display: block;
		color: #225636;
		font-size: 0.84em;
		font-weight: 600;
	}

	.article-body p {
		margin: 0;
	}

	.article-body .pastels,
	.article-body .minimalist,
	.article-body .scrawlings {
		margin-inline: calc(-1 * var(--bleed));
		padding: 1.6rem var(--bleed);
	}

	.article-body .pastels {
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

	.article-body .minimalist {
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

	@media (prefers-reduced-motion: no-preference) {
		.article-body {
			view-transition-name: article-copy;
		}

		:global(html.article-from-body) .article-body {
			view-transition-name: none;
		}
	}
</style>
