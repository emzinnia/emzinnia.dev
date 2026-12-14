<script lang="ts">
	import { onMount } from 'svelte';
	import type { Attachment } from 'svelte/attachments';
	import { prefersReducedMotion } from 'svelte/motion';
	import VisitorHandle from './VisitorHandle.svelte';
	import { reelPositions, visitorDigits, visitorRush, visitorTickMs } from './visitorCounter';

	const faces = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
	const format = new Intl.NumberFormat('en-US');
	let playing = $derived(!prefersReducedMotion.current);
	let visible = $state(false);
	let reels = $state.raw(reelPositions(visitorDigits(0)));
	const playLabel = $derived(playing ? 'Pause visitor counter' : 'Start visitor counter');
	const reading = $derived(reels.map((position) => position % 10).join(''));
	let rush = $state.raw<ReturnType<typeof visitorRush>>();
	let turns = $state(0);
	let bonus = 0;
	let lastTick = 0;
	let lastPull = -Infinity;

	function pullHandle(strength: number) {
		const now = performance.now();
		rush = visitorRush(strength);
		bonus += rush.visitors;
		reels = reelPositions(visitorDigits(lastTick, bonus), reels);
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

	const watchCounter: Attachment<HTMLDivElement> = (element) => {
		if (!playing) return;

		let timer: number;
		function advance() {
			window.clearTimeout(timer);
			if (!visible || document.hidden) return;

			lastTick = Date.now();
			reels = reelPositions(visitorDigits(lastTick, bonus), reels);
			timer = window.setTimeout(advance, visitorTickMs - (lastTick % visitorTickMs));
		}

		const observer = new IntersectionObserver(([entry]) => {
			visible = entry.isIntersecting;
			advance();
		});
		observer.observe(element);
		document.addEventListener('visibilitychange', advance);
		return () => {
			observer.disconnect();
			document.removeEventListener('visibilitychange', advance);
			window.clearTimeout(timer);
		};
	};
</script>

<div id="visitor-counter">
	<div class="signoff">
		<h2 id="visitor-counter-heading">Thanks for visiting <em>my website!</em></h2>
		<div class="machine" {@attach watchCounter} style:--rush-time={(rush?.duration ?? 0) + 'ms'}>
			<div class="case">
				<button
					class="label"
					type="button"
					aria-label={playLabel}
					title={playLabel}
					onclick={() => (playing = !playing)}
				>
					<span
						>Visitors
						<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
							{#if playing}
								<path d="M5 4h5v16H5zm9 0h5v16h-5z" />
							{:else}
								<path d="M6 3v18l15-9z" />
							{/if}
						</svg>
					</span>
				</button>
				<span class="sr-only" aria-live="off"
					>{format.format(Number(reading))} imaginary visitors</span
				>
				<div class={['window', { playing: playing && visible }]} aria-hidden="true">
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
			{#if rush}
				{#key rush}
					<div class="bonus" aria-hidden="true" onanimationend={() => (rush = undefined)}>
						+{format.format(rush.visitors)}
					</div>
					{#if playing && visible && !prefersReducedMotion.current}
						<div class="shower" aria-hidden="true">
							{#each Array.from({ length: rush.turns * 5 }, (_, i) => i) as i (i)}
								<i
									style:left={i % 2 ? '78%' : '11%'}
									style:--drift={(i % 2 ? -1 : 1) * (((i * 17) % 53) - 18) + 'cqw'}
									style:--lift={40 + ((i * 13) % 21) + 'cqw'}
									style:animation-delay={((i * 79) % 460) + 'ms'}
								></i>
							{/each}
						</div>
					{/if}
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

	#visitor-counter {
		container-type: inline-size;
		height: 100%;
		background: #24318a;
		color: #fff4e8;
	}

	.signoff {
		display: grid;
		grid-template-columns: 42fr 56fr;
		gap: 2cqw;
		align-items: center;
		min-height: 100%;
		padding: 4cqw;
		background: radial-gradient(ellipse at 75% 45%, #414dae, transparent 58%);
	}

	h2 {
		font: 400 4.05cqw/1.12 var(--font-serif);
		letter-spacing: -0.055em;
	}

	em {
		display: block;
		font-size: 1.15em;
		color: #ffcf9f;
	}

	.machine {
		position: relative;
		container-type: inline-size;
		width: 100%;
	}

	.case {
		position: relative;
		z-index: 1;
		pointer-events: none;
		width: 89%;
		padding: 1.25cqw 3cqw 3cqw;
		border-radius: 3.5cqw;
		background: linear-gradient(#303452, #15172e);
		border: 0.8cqw solid #e2a451;
		box-shadow:
			inset 0 0 0 0.35cqw #864224,
			inset 0 0.5cqw 0 0.1cqw #ffdf85,
			0 -0.4cqw 0 #fff4af,
			0 0.9cqw 0 #a35b2c,
			0 1.3cqw 0 #53262c,
			0 2cqw 0 0.1cqw #171841,
			0 3cqw 4cqw #0b103c80;
	}

	.label {
		pointer-events: auto;
		cursor: pointer;
		width: 100%;
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 2cqw;
		height: max(6cqw, 1.4rem);
		font: 830 max(2.6cqw, 0.6875rem)/1 var(--font-sans);
		color: #ffdc84;
		letter-spacing: 0.32em;
		text-indent: 0.32em;
		text-transform: uppercase;
		text-shadow: 0 0.25cqw #4c2620;
	}

	.label span {
		display: flex;
		align-items: center;
		gap: 0.35em;
	}

	.label svg {
		width: 1.08em;
	}

	.label:hover {
		color: #fff9db;
	}

	.label:focus-visible {
		outline: 2px solid white;
		border-radius: 0.5rem;
	}

	.case::before,
	.case::after {
		content: '';
		position: absolute;
		top: calc(1.25cqw + max(3cqw, 0.7rem));
		left: 3.4cqw;
		transform: translateY(-50%);
		width: 1.85cqw;
		aspect-ratio: 1;
		border-radius: 50%;
		background: linear-gradient(
			135deg,
			#ffefb0 18%,
			#d19045 42%,
			#632d1c 46% 55%,
			#ffe09b 58%,
			#b7732d
		);
		box-shadow: 0 0.25cqw 0.3cqw #0a0a17;
	}

	.case::after {
		left: auto;
		right: 3.4cqw;
		transform: translateY(-50%) scaleX(-1);
	}

	.label::before,
	.label::after {
		content: '';
		width: 18cqw;
		height: 0.85cqw;
		background: linear-gradient(90deg, #bc7342, #ffe799);
		clip-path: polygon(0 0, 100% 0, 100% 100%, 0 35%);
	}

	.label::after {
		transform: scaleX(-1);
	}

	.window {
		position: relative;
		display: flex;
		height: 14cqw;
		gap: 0.3cqw;
		border: 0.5cqw solid #0f0d19;
		border-radius: 1.2cqw;
		overflow: hidden;
		background: #18141e;
		box-shadow: 0 0.35cqw 0 #747493;
	}

	.window::after {
		content: '';
		position: absolute;
		inset: 0;
		background: linear-gradient(
			#1c0d19aa,
			#52342a30 19%,
			transparent 39% 60%,
			#482d1d40 84%,
			#1c0d19c9
		);
		box-shadow: inset 0 0.6cqw 0.9cqw #120d16a6;
	}

	.reel {
		position: relative;
		flex: 1;
		/* Cancel an in-flight spin immediately when paused or scrolled away. */
		transition: none;
		background: linear-gradient(#d9b795, #fff2cc 26%, #fffef1 44%, #f9e6bb 74%, #dcbe98);
		box-shadow:
			inset 0.25cqw 0 #fffc,
			inset -0.3cqw 0 #64451c44;
		color: #201b30;
	}

	.reel:nth-child(3n + 4) {
		margin-left: 0.8cqw;
	}

	.reel:nth-last-child(-n + 3) {
		color: #b51d32;
	}

	.playing .reel {
		transition:
			--visitor-angle var(--step-time, 195ms) cubic-bezier(0.25, 0.02, 0.38, 1),
			--visitor-spin calc(var(--rush-time) + var(--lag)) cubic-bezier(0.15, 0.12, 0.22, 1);
	}

	.playing .reel:nth-last-child(n + 5) {
		--step-time: 460ms;
	}

	.reel span {
		/* Keep the axle and face in a single transform so flattened 3D layers
		   still paint correctly. Fade the far side as it turns out of sight. */
		--radius: 13.5cqw;
		--rotation: calc(var(--visitor-angle) + var(--visitor-spin) - var(--face));
		position: absolute;
		inset: 0;
		display: grid;
		place-items: center;
		backface-visibility: hidden;
		transform: perspective(50cqw) translateZ(calc(-1 * var(--radius))) rotateX(var(--rotation))
			translateZ(var(--radius));
		opacity: clamp(0, 2 * cos(var(--rotation)), 1);
		font: 830 7.5cqw/1 var(--font-sans);
		font-variant-numeric: tabular-nums;
	}

	.bonus {
		position: absolute;
		bottom: calc(100% + 1.6cqw);
		left: 44.5%;
		translate: -50% 0;
		font: 850 max(3.4cqw, 0.7rem)/1 var(--font-sans);
		color: #ffeb92;
		text-shadow: 0 0.3cqw #814126;
		pointer-events: none;
		animation: payout calc(var(--rush-time) + 800ms) both;
	}

	@keyframes payout {
		0%,
		100% {
			opacity: 0;
		}
		8%,
		84% {
			opacity: 1;
		}
	}

	@property --flight {
		syntax: '<number>';
		inherits: false;
		initial-value: 0;
	}

	.shower {
		position: absolute;
		inset: 0 11% 0 0;
		z-index: 2;
		pointer-events: none;
		border-radius: 3.5cqw;
		animation: glow var(--rush-time) both;
	}

	@keyframes glow {
		12%,
		46% {
			box-shadow:
				0 0 3.6cqw #ffb327,
				inset 0 0 1.2cqw #fff3af;
		}
	}

	.shower i {
		position: absolute;
		top: 6%;
		width: 1.4cqw;
		height: 2.3cqw;
		background: #ffda55;
		animation: fly 1200ms linear both;
		/* Horizontal velocity is constant. Vertical velocity changes with gravity. */
		transform: translate(
				calc(var(--drift) * var(--flight)),
				calc((83cqw * var(--flight) - var(--lift)) * var(--flight))
			)
			rotate(calc(var(--flight) * 410deg)) rotateY(calc(var(--flight) * 2turn));
	}

	.shower i:nth-child(3n) {
		background: #ffa1b8;
	}
	.shower i:nth-child(3n + 1) {
		background: #fff8dd;
		width: 2.9cqw;
		height: 2.9cqw;
		clip-path: polygon(50% 0, 65% 35%, 100% 50%, 65% 65%, 50% 100%, 35% 65%, 0 50%, 35% 35%);
	}

	@keyframes fly {
		from {
			--flight: 0;
			opacity: 0;
		}
		8%,
		56% {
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
			text-align: center;
			padding: clamp(1.75rem, 7cqw, 3rem) 5cqw clamp(2rem, 9cqw, 3.25rem);
			gap: clamp(1.25rem, 6cqw, 2rem);
		}

		h2 {
			font-size: min(8.5cqw, 2.75rem);
		}

		.machine {
			max-width: 33rem;
		}
	}
</style>
