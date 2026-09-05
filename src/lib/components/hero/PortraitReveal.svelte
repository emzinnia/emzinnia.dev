<script lang="ts">
	import me from '$lib/images/hero/me.jpeg';
	import robot from '$lib/images/hero/me-robot.png';
	import type { createPortraitReveal } from './portraitReveal';

	let ready = $state(false);
	let pinned = $state(false);
	let hovered = false;
	let scene: ReturnType<typeof createPortraitReveal> | undefined;

	function mountPortrait(canvas: HTMLCanvasElement) {
		let disposed = false;
		const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
		async function setup() {
			scene?.dispose();
			scene = undefined;
			ready = false;
			if (reducedMotion.matches) return;
			try {
				const { createPortraitReveal } = await import('./portraitReveal');
				if (disposed || reducedMotion.matches || scene) return;
				scene = createPortraitReveal(canvas, (value) => {
					ready = value;
				});
				scene.setActive(pinned || hovered);
			} catch {
				// The original portraits remain interactive without WebGL.
				ready = false;
			}
		}
		void setup();
		reducedMotion.addEventListener('change', setup);
		return () => {
			disposed = true;
			reducedMotion.removeEventListener('change', setup);
			scene?.dispose();
			scene = undefined;
		};
	}

	function move(event: PointerEvent) {
		const rect =
			event.currentTarget instanceof HTMLElement
				? event.currentTarget.getBoundingClientRect()
				: null;
		if (rect)
			scene?.move(
				(event.clientX - rect.left) / rect.width,
				(event.clientY - rect.top) / rect.height
			);
	}
	function toggle() {
		pinned = !pinned;
		scene?.setActive(pinned || hovered);
	}
</script>

<button
	type="button"
	class="portrait-reveal"
	class:ready
	class:pinned
	aria-label="Reveal my robotic face"
	aria-pressed={pinned}
	onpointermove={move}
	onpointerenter={(event) => {
		hovered = event.pointerType !== 'touch';
		scene?.setActive(pinned || hovered);
	}}
	onpointerleave={() => {
		hovered = false;
		scene?.setActive(pinned);
	}}
	onclick={toggle}
	onkeydown={(event) => {
		if (event.key === 'Escape') {
			pinned = false;
			hovered = false;
			scene?.setActive(false);
		}
	}}
>
	<img
		src={me}
		alt="Emma with red hair against a blue wall"
		fetchpriority="high"
		width="768"
		height="1024"
	/>
	<img
		class="portrait-reveal__robot"
		src={robot}
		alt=""
		aria-hidden="true"
		width="1024"
		height="1536"
	/>
	<canvas {@attach mountPortrait} aria-hidden="true"></canvas>
	<span class="portrait-reveal__hint">hover or tap to reveal</span>
</button>

<style>
	.portrait-reveal {
		position: relative;
		display: block;
		width: 100%;
		height: 100%;
		min-height: 20rem;
		overflow: hidden;
		padding: 0;
		border: 0;
		background: #5ba4d4;
		cursor: crosshair;
	}
	.portrait-reveal:focus-visible {
		outline: 3px solid #f5d76e;
		outline-offset: -5px;
	}
	.portrait-reveal img,
	canvas {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		object-fit: cover;
		object-position: center 38%;
		image-rendering: auto !important;
		pointer-events: none;
	}
	.portrait-reveal__robot,
	canvas {
		opacity: 0;
	}
	.pinned .portrait-reveal__robot,
	.ready canvas {
		opacity: 1;
	}
	.portrait-reveal__hint {
		position: absolute;
		bottom: 1rem;
		left: 1rem;
		padding: 0.4rem 0.65rem;
		border-radius: 999px;
		background: rgb(0 0 0 / 70%);
		color: #f5d76e;
		font-family: var(--font-sans);
		font-size: 0.7rem;
		pointer-events: none;
	}
	@media (hover: hover) {
		.portrait-reveal:not(.ready):hover .portrait-reveal__robot {
			opacity: 1;
		}
	}
</style>
