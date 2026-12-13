<script lang="ts">
	import LocationCaption from './LocationCaption.svelte';
	import { asset } from '$app/paths';
	import houstonDayPlate from '$lib/images/optimized/houston-day.webp';
	import houstonNightPlate from '$lib/images/optimized/houston-night.webp';
	import { theme } from '$lib/stores';
	import { achievementsStore } from '$lib/stores/achievementsStore.svelte';
	import { visibleFrames } from '../visibleFrames';
	import * as THREE from 'three';
	import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

	interface HoustonBlockProps {
		class?: string;
	}

	let { class: className }: HoustonBlockProps = $props();
	let hasScene = $state(false);
	let countdown = $state<number | null>(null);
	let hasLiftedOff = $state(false);
	let liftoffNoteVisible = $state(false);
	let liftoffNoteX = $state(160);
	let liftoffNoteY = $state(160);
	let isDark = $derived($theme === 'dark');
	let skylineImage = $derived(isDark ? houstonNightPlate : houstonDayPlate);
	let skylineAlt = $derived(isDark ? 'Houston skyline at night' : 'Houston skyline during daytime');
	let canPressRocket = $derived(hasScene && !hasLiftedOff && countdown === null);

	const rocketModel = asset('/simple_rocket.glb');
	const liftoffAchievementId = 'houston-we-have-liftoff';
	let launch: (() => void) | undefined;

	function updateLiftoffNote(event: PointerEvent) {
		if (!canPressRocket) return;

		liftoffNoteX = event.clientX;
		liftoffNoteY = event.clientY;
		liftoffNoteVisible = true;
	}

	function hideLiftoffNote() {
		liftoffNoteVisible = false;
	}

	function startLiftoff() {
		if (!canPressRocket || !launch) return;
		hideLiftoffNote();
		countdown = 5;
		launch();
	}

	function addUnique<T>(items: T[], item: T) {
		if (!items.includes(item)) items.push(item);
	}

	function disposeMaterialTexture(material: THREE.Material, key: keyof THREE.Material) {
		const value = material[key];

		if (value instanceof THREE.Texture) value.dispose();
	}

	function disposeObject(object: THREE.Object3D) {
		const geometries: THREE.BufferGeometry[] = [];
		const materials: THREE.Material[] = [];

		object.traverse((child) => {
			if (!(child instanceof THREE.Mesh)) return;

			addUnique(geometries, child.geometry);
			if (Array.isArray(child.material)) {
				child.material.forEach((material) => addUnique(materials, material));
			} else {
				addUnique(materials, child.material);
			}
		});

		geometries.forEach((geometry) => geometry.dispose());
		materials.forEach((material) => {
			for (const key of Object.keys(material) as (keyof THREE.Material)[]) {
				disposeMaterialTexture(material, key);
			}
			material.dispose();
		});
	}

	function setupRocketStage(canvas: HTMLCanvasElement) {
		let disposed = false;
		let ready = false;
		let elapsed: number | null = null;
		let lastIdleFrame = 0;
		let flightHeight = 0;
		let flightDrift = 0;
		const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
		const scene = new THREE.Scene();
		const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
		camera.position.z = 8;
		let renderer: THREE.WebGLRenderer;
		try {
			renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, canvas });
		} catch {
			return;
		}

		const rocket = new THREE.Group();
		const exhaust = new THREE.Group();
		const key = new THREE.DirectionalLight('#fff1d5', 4.0);
		key.position.set(-3, 4, 5);
		const rim = new THREE.DirectionalLight('#a5ccff', 2);
		rim.position.set(3, 2, -4);
		scene.add(rocket, key, rim, new THREE.HemisphereLight('#fff5ea', '#b4ccff', 3.5));

		const smokeShape = new THREE.IcosahedronGeometry(1, 1);
		const smoke = Array.from({ length: 16 }, () => {
			const puff = new THREE.Mesh(
				smokeShape,
				new THREE.MeshBasicMaterial({
					color: '#fff4df',
					transparent: true,
					depthWrite: false
				})
			);
			puff.visible = false;
			scene.add(puff);
			return puff;
		});

		const tickMs = 760;
		const countdownMs = 5 * tickMs;
		const flightMs = 1850;

		// Preserve the card's projection while expanding the drawing area over the page.
		function openSky() {
			const { left, top, width, height } = canvas.getBoundingClientRect();
			const skyWidth = Math.min(window.innerWidth, width * 2);
			const skyLeft = Math.max(0, Math.min(left, window.innerWidth - skyWidth));
			const skyHeight = Math.max(height, top + height * 1.25);
			const worldHeight =
				2 * camera.position.z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
			flightHeight = (top / height + 1.2) * worldHeight;
			flightDrift = Math.min(
				3.1,
				((window.innerWidth - left - width * 0.75) / height) * worldHeight * 0.75
			);

			if (!canvas.showPopover) return;
			canvas.popover = 'manual';
			canvas.style.left = skyLeft + 'px';
			canvas.style.width = skyWidth + 'px';
			canvas.style.height = skyHeight + 'px';
			canvas.showPopover();
			renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
			renderer.setSize(skyWidth, skyHeight, false);
			camera.setViewOffset(width, height, skyLeft - left, -top, skyWidth, skyHeight);
		}

		function render(time: number, delta: number) {
			if (!ready || hasLiftedOff) return false;
			const still = reducedMotion.matches;
			if (elapsed === null && !still && time - lastIdleFrame < 32) return true;
			lastIdleFrame = time;
			if (elapsed !== null) {
				elapsed += delta;
				const remaining = Math.max(0, Math.ceil((countdownMs - elapsed) / tickMs));
				countdown = remaining;
				if (!still && remaining === 0 && !flightHeight) openSky();
				if (elapsed >= countdownMs + (still ? 600 : flightMs)) {
					renderer.clear();
					if (flightHeight) canvas.hidePopover?.();
					countdown = null;
					hasLiftedOff = true;
					achievementsStore.unlock(liftoffAchievementId, { animateIfPriorUnlocks: true });
					return false;
				}
			}

			const t = still ? 0 : time / 1000;
			const ignition = THREE.MathUtils.smoothstep(elapsed ?? 0, countdownMs - 850, countdownMs);
			const progress = Math.max(0, ((elapsed ?? 0) - countdownMs) / flightMs);
			const lift = progress * progress;
			const shake = still ? 0 : ignition * (1 - progress) * 0.024;
			const baseX = camera.aspect * 1.06;
			rocket.position.set(
				baseX + lift * lift * flightDrift + Math.sin(t * 94) * shake,
				0.12 + Math.sin(t * 1.3) * 0.08 * (1 - ignition) + lift * flightHeight,
				0
			);
			// Rotate around the local long axis so the nose follows the flight path.
			rocket.rotation.set(
				-0.08,
				-0.22 + Math.sin(t * 0.85) * 0.48,
				-0.2 + ignition * 0.18 - Math.atan2(2 * lift * flightDrift, flightHeight),
				'ZXY'
			);
			rocket.visible = !still || countdown !== 0;
			exhaust.scale.y = (0.7 + ignition * 2.6) * (1 + Math.sin(t * 38) * 0.09);

			for (const [i, puff] of smoke.entries()) {
				const age = (progress - i * 0.037) / 0.42;
				puff.visible = !still && age >= 0 && age < 1 && progress > 0;
				if (!puff.visible) continue;
				const launchHeight = (i * 0.037) ** 2;
				puff.position.set(
					baseX + launchHeight ** 2 * flightDrift + Math.cos(i * 2.4) * age * 0.95,
					-1.4 + launchHeight * flightHeight - age * 0.72,
					-0.1
				);
				puff.scale.setScalar(0.11 + age * 0.46);
				puff.material.opacity = (1 - age) * 0.76;
			}

			renderer.render(scene, camera);
			return elapsed !== null || !still;
		}

		const frames = visibleFrames(canvas, render);
		const resizeObserver = new ResizeObserver(() => {
			if (flightHeight) return;
			const { width, height } = canvas.getBoundingClientRect();
			if (!width || !height) return;
			renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
			renderer.setSize(width, height, false);
			camera.aspect = width / height;
			camera.updateProjectionMatrix();
			lastIdleFrame = 0;
			frames.wake();
		});
		resizeObserver.observe(canvas);
		reducedMotion.addEventListener('change', frames.wake);

		new GLTFLoader().load(rocketModel, ({ scene: model }) => {
			if (disposed) {
				disposeObject(model);
				return;
			}
			const flame = model.getObjectByName('flame');
			const nozzle = model.getObjectByName('engine_nozzle');
			if (flame instanceof THREE.Mesh && nozzle) {
				// Stretch the plume from the nozzle, never from the center of the flame.
				exhaust.position.y = new THREE.Box3().setFromObject(nozzle).min.y;
				model.add(exhaust);
				exhaust.attach(flame);
				flame.material = flame.material.clone();
				flame.material.emissive.set('#ff8900');
				flame.material.emissiveIntensity = 1.25;
			}
			model.scale.setScalar(0.9);
			rocket.add(model);
			ready = true;
			hasScene = true;
			frames.wake();
		});

		launch = () => {
			elapsed = 0;
			frames.wake();
		};

		return () => {
			disposed = true;
			launch = undefined;
			frames.dispose();
			reducedMotion.removeEventListener('change', frames.wake);
			resizeObserver.disconnect();
			disposeObject(scene);
			renderer.dispose();
			renderer.forceContextLoss();
		};
	}
