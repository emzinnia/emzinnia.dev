<script lang="ts">
	import { onDestroy } from 'svelte';
	import { prefersReducedMotion, Spring } from 'svelte/motion';
	import { pullStrength } from './visitorCounter';

	let { onpull }: { onpull: (strength: number) => void } = $props();

	const stroke = 0.84;
	const pull = new Spring(0, { stiffness: 0.14, damping: 0.44, precision: 0.001 });
	let releaseTimer: number;
	let moved = false;
	let drag = $state.raw<{
		id: number;
		start: number;
		travel: number;
		lastY: number;
		time: number;
		speed: number;
		fired: boolean;
	}>();
	// Direct manipulation still works with reduced motion, without the automatic swing.
	const depth = $derived(prefersReducedMotion.current && !drag ? 0 : pull.current);

	function grab(event: PointerEvent & { currentTarget: HTMLButtonElement }) {
		if (drag || !event.isPrimary || event.button !== 0) return;
		const button = event.currentTarget;
		button.setPointerCapture(event.pointerId);
		clearTimeout(releaseTimer);
		void pull.set(depth, { instant: true });
		const travel = button.getBoundingClientRect().height * stroke;
		moved = false;
		drag = {
			id: event.pointerId,
			start: event.clientY - pull.current * travel,
			travel,
			lastY: event.clientY,
			time: event.timeStamp,
			speed: 0,
			fired: false
		};
	}

	function move(event: PointerEvent) {
		if (!drag || event.pointerId !== drag.id) return;
		const dy = event.clientY - drag.lastY;
		if (!dy || (!moved && Math.abs(dy) < 4)) return;
		moved = true;
		drag.speed = (dy * 1000) / (drag.travel * Math.max(8, event.timeStamp - drag.time));
		drag.time = event.timeStamp;
		drag.lastY = event.clientY;
		const depth = Math.max(0, (event.clientY - drag.start) / drag.travel);
		// Direct tracking through the stroke, then a rubber stop with a little give.
		void pull.set(depth <= 1 ? depth : 1 + 0.06 * Math.tanh(depth - 1), { instant: true });
		if (depth >= 1 && !drag.fired) {
			drag.fired = true;
			onpull(1);
		}
	}

	function reset() {
		drag = undefined;
		void pull.set(0, { instant: prefersReducedMotion.current });
	}

	function release(event: PointerEvent) {
		if (event.pointerId !== drag?.id) return;
		move(event);
		const speed = event.timeStamp - drag.time < 90 ? drag.speed : 0;
		const strength = pullStrength(pull.current, speed);
		if (moved && !drag.fired && strength) onpull(strength);
		reset();
	}

	function cancel(event: PointerEvent) {
		if (drag?.id === event.pointerId) reset();
	}

	// Pointer capture delivers a click after a drag too. Only taps, native
	// keyboard activation and assistive clicks should run the automatic pull.
	function activate(event: MouseEvent) {
		if (drag || (moved && event.detail > 0)) return;
		clearTimeout(releaseTimer);
		if (!prefersReducedMotion.current) {
			pull.target = 1;
			releaseTimer = window.setTimeout(reset, 115);
		}
		onpull(1);
	}

	onDestroy(() => {
		clearTimeout(releaseTimer);
		void pull.set(0, { instant: true });
	});
</script>

<button
	type="button"
	aria-label="Pull the visitor counter handle"
	title="Pull down for more visitors"
	style:--stroke={stroke}
	style:--pull={depth}
	onpointerdown={grab}
	onpointermove={move}
	onpointerup={release}
	onpointercancel={cancel}
	onlostpointercapture={cancel}
	onclick={activate}
>
	<span class="shaft"></span>
	<span class="knob">
		<svg
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			stroke-width="3.2"
			stroke-linejoin="round"
			stroke-linecap="round"
			aria-hidden="true"
		>
			<path d="m5 5 7 6 7-6m-14 8 7 6 7-6" />
		</svg>
	</span>
</button>

<style>
	button {
		--pivot: 55%;
		--reach: calc(var(--stroke) * 50%);
		/* The ball sweeps towards us as the arm swings past the axle. */
		--depth: sin(calc(clamp(0, var(--pull), 1) * 180deg));
		position: absolute;
		inset: 0 0 0 auto;
		width: max(11cqw, 44px);
		touch-action: none;
		user-select: none;
		cursor: grab;
		color: #fff8d3;
	}

	button:active {
		cursor: grabbing;
	}

	button::before,
	button::after,
	.shaft {
		content: '';
		position: absolute;
		border: max(1px, 0.32cqw) solid #1a1427;
	}

	button::before {
		right: 3cqw;
		top: var(--pivot);
		transform: translateY(-50%);
		width: 10cqw;
		height: 41%;
		border-radius: 1.4cqw;
		background: linear-gradient(#854020, #ffd274 23%, #ffefac 38%, #cd7b30 68%, #63302a);
		box-shadow: 0 0.6cqw 0 #171841;
	}

	button::after {
		right: 5.3cqw;
		top: var(--pivot);
		transform: translate(50%, -50%);
		width: 5.7cqw;
		aspect-ratio: 1;
		border-radius: 50%;
		background: radial-gradient(circle at 32% 25%, #fff7ce, #de944a 45%, #653021);
		box-shadow: 0 0.4cqw 0 #54281e;
	}

	.shaft {
		right: 4cqw;
		top: calc(var(--pivot) - var(--reach));
		width: 2.6cqw;
		height: var(--reach);
		border-radius: 1cqw;
		background: linear-gradient(90deg, #8f5025, #ffdf82 26%, #fff6cb 46%, #9c5026);
		transform-origin: bottom;
		transform: scaleY(calc(1 - 2 * var(--pull)));
	}

	.knob {
		position: absolute;
		top: calc(var(--pivot) + (2 * var(--pull) - 1) * var(--reach));
		right: calc(5.3cqw - 1.15cqw * var(--depth));
		transform: translate(50%, -50%) scale(calc(1 + 0.17 * var(--depth)));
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
			0 calc(1.3cqw + var(--depth) * 1cqw) 1cqw #110f3f66;
	}

	.knob svg {
		width: 54%;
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
</style>
