<script lang="ts">
	import { onMount } from 'svelte';
	import type { Attachment } from 'svelte/attachments';
	import { prefersReducedMotion } from 'svelte/motion';
	import { reelPositions, visitorDigits, visitorTickMs } from './visitorCounter';

	const faces = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
	const format = new Intl.NumberFormat('en-US');
	let playing = $derived(!prefersReducedMotion.current);
	let visible = $state(false);
	let reels = $state.raw(reelPositions(visitorDigits(0)));
	const leverLabel = $derived(playing ? 'Pause visitor counter' : 'Start visitor counter');
	const reading = $derived(reels.map((position) => position % 10).join(''));

	// Hydrate the static seed before starting any motion, even below the fold.
	onMount(() => {
		reels = reelPositions(visitorDigits(Date.now()));
	});

	const watchCounter: Attachment<HTMLDivElement> = (element) => {
		if (!playing) return;

		let timer: number;
		function advance() {
			window.clearTimeout(timer);
			if (!visible || document.hidden) return;

			const now = Date.now();
			reels = reelPositions(visitorDigits(now), reels);
			timer = window.setTimeout(advance, visitorTickMs - (now % visitorTickMs));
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
		<div class="machine" {@attach watchCounter}>
			<div class="case">
				<div class="label" aria-hidden="true"><span>Visitors</span></div>
				<span class="sr-only" aria-live="off"
					>{format.format(Number(reading))} imaginary visitors</span
				>
				<div class={['window', { playing: playing && visible }]} aria-hidden="true">
					{#each reels as position, index (index)}
						<div class="reel" style:--visitor-angle={position * 36 + 'deg'}>
							{#each faces as digit (digit)}
								<span style:--face={digit * 36 + 'deg'}>{digit}</span>
							{/each}
						</div>
					{/each}
				</div>
			</div>
			<button
				type="button"
				class={{ playing }}
				aria-label={leverLabel}
				title={leverLabel}
				onclick={() => (playing = !playing)}
			>
				<span class="knob">
					<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
						{#if playing}
							<path d="M5 4h5v16H5zm9 0h5v16h-5z" />
						{:else}
							<path d="M6 3v18l15-9z" />
						{/if}
					</svg>
				</span>
			</button>
		</div>
	</div>
</div>

<style>
	@property --visitor-angle {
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
		transition: --visitor-angle 195ms cubic-bezier(0.25, 0.02, 0.38, 1);
	}

	.playing .reel:nth-last-child(n + 5) {
		transition-duration: 460ms;
	}

	.reel span {
		/* Keep the axle and face in a single transform so flattened 3D layers
		   still paint correctly. Fade the far side as it turns out of sight. */
		--radius: 13.5cqw;
		--rotation: calc(var(--visitor-angle) - var(--face));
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

	button {
		position: absolute;
		inset: 0 0 0 auto;
		width: max(11cqw, 44px);
		cursor: pointer;
		color: #fff8d3;
	}

	button::before,
	button::after {
		content: '';
		position: absolute;
		border: max(1px, 0.32cqw) solid #1a1427;
		background: linear-gradient(#854020, #ffd274 23%, #ffefac 38%, #cd7b30 68%, #63302a);
	}

	button::before {
		right: 3cqw;
		top: 43%;
		width: 10cqw;
		height: 41%;
		border-radius: 1.4cqw;
		box-shadow: 0 0.6cqw 0 #171841;
	}

	button::after {
		right: 4cqw;
		top: 18%;
		width: 2.6cqw;
		height: 44%;
		border-radius: 1cqw;
		background: linear-gradient(90deg, #8f5025, #ffdf82 26%, #fff6cb 46%, #9c5026);
		transform-origin: bottom;
		transform: scaleY(-0.72);
	}

	.knob {
		position: absolute;
		top: 73%;
		right: 5.3cqw;
		transform: translateX(50%);
		z-index: 1;
		display: grid;
		place-items: center;
		width: max(9.5cqw, 1.75rem);
		aspect-ratio: 1;
		border-radius: 50%;
		border: max(1px, 0.32cqw) solid #401324;
		background: radial-gradient(
			circle at 34% 18%,
			#ffdaaa,
			#ff6051 17%,
			#eb2231 49%,
			#920f2b 74%,
			#510c24
		);
		box-shadow:
			inset 0 0.25cqw 0.4cqw #fff8,
			0 0.6cqw 0 #5a1231,
			0 1.3cqw 1cqw #110f3f66;
	}

	button.playing::after {
		transform: scaleY(1);
	}

	button.playing .knob {
		top: -4%;
	}

	.knob svg {
		width: 56%;
		filter: drop-shadow(0 0.2cqw 0.15cqw #7a121d);
	}

	button:focus-visible {
		outline: none;
	}

	button:focus-visible .knob {
		outline: 2px solid white;
		outline-offset: 3px;
	}

	button:hover .knob {
		filter: brightness(1.12);
	}

	@media (prefers-reduced-motion: no-preference) {
		button::after {
			transition: transform 220ms ease-in-out;
		}

		.knob {
			transition: top 220ms ease-in-out;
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
