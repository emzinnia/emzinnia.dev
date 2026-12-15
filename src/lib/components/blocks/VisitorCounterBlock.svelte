<script lang="ts">
	import { onDestroy, onMount, type Snippet } from 'svelte';
	import type { Attachment } from 'svelte/attachments';
	import { prefersReducedMotion } from 'svelte/motion';
	import VisitorHandle from './VisitorHandle.svelte';
	import { reelPositions, visitorDigits, visitorRush, visitorTickMs } from './visitorCounter';

	let { id = 'visitor-counter', decoration }: { id?: string; decoration?: Snippet } = $props();

	const faces = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
	const format = new Intl.NumberFormat('en-US');
	let visible = $state(false);
	const moving = $derived(visible && !prefersReducedMotion.current);
	let reels = $state.raw(reelPositions(visitorDigits(0)));
	const reading = $derived(reels.map((position) => position % 10).join(''));
	let rush = $state.raw<ReturnType<typeof visitorRush>>();
	let payoutTimer: number;
	let turns = $state(0);
	let bonus = 0;
	let lastTick = 0;
	let lastPull = -Infinity;

	function pullHandle(strength: number) {
		const now = performance.now();
		rush = visitorRush(strength);
		bonus += rush.visitors;
		reels = reelPositions(visitorDigits(lastTick, bonus), reels);
		// A stationary payout also needs to clear, even with all motion disabled.
		clearTimeout(payoutTimer);
		payoutTimer = window.setTimeout(() => (rush = undefined), rush.duration + 800);
		if (!moving) return;

		// Whole extra turns land on the correct digits. Limit the winding
		// speed when the handle is pulled again before the reels settle.
		turns += Math.min(rush.turns, Math.round((now - lastPull) / 150));
		lastPull = now;
	}

	// Hydrate the static seed before starting any motion, even below the fold.
	onMount(() => {
		lastTick = Date.now();
		reels = reelPositions(visitorDigits(lastTick));
	});
	onDestroy(() => clearTimeout(payoutTimer));

	const watchCounter: Attachment<HTMLDivElement> = (element) => {
		if (prefersReducedMotion.current) return;

		let timer: number;
		let inView = false;
		function advance() {
			window.clearTimeout(timer);
			visible = inView && !document.hidden;
			if (!visible) return;

			lastTick = Date.now();
			reels = reelPositions(visitorDigits(lastTick, bonus), reels);
			timer = window.setTimeout(advance, visitorTickMs - (lastTick % visitorTickMs));
		}

		const observer = new IntersectionObserver(([entry]) => {
			inView = entry.isIntersecting;
			advance();
		});
		observer.observe(element);
		document.addEventListener('visibilitychange', advance);
		return () => {
			visible = false;
			observer.disconnect();
			document.removeEventListener('visibilitychange', advance);
			window.clearTimeout(timer);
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
							style:--lag={index * 65 + 'ms'}
						>
							{#each faces as digit (digit)}
								<span style:--face={digit * 36 + 'deg'}>{digit}</span>
							{/each}
						</div>
					{/each}
				</div>
			</div>
			<VisitorHandle onpull={pullHandle} />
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
		background: #24318a;
		color: #fff4e8;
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
		background: url('$lib/assets/visitor/skyline.svg') center bottom / max(100%, 31rem) auto
			no-repeat;
	}

	.signoff::before {
		content: '';
		position: absolute;
		inset: 0;
		z-index: -1;
		background: url('$lib/assets/visitor/stars.svg') 0 0 / 100% 100% no-repeat;
	}

	h2 {
		font: inherit;
		font-size: 4cqw;
		line-height: 1.1;
		text-align: center;
		white-space: nowrap;
		text-shadow:
			0 0.08em #a19be3,
			0 0.16em #16133e,
			0.08em 0.16em #16133e;
	}

	em {
		display: block;
		margin-top: 0.08em;
		font-size: 1.44em;
		font-style: normal;
		color: #ffcf9f;
		text-shadow:
			0 0.08em #e46a55,
			0 0.16em #1b153f,
			0.08em 0.16em #1b153f;
	}

	/* All parts share the cabinet's 192 × 64 source grid. */
	.machine {
		--unit: calc(100cqw / 192);
		position: relative;
		container-type: inline-size;
		width: 100%;
		aspect-ratio: 3;
	}

	.machine::before {
		content: '';
		position: absolute;
		inset: 89% 10% -3% 2%;
		background: #17133d99;
		clip-path: polygon(0 0, 100% 0, 100% 60%, 97% 60%, 97% 100%, 3% 100%, 3% 75%, 0 75%);
	}

	.case {
		position: absolute;
		inset: 0;
		z-index: 1;
		pointer-events: none;
		background: url('$lib/assets/visitor/cabinet.svg') 0 0 / 100% 100% no-repeat;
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
		color: #ffeb92;
		text-shadow: 0 var(--unit) #ac4b32;
		letter-spacing: 0.13em;
		text-indent: 0.13em;
		text-transform: uppercase;
	}

	.bonus {
		color: #fff9cf;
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

	/* Hard bands tint both the type and the ivory as it rolls into the recess. */
	.window::after {
		content: '';
		position: absolute;
		inset: 0;
		background: linear-gradient(
			#2c173ec7 0 7.7%,
			#6332497d 7.7% 15.4%,
			#c579474a 15.4% 23.1%,
			transparent 23.1% 73.1%,
			#c579474a 73.1% 80.8%,
			#8c3d5073 80.8% 88.5%,
			#421b40a3 88.5% 96.2%,
			#211633db 96.2%
		);
	}

	.reel {
		position: relative;
		flex: 1;
		/* Cancel an in-flight spin immediately on reduced motion or scroll away. */
		transition: none;
		background: linear-gradient(
			#f4cea1 0 27%,
			#fff3cf 27% 35%,
			#fffae3 35% 50%,
			#ffefc7 50% 69%,
			#ffd898 69%
		);
		box-shadow:
			inset var(--unit) 0 #ffffff50,
			inset calc(-1 * var(--unit)) 0 #a3503e44;
		color: #211935;
	}

	.reel:nth-child(3n + 4) {
		margin-left: calc(3 * var(--unit));
	}

	.reel:nth-last-child(-n + 3) {
		color: #bf2242;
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

		/* The highlights move with the panel. Each step advances one bulb. */
		.moving .case:has(.bonus)::before,
		.moving .case:has(.bonus)::after {
			--step: calc(11 * var(--unit));
			content: '';
			position: absolute;
			top: calc(12 * var(--unit));
			left: calc(11 * var(--unit));
			width: calc(4 * var(--unit));
			aspect-ratio: 1;
			background: #fffef2;
			box-shadow:
				var(--unit) 0 #fff99b,
				calc(-1 * var(--unit)) 0 #fff99b,
				0 var(--unit) #fff99b,
				0 calc(-1 * var(--unit)) #fff99b;
			opacity: 0;
			animation: chase 540ms steps(3) 3;
		}

		.moving .case:has(.bonus)::after {
			--step: calc(-11 * var(--unit));
			left: calc(157 * var(--unit));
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

	@keyframes chase {
		from {
			opacity: 1;
			transform: translateX(0);
		}
		to {
			opacity: 1;
			transform: translateX(calc(3 * var(--step)));
		}
	}

	.shower i {
		position: absolute;
		top: calc(7 * var(--unit));
		width: calc(7 * var(--unit));
		aspect-ratio: 1;
		background: url('$lib/assets/visitor/payout.svg') left bottom / 400% 200% no-repeat;
		animation: fly 1220ms steps(30) both;
		/* Horizontal velocity is constant. Vertical velocity changes with gravity. */
		transform: translate(
			calc(var(--drift) * var(--flight) * var(--unit)),
			calc((124 * var(--flight) - var(--lift)) * var(--flight) * var(--unit))
		);
	}

	.shower i:nth-child(3n) {
		width: calc(5 * var(--unit));
		background-position: 33.333% bottom;
	}

	.shower i:nth-child(3n + 1) {
		width: calc(10 * var(--unit));
		background-position: left top;
		animation:
			fly 1220ms steps(30) both,
			flip 360ms steps(4) 4;
	}

	@keyframes flip {
		to {
			background-position: 133.333% top;
		}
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
			padding: clamp(1.75rem, 8cqw, 3rem) 4cqw clamp(2rem, 10cqw, 3.25rem);
			gap: clamp(1.1rem, 6cqw, 2rem);
		}

		.signoff::before {
			background-position: left max(0px, 50cqw - 16.25rem) top max(-1.5rem, -4.3cqw);
			background-size: min(218%, 71rem) min(54.5cqw, 17.75rem);
		}

		h2 {
			font-size: min(8.6cqw, 2.75rem);
		}

		.machine {
			max-width: 34rem;
		}
	}
</style>
