<script lang="ts">
	import { onDestroy, onMount, type Snippet } from 'svelte';
	import type { Attachment } from 'svelte/attachments';
	import { prefersReducedMotion } from 'svelte/motion';
	import VisitorHandle from './VisitorHandle.svelte';
	import { visitorSound } from './visitorAudio';
	import {
		reelLagMs,
		reelPositions,
		visitorDigits,
		visitorRush,
		visitorTickMs
	} from './visitorCounter';

	let { id = 'visitor-counter', decoration }: { id?: string; decoration?: Snippet } = $props();

	const faces = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
	const format = new Intl.NumberFormat('en-US');
	let visible = false;
	let moving = $state(false);
	let reels = $state.raw(reelPositions(visitorDigits(0)));
	const reading = $derived(reels.map((position) => position % 10).join(''));
	let rush = $state.raw<ReturnType<typeof visitorRush>>();
	let payoutTimer: number;
	let turns = $state(0);
	let bonus = 0;
	let lastTick = 0;
	let lastPull = -Infinity;
	let lastPullSpun = false;

	function pullHandle(strength: number) {
		const now = performance.now();
		rush = visitorRush(strength);
		bonus += rush.visitors;
		reels = reelPositions(visitorDigits(lastTick, bonus), reels);
		// A stationary payout also needs to clear, even with all motion disabled.
		clearTimeout(payoutTimer);
		payoutTimer = window.setTimeout(() => (rush = undefined), rush.duration + 800);
		// A pull can arrive before the browser dispatches the change event.
		lastPullSpun = visible && !prefersReducedMotion.current;
		visitorSound.pull(id, rush, lastPullSpun);
		if (!lastPullSpun) return;

		// Whole extra turns land on the correct digits. Limit the winding
		// speed when the handle is pulled again before the reels settle.
		turns += Math.min(rush.turns, Math.round((now - lastPull) / 150));
		lastPull = now;
	}

	// Hydrate the static seed before starting any motion, even below the fold.
	onMount(() => {
		visitorSound.init();
		lastTick = Date.now();
		reels = reelPositions(visitorDigits(lastTick));
	});
	onDestroy(() => clearTimeout(payoutTimer));

	const watchCounter: Attachment<HTMLDivElement> = (element) => {
		// Keep this listener independent of the handle's per-frame motion reads.
		const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
		let reduced = motion.matches;
		let timer: number;
		let inView = false;
		function advance() {
			window.clearTimeout(timer);
			visible = inView && !document.hidden;
			moving = visible && !reduced;
			if (!visible) {
				visitorSound.stop(id);
				return;
			}
			if (reduced) return;

			lastTick = Date.now();
			reels = reelPositions(visitorDigits(lastTick, bonus), reels);
			timer = window.setTimeout(advance, visitorTickMs - (lastTick % visitorTickMs));
		}

		function changeMotion(event: MediaQueryListEvent) {
			reduced = event.matches;
			// Stop an in-flight whir but let a new credit-only payout finish.
			if (reduced && lastPullSpun) visitorSound.stop(id);
			advance();
		}

		const observer = new IntersectionObserver(([entry]) => {
			inView = entry.isIntersecting;
			advance();
		});
		observer.observe(element);
		motion.addEventListener('change', changeMotion);
		document.addEventListener('visibilitychange', advance);
		return () => {
			visible = false;
			observer.disconnect();
			motion.removeEventListener('change', changeMotion);
			document.removeEventListener('visibilitychange', advance);
			window.clearTimeout(timer);
			visitorSound.stop(id);
		};
	};
</script>

