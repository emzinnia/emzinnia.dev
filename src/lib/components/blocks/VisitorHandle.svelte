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
	<span class="knob"></span>
</button>

<style>
	button {
		--pivot: 53%;
		--reach: calc(var(--stroke) * 50%);
		/* The ball sweeps towards us as the arm swings past the axle. */
		--depth: sin(calc(clamp(0, var(--pull), 1) * 180deg));
		position: absolute;
		inset: calc(4 * var(--unit)) 0 calc(4 * var(--unit)) auto;
		width: max(calc(22 * var(--unit)), 44px);
		touch-action: none;
		user-select: none;
		cursor: grab;
	}

	button:active {
		cursor: grabbing;
	}

	.shaft {
		position: absolute;
		right: calc(8 * var(--unit));
		top: calc(var(--pivot) - var(--reach));
		width: calc(6 * var(--unit));
		height: var(--reach);
		background: linear-gradient(
			90deg,
			#19122d 0 16.67%,
			#ec873a 16.67% 33.33%,
			#fffabd 33.33% 50%,
			#ffca59 50% 66.67%,
			#9a3f2f 66.67% 83.33%,
			#19122d 83.33%
		);
		transform-origin: bottom;
		transform: scaleY(calc(1 - 2 * var(--pull)));
	}

	button::after {
		content: '';
		position: absolute;
		right: calc(2 * var(--unit));
		top: var(--pivot);
		transform: translateY(-50%);
		width: calc(24 * var(--unit));
		aspect-ratio: 6 / 5;
		background: url('$lib/assets/visitor/hub.svg') center / contain no-repeat;
	}

	.knob {
		position: absolute;
		top: calc(var(--pivot) + (2 * var(--pull) - 1) * var(--reach));
		right: calc((11 - 2 * var(--depth)) * var(--unit));
		transform: translate(50%, -50%) scale(calc(1 + 0.17 * var(--depth)));
		z-index: 1;
		width: calc(20 * var(--unit));
		aspect-ratio: 1;
		background: url('$lib/assets/visitor/knob.svg') center / contain no-repeat;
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