</script>

<div class={['houston-block', className]}>
	<img
		src={skylineImage}
		alt={skylineAlt}
		class="houston-block__image"
		loading="lazy"
		decoding="async"
	/>

	{#if !hasLiftedOff}
		<div
			class={['houston-block__stage', hasScene && 'houston-block__stage--ready']}
			aria-hidden="true"
		>
			<canvas {@attach setupRocketStage} class="houston-block__canvas"></canvas>
		</div>

		<button
			type="button"
			class="houston-block__rocket-trigger"
			aria-label="Press rocket for liftoff"
			disabled={!canPressRocket}
			data-testid="houston-liftoff-trigger"
			onclick={startLiftoff}
			onpointerenter={updateLiftoffNote}
			onpointermove={updateLiftoffNote}
			onpointerleave={hideLiftoffNote}
			onfocus={() => (canPressRocket ? (liftoffNoteVisible = true) : undefined)}
			onblur={hideLiftoffNote}
		></button>
	{/if}

	{#if countdown !== null}
		<div
			class="houston-block__countdown"
			data-testid="houston-liftoff-countdown"
			aria-live="polite"
		>
			{#if countdown > 0}
				<span>Mission control</span>
				<strong>{countdown}</strong>
			{:else}
				<strong class="houston-block__go">Liftoff!</strong>
			{/if}
		</div>
	{/if}

	<LocationCaption label="From" city="Houston, TX" />
</div>

<span
	class={[
		'houston-block__liftoff-note',
		liftoffNoteVisible && 'houston-block__liftoff-note--visible'
	]}
	style:--note-x={`${liftoffNoteX}px`}
	style:--note-y={`${liftoffNoteY}px`}
	aria-hidden="true"
	data-testid="houston-liftoff-note"
>
	PRESS FOR LIFTOFF
</span>

<style>
	.houston-block {
		position: relative;
		overflow: hidden;
		border-radius: 1.5rem;
		background: #0b1b2c;
		isolation: isolate;
	}

	.houston-block__image,
	.houston-block__stage {
		position: absolute;
		inset: 0;
	}

	.houston-block__image {
		width: 100%;
		height: 100%;
		object-fit: cover;
		object-position: 44% center;
		filter: saturate(1.05) contrast(1.05);
		opacity: 1;
		transition: opacity 0.6s ease-in-out;
	}

	.houston-block__stage {
		z-index: 10;
		pointer-events: none;
		filter: drop-shadow(0 0.3rem 0.4rem rgb(0 0 0 / 0.16));
	}

	.houston-block__canvas {
		display: block;
		width: 100%;
		height: 100%;
		opacity: 0;
		transition: opacity 420ms ease;
	}

	.houston-block__canvas:popover-open {
		position: fixed;
		inset: 0 auto auto 0;
		z-index: 100;
		pointer-events: none;
		background: transparent;
		border: 0;
		margin: 0;
		padding: 0;
		max-height: none;
		max-width: none;
		filter: drop-shadow(0 0.4rem 0.5rem rgb(0 0 0 / 22%));
	}
	.houston-block__canvas::backdrop {
		pointer-events: none;
	}

	.houston-block__stage--ready .houston-block__canvas {
		opacity: 1;
	}

	.houston-block__rocket-trigger {
		position: absolute;
		z-index: 40;
		top: 9%;
		right: 4%;
		width: 50%;
		height: 78%;
		padding: 0;
		background: transparent;
		border: 0;
		border-radius: 999px;
		cursor: pointer;
		touch-action: manipulation;
	}

	.houston-block__rocket-trigger:disabled {
		cursor: default;
		pointer-events: none;
	}

	.houston-block__rocket-trigger:focus-visible {
		outline: 0.18rem solid color-mix(in srgb, white 86%, var(--transit-yellow-500));
		outline-offset: -0.25rem;
	}

	.houston-block__countdown {
		position: absolute;
		inset: 0 52% 8% 0;
		z-index: 35;
		display: grid;
		place-content: center;
		justify-items: center;
		gap: 0.35rem;
		color: white;
		text-align: center;
		text-shadow:
			0 2px 1px #142949,
			0 0 8px #142949;
		pointer-events: none;
	}

	.houston-block__countdown span {
		font-family: var(--font-sans);
		font-size: clamp(0.52rem, 1.65vw, 0.68rem);
		font-weight: 850;
		letter-spacing: 0.12em;
		text-transform: uppercase;
	}

	.houston-block__countdown strong {
		font-family: var(--font-sans);
		font-size: clamp(3rem, 16vw, 5rem);
		line-height: 0.9;
	}

	.houston-block__countdown .houston-block__go {
		font-size: clamp(1.1rem, 4.5vw, 1.7rem);
	}

	.houston-block__liftoff-note {
		position: fixed;
		z-index: 2147483647;
		top: var(--note-y, 50%);
		left: var(--note-x, 50%);
		padding: 0.45rem 0.68rem;
		color: var(--text-primary);
		font-family: var(--font-sans);
		font-size: 0.72rem;
		font-weight: 850;
		letter-spacing: 0.1em;
		text-transform: uppercase;
		white-space: nowrap;
		background: var(--card-bg);
		border: 1px solid color-mix(in srgb, var(--transit-yellow-500) 58%, var(--border-color));
		border-radius: 999px;
		opacity: 0;
		pointer-events: none;
		transform: translate(0.85rem, 0.85rem) scale(0.96);
		transition:
			opacity 120ms ease,
			transform 120ms ease;
	}

	.houston-block__liftoff-note--visible {
		opacity: 1;
		transform: translate(0.85rem, 0.85rem) scale(1);
	}

	@media (prefers-reduced-motion: reduce) {
		.houston-block__canvas {
			transition: none;
		}
	}
</style>