<div {id} class="visitor-counter">
	<div class="signoff">
		{@render decoration?.()}
		<h2 id={id + '-heading'}>Thanks for visiting <em>my website!</em></h2>
		<div
			class={['machine', { moving }]}
			{@attach watchCounter}
			style:--rush-time={(rush?.duration ?? 0) + 'ms'}
		>
			<div class="case">
				<button
					type="button"
					class="sound"
					aria-label="Visitor counter sound"
					aria-pressed={$visitorSound}
					title={$visitorSound ? 'Mute slot machine sounds' : 'Enable slot machine sounds'}
					onclick={() => visitorSound.toggle(id)}
				>
					<svg
						aria-hidden="true"
						viewBox="0 0 16 12"
						fill="currentColor"
						shape-rendering="crispEdges"
					>
						<path d="M0 4h3V3h1V2h2V1h2v10H6v-1H4V9H3V8H0z" />
						{#if $visitorSound}
							<path d="M9 3h2v1h1v4h-1v1H9V7h1V5H9zM13 1h2v2h1v6h-1v2h-2V9h1V3h-1z" />
						{:else}
							<path d="M10 3h2v2h2V3h2v2h-2v2h2v2h-2V7h-2v2h-2V7h2V5h-2z" />
						{/if}
					</svg>
				</button>
				<div class="label" aria-hidden="true">
					{#if rush}
						<span class="bonus">+{format.format(rush.visitors)}</span>
					{:else}
						Visitors
					{/if}
				</div>
				<span class="sr-only" aria-live="off"
					>{format.format(Number(reading))} imaginary visitors</span
				>
				<div class="window" aria-hidden="true">
					{#each reels as position, index (index)}
						<div
							class="reel"
							style:--visitor-angle={position * 36 + 'deg'}
							style:--visitor-spin={turns + 'turn'}
							style:--lag={index * reelLagMs + 'ms'}
						>
							{#each faces as digit (digit)}
								<span style:--face={digit * 36 + 'deg'}>{digit}</span>
							{/each}
						</div>
					{/each}
				</div>
			</div>
			<VisitorHandle onpull={pullHandle} onnotch={(tooth) => visitorSound.click(id, tooth)} />
			<div class="sr-only" role="status">
				{#if rush}{format.format(rush.visitors)} extra visitors!{/if}
			</div>
			{#if rush && moving}
				{#key rush}
					<div class="shower" aria-hidden="true">
						{#each Array.from({ length: rush.turns * 4 }, (_, i) => i) as i (i)}
							<i
								style:left={i % 2 ? '76%' : '9%'}
								style:--drift={(i % 2 ? 1 : -1) * (((i * 31 + 19) % 103) - 43)}
								style:--lift={75 + ((i * 7 + 3) % 20)}
								style:animation-delay={((i * 113) % 820) + 'ms'}
							></i>
						{/each}
					</div>
				{/key}
			{/if}
		</div>
	</div>
</div>

<style>
	@property --visitor-angle {
		syntax: '<angle>';
		inherits: true;
		initial-value: 0deg;
	}

	@property --visitor-spin {
		syntax: '<angle>';
		inherits: true;
		initial-value: 0deg;
	}

	@font-face {
		font-family: 'Visitor';
		src: url('$lib/assets/fonts/visitor.woff2') format('woff2');
		font-weight: 800;
		font-display: swap;
	}

	.visitor-counter {
		container-type: inline-size;
		height: 100%;
		--pixel-ink: #101240;
		--highlight: #ffe761;
		--heart: url('$lib/assets/visitor/heart.svg');
		background: #283bc5;
		color: #fff9e8;
		font-family: 'Visitor', var(--font-sans);
		font-weight: 800;
		font-variant-numeric: tabular-nums;
		font-synthesis: none;
		-webkit-font-smoothing: none;
	}

	.signoff {
		position: relative;
		isolation: isolate;
		display: grid;
		grid-template-columns: minmax(0, 39fr) 53fr;
		gap: 2cqw;
		align-items: center;
		min-height: 100%;
		padding: 3.2cqw 3cqw 3.8cqw;
	}

	h2 {
		font: inherit;
		font-size: 4cqw;
		line-height: 1.1;
		text-align: center;
		white-space: nowrap;
	}

	em {
		display: block;
		margin-top: 0.12em;
		font-size: 1.36em;
		font-style: normal;
		color: var(--highlight);
	}

	em::after {
		content: '';
		display: inline-block;
		width: 0.9em;
		aspect-ratio: 1.1;
		margin-left: 0.32em;
		vertical-align: -0.04em;
		background: var(--heart) center / contain no-repeat;
	}

	/* Both the reels and the handle use the cabinet's 196 × 64 source grid. */
	.machine {
		--unit: calc(100cqw / 196);
		position: relative;
		container-type: inline-size;
		width: 100%;
		aspect-ratio: 196 / 64;
	}

	.case {
		position: absolute;
		inset: 0;
		z-index: 1;
		pointer-events: none;
		background: url('$lib/assets/visitor/cabinet.svg') 0 0 / 100% 100% no-repeat;
	}

	.sound {
		position: absolute;
		left: calc(17 * var(--unit));
		top: calc(12 * var(--unit));
		transform: translate(-50%, -50%);
		display: grid;
		place-items: center;
		width: max(44px, calc(18 * var(--unit)));
		height: max(44px, calc(12 * var(--unit)));
		pointer-events: auto;
		cursor: pointer;
		color: var(--pixel-ink);
	}

	.sound svg {
		width: calc(14 * var(--unit));
	}

	.sound:focus-visible {
		outline: none;
	}

	.sound:focus-visible svg {
		outline: 2px solid currentColor;
		outline-offset: 2px;
	}

	@media (hover: hover) {
		.sound:hover svg {
			filter: drop-shadow(0 var(--unit) #fff5d6);
		}
	}

	.label {
		position: absolute;
		top: calc(6 * var(--unit));
		height: calc(11 * var(--unit));
		width: calc(172 * var(--unit));
		display: grid;
		place-items: center;
		font-size: calc(8.4 * var(--unit));
		line-height: 1;
		color: var(--pixel-ink);
		letter-spacing: 0.13em;
		text-indent: 0.13em;
		text-transform: uppercase;
	}

	.bonus {
		font-size: calc(7.4 * var(--unit));
		letter-spacing: normal;
		text-indent: 0;
	}

	.window {
		position: absolute;
		left: calc(10 * var(--unit));
		top: calc(21 * var(--unit));
		width: calc(152 * var(--unit));
		height: calc(26 * var(--unit));
		display: flex;
		gap: var(--unit);
		overflow: hidden;
	}

	/* Darken the neighboring faces as they roll out of the window. */
	.window::after {
		content: '';
		position: absolute;
		inset: 0;
		background: linear-gradient(#101240e6 0 19%, transparent 19% 81%, #101240e6 81%);
	}

	.reel {
		position: relative;
		flex: 1;
		background: var(--pixel-ink);
		/* Cancel an in-flight spin immediately on reduced motion or scroll away. */
		transition: none;
	}

	.reel:nth-child(3n + 4) {
		margin-left: calc(3 * var(--unit));
	}

	.reel:nth-last-child(-n + 3) {
		color: var(--highlight);
	}

	@media (prefers-reduced-motion: no-preference) {
		.moving .reel {
			transition:
				--visitor-angle var(--step-time, 195ms) cubic-bezier(0.25, 0.02, 0.38, 1),
				--visitor-spin calc(var(--rush-time) + var(--lag)) cubic-bezier(0.15, 0.12, 0.22, 1);
		}

		.moving .reel:nth-last-child(n + 5) {
			--step-time: 460ms;
		}

		.moving .case:has(.bonus) {
			animation: recoil 220ms steps(2);
		}
	}

	@keyframes recoil {
		25% {
			translate: 0 calc(2 * var(--unit));
		}
		65% {
			translate: 0 calc(-1 * var(--unit));
		}
	}

	.reel span {
		/* Keep the axle and face in one transform so flattened 3D layers
		   still paint correctly. Fade the far side as it turns out of sight. */
		--radius: calc(26 * var(--unit));
		--rotation: calc(var(--visitor-angle) + var(--visitor-spin) - var(--face));
		position: absolute;
		inset: 0;
		display: grid;
		place-items: center;
		backface-visibility: hidden;
		transform: perspective(50cqw) translateZ(calc(-1 * var(--radius))) rotateX(var(--rotation))
			translateZ(var(--radius));
		opacity: clamp(0, 2 * cos(var(--rotation)), 1);
		font-size: calc(15 * var(--unit));
		line-height: 1;
	}

	@media (prefers-reduced-motion: reduce) {
		.shower {
			display: none;
		}
	}

	@property --flight {
		syntax: '<number>';
		inherits: false;
		initial-value: 0;
	}

	.shower {
		position: absolute;
		inset: 0;
		pointer-events: none;
	}

	.shower i {
		position: absolute;
		top: calc(7 * var(--unit));
		width: calc(7 * var(--unit));
		aspect-ratio: 1;
		background: var(--heart) center / contain no-repeat;
		animation: fly 1220ms steps(30) both;
		/* Horizontal velocity is constant. Vertical velocity changes with gravity. */
		transform: translate(
			calc(var(--drift) * var(--flight) * var(--unit)),
			calc((124 * var(--flight) - var(--lift)) * var(--flight) * var(--unit))
		);
	}

	.shower i:nth-child(3n) {
		width: calc(5 * var(--unit));
	}

	.shower i:nth-child(3n + 1) {
		width: calc(10 * var(--unit));
	}

	.shower i:is(:nth-child(4n + 2), :nth-child(4n + 3)) {
		background: var(--highlight);
		clip-path: polygon(
			33% 0,
			67% 0,
			67% 33%,
			100% 33%,
			100% 67%,
			67% 67%,
			67% 100%,
			33% 100%,
			33% 67%,
			0 67%,
			0 33%,
			33% 33%
		);
	}

	@keyframes fly {
		from {
			--flight: 0;
		}
		60% {
			opacity: 1;
		}
		to {
			--flight: 1;
			opacity: 0;
		}
	}

	@container (max-width: 48rem) {
		.signoff {
			grid-template-columns: 1fr;
			justify-items: center;
			padding: min(12cqw, 3rem) 4cqw min(14cqw, 3.5rem);
			gap: min(9cqw, 2.5rem);
		}

		h2 {
			font-size: min(8.6cqw, 2.75rem);
		}

		.machine {
			max-width: 34rem;
		}
	}

	/* In the shared row, keep the sign-off above the reels on one line. */
	@media (min-width: 48rem) {
		@container (width <= 36rem) {
			.signoff {
				padding: 4cqw;
				gap: 3cqw;
				align-content: center;
			}

			h2 {
				font-size: 4.6cqw;
			}

			em {
				display: inline;
				font-size: inherit;
			}

			.machine {
				width: 89%;
			}
		}
	}
</style>
