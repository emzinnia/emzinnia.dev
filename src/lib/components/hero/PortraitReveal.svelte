<script lang="ts">
	import me from '$lib/images/optimized/me.webp';
	import meAvif from '$lib/images/optimized/me.avif';
	import robot from '$lib/images/optimized/me-robot.webp';
	import type { createPortraitReveal } from './portraitReveal';

	let requested = $state(false);
	let ready = $state(false);
	let pinned = $state(false);
	let hovered = false;
	let fallback = $state(false);
	let pendingMove: [number, number] | undefined;
	let pendingRipple: [number, number] | undefined;
	let scene: ReturnType<typeof createPortraitReveal> | undefined;

	function mountPortrait(canvas: HTMLCanvasElement) {
		const portraitImage =
			canvas.parentElement?.querySelector<HTMLImageElement>('.portrait-reveal__photo');
		const robotImage =
			canvas.parentElement?.querySelector<HTMLImageElement>('.portrait-reveal__robot');
		if (!portraitImage || !robotImage) return;
		let disposed = false;
		const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
		const setup = async () => {
			scene?.dispose();
			scene = undefined;
			ready = false;
			fallback = reducedMotion.matches;
			if (reducedMotion.matches) {
				pendingRipple = undefined;
				return;
			}
			try {
				const [{ createPortraitReveal }] = await Promise.all([
					import('./portraitReveal'),
					portraitImage.decode(),
					robotImage.decode()
				]);
				if (disposed || reducedMotion.matches || scene) return;
				scene = createPortraitReveal(canvas, portraitImage, robotImage, (value) => {
					ready = value;
					fallback = !value;
					if (value && pendingRipple) {
						scene?.ripple(...pendingRipple);
						pendingRipple = undefined;
					}
				});
				syncActive();
				if (pendingMove) {
					scene.move(...pendingMove);
					pendingMove = undefined;
				}
			} catch {
				// The original portraits remain interactive without WebGL.
				fallback = true;
				ready = false;
			}
		};
		void setup();
		reducedMotion.addEventListener('change', setup);
		return () => {
			disposed = true;
			reducedMotion.removeEventListener('change', setup);
			scene?.dispose();
			scene = undefined;
		};
	}

	function syncActive() {
		if (!pinned && !hovered) pendingMove = undefined;
		scene?.setActive(pinned || hovered);
	}

	function move(event: PointerEvent) {
		if (fallback || (!pinned && !hovered) || !(event.currentTarget instanceof HTMLElement)) return;
		const rect = event.currentTarget.getBoundingClientRect();
		const x = (event.clientX - rect.left) / rect.width;
		const y = (event.clientY - rect.top) / rect.height;
		// The first hover can finish before the dynamic import and image decodes.
		if (scene) scene.move(x, y);
		else pendingMove = [x, y];
	}

	function toggle(event: MouseEvent) {
		requested = true;
		const element = event.currentTarget;
		if (element instanceof HTMLElement) {
			const rect = element.getBoundingClientRect();
			// Keyboard activation sends a click without pointer coordinates.
			const x = event.detail === 0 ? 0.5 : (event.clientX - rect.left) / rect.width;
			const y = event.detail === 0 ? 0.5 : (event.clientY - rect.top) / rect.height;
			if (ready) scene?.ripple(x, y);
			else if (!fallback) pendingRipple = [x, y];
		}
		pinned = !pinned;
		syncActive();
	}
</script>

<button
	type="button"
	class={['portrait-reveal', { ready, pinned, fallback }]}
	aria-label="Reveal my robotic face"
	aria-pressed={pinned}
	onfocus={() => (requested = true)}
	onpointermove={move}
	onpointerenter={(event) => {
		hovered = event.pointerType !== 'touch';
		if (hovered) {
			requested = true;
			move(event);
		}
		syncActive();
	}}
	onpointerleave={() => {
		hovered = false;
		syncActive();
	}}
	onclick={toggle}
	onkeydown={(event) => {
		if (event.key === 'Escape') {
			pinned = false;
			hovered = false;
			syncActive();
		}
	}}
>
	<picture>
		<source srcset={meAvif} type="image/avif" />
		<img
			class="portrait-reveal__photo"
			src={me}
			alt="Emma with red hair against a blue wall"
			fetchpriority="high"
			width="768"
			height="1024"
		/>
	</picture>
	{#if requested}
		<img
			class="portrait-reveal__robot"
			src={robot}
			alt=""
			aria-hidden="true"
			width="1024"
			height="1536"
		/>
		<canvas {@attach mountPortrait} aria-hidden="true"></canvas>
	{/if}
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
	.fallback.pinned .portrait-reveal__robot,
	.ready canvas {
		opacity: 1;
	}
	@media (hover: hover) {
		.portrait-reveal.fallback:hover .portrait-reveal__robot {
			opacity: 1;
		}
	}
</style>
