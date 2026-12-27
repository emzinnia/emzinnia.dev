<script lang="ts">
	import { onDestroy } from 'svelte';
	import { prefersReducedMotion } from 'svelte/motion';
	import { achievementsStore } from '$lib/stores/achievementsStore.svelte';

	type DrawingTool = 'pencil' | 'eraser';

	type Point = {
		x: number;
		y: number;
	};

	type Props = {
		class?: string;
	};

	const colors = [
		{ name: 'black', value: '#000000' },
		{ name: 'silver', value: '#c0c0c0' },
		{ name: 'gray', value: '#808080' },
		{ name: 'white', value: '#ffffff' },
		{ name: 'maroon', value: '#800000' },
		{ name: 'red', value: '#ff0000' },
		{ name: 'purple', value: '#800080' },
		{ name: 'fuchsia', value: '#ff00ff' },
		{ name: 'green', value: '#008000' },
		{ name: 'lime', value: '#00ff00' },
		{ name: 'olive', value: '#808000' },
		{ name: 'yellow', value: '#ffff00' },
		{ name: 'navy', value: '#000080' },
		{ name: 'blue', value: '#0000ff' },
		{ name: 'teal', value: '#008080' },
		{ name: 'aqua', value: '#00ffff' }
	];

	let { class: className = '' }: Props = $props();
	let selectedColor = $state(colors[0].value);
	let selectedTool = $state<DrawingTool>('pencil');
	let hasDrawing = $state(false);
	let isPeeling = $state(false);
	let context: CanvasRenderingContext2D | null = null;
	let peelTimer: ReturnType<typeof setTimeout> | undefined;
	let stroke: { pointerId: number; last: Point } | undefined;

	function finishClear() {
		isPeeling = false;
		hasDrawing = false;
		if (!context) return;

		context.save();
		context.resetTransform();
		context.clearRect(0, 0, context.canvas.width, context.canvas.height);
		context.restore();
	}

	function clearPage() {
		achievementsStore.unlock('doodle-artist');
		isPeeling = true;
		peelTimer = setTimeout(finishClear, prefersReducedMotion.current ? 120 : 920);
	}

	onDestroy(() => clearTimeout(peelTimer));

	function setupDrawingPad(canvas: HTMLCanvasElement) {
		context = canvas.getContext('2d');

		// Resizing a canvas erases it and resets its context, so carry the drawing over.
		function resize() {
			const { width, height } = canvas.getBoundingClientRect();
			if (!context || !width || !height) return;

			const pixelRatio = Math.min(window.devicePixelRatio, 3);
			const nextWidth = Math.round(width * pixelRatio);
			const nextHeight = Math.round(height * pixelRatio);
			if (nextWidth === canvas.width && nextHeight === canvas.height) return;

			const previous = document.createElement('canvas');
			previous.width = canvas.width;
			previous.height = canvas.height;
			previous.getContext('2d')?.drawImage(canvas, 0, 0);

			canvas.width = nextWidth;
			canvas.height = nextHeight;
			context.scale(pixelRatio, pixelRatio);
			context.lineCap = 'round';
			context.drawImage(previous, 0, 0, width, height);
		}

		const resizeObserver = new ResizeObserver(resize);
		resizeObserver.observe(canvas);
		resize();
		return () => resizeObserver.disconnect();
	}

	function getCanvasPoint(event: PointerEvent & { currentTarget: HTMLCanvasElement }): Point {
		const { left, top } = event.currentTarget.getBoundingClientRect();
		return { x: event.clientX - left, y: event.clientY - top };
	}

	// Without a starting point, leave a single dot.
	function draw(to: Point, from?: Point) {
		if (!context) return;

		hasDrawing = true;
		const erasing = selectedTool === 'eraser';
		context.globalCompositeOperation = erasing ? 'destination-out' : 'source-over';
		context.lineWidth = erasing ? 18 : 4;
		context.strokeStyle = context.fillStyle = selectedColor;
		context.beginPath();
		if (from) {
			context.moveTo(from.x, from.y);
			context.lineTo(to.x, to.y);
			context.stroke();
		} else {
			context.arc(to.x, to.y, context.lineWidth / 2, 0, Math.PI * 2);
			context.fill();
		}
	}

	function startStroke(event: PointerEvent & { currentTarget: HTMLCanvasElement }) {
		event.preventDefault();
		event.currentTarget.setPointerCapture(event.pointerId);
		stroke = { pointerId: event.pointerId, last: getCanvasPoint(event) };
		draw(stroke.last);
	}

	function continueStroke(event: PointerEvent & { currentTarget: HTMLCanvasElement }) {
		if (stroke?.pointerId !== event.pointerId) return;

		const point = getCanvasPoint(event);
		draw(point, stroke.last);
		stroke.last = point;
	}

	// The browser releases capture on both pointerup and pointercancel.
	function finishStroke(event: PointerEvent) {
		if (stroke?.pointerId === event.pointerId) stroke = undefined;
	}
</script>

<div class={['doodle-block', className]}>
	<div class="doodle-block__header">
		<h2>Doodle pad</h2>
		{#if hasDrawing}
			<button type="button" class="doodle-block__clear" disabled={isPeeling} onclick={clearPage}>
				Clear
			</button>
		{/if}

		<div class="doodle-block__tools" role="group" aria-label="Drawing tools">
			<button
				type="button"
				class={['doodle-block__tool', selectedTool === 'pencil' && 'doodle-block__tool--selected']}
				style:--pencil-color={selectedColor}
				aria-pressed={selectedTool === 'pencil'}
				aria-label="Use pencil tool"
				onclick={() => (selectedTool = 'pencil')}
			>
				<svg
					class="doodle-block__tool-icon doodle-block__pencil-icon"
					viewBox="0 0 24 24"
					aria-hidden="true"
					focusable="false"
				>
					<path
						class="doodle-block__pencil-stroke"
						d="M4 20l4.7-1.1L19.8 7.8a2 2 0 0 0 0-2.8l-.8-.8a2 2 0 0 0-2.8 0L5.1 15.3 4 20z"
					/>
					<path class="doodle-block__pencil-stroke" d="M14.8 5.6l3.6 3.6M5.1 15.3l3.6 3.6" />
				</svg>
			</button>
			<button
				type="button"
				class={['doodle-block__tool', selectedTool === 'eraser' && 'doodle-block__tool--selected']}
				aria-pressed={selectedTool === 'eraser'}
				aria-label="Use eraser tool"
				onclick={() => (selectedTool = 'eraser')}
			>
				<svg
					class="doodle-block__tool-icon"
					viewBox="0 0 24 24"
					aria-hidden="true"
					focusable="false"
				>
					<path
						d="M4.7 14.3 12 7a2.2 2.2 0 0 1 3.1 0L20 11.9a2.2 2.2 0 0 1 0 3.1l-4.7 4.7H8.6l-3.9-3.9a1.1 1.1 0 0 1 0-1.5z"
						fill="none"
						stroke="currentColor"
						stroke-linecap="round"
						stroke-linejoin="round"
						stroke-width="2"
					/>
					<path
						d="M9.4 9.6 16.4 16.6M8.6 19.7H20"
						fill="none"
						stroke="currentColor"
						stroke-linecap="round"
						stroke-linejoin="round"
						stroke-width="2"
					/>
				</svg>
			</button>
		</div>
	</div>

	<div class={['doodle-block__paper', isPeeling && 'doodle-block__paper--peeling']}>
		<canvas
			{@attach setupDrawingPad}
			class="doodle-block__canvas"
			aria-label="Drawing canvas"
			onpointerdown={startStroke}
			onpointermove={continueStroke}
			onlostpointercapture={finishStroke}
		>
			Drawing canvas
		</canvas>
	</div>

	<div class="doodle-block__palette" role="group" aria-label="Drawing colors">
		{#each colors as color (color.name)}
			<button
				type="button"
				class="doodle-block__swatch"
				style:--swatch-color={color.value}
				aria-label={`Select ${color.name}`}
				aria-pressed={selectedColor === color.value}
				title={color.name}
				onclick={() => {
					selectedColor = color.value;
					selectedTool = 'pencil';
				}}
			>
				<span class="doodle-block__swatch-label">{color.name}</span>
			</button>
		{/each}
	</div>
</div>

<style>
	.doodle-block {
		display: grid;
		grid-template-rows: auto minmax(0, 1fr) auto;
		gap: 0.8rem;
		min-height: 0;
		min-width: 0;
		overflow: hidden;
		border: 1px solid rgb(15 23 42 / 0.12);
		border-radius: 1.5rem;
		background: #b9ceff;
		color: #172033;
		padding: 0.9rem;
	}

	.doodle-block__header {
		display: flex;
		gap: 0.45rem;
		align-items: center;
		justify-content: flex-start;
	}

	.doodle-block__header h2 {
		font: 400 clamp(1.05rem, 4vw, 1.35rem)/1.2 var(--font-serif);
		letter-spacing: -0.04em;
	}

	.doodle-block__tools {
		display: flex;
		flex-wrap: wrap;
		gap: 0.35rem;
		justify-content: flex-end;
		margin-left: auto;
	}

	.doodle-block__clear {
		border: 1px solid rgb(23 32 51 / 0.18);
		border-radius: 999px;
		background: rgb(255 255 255 / 0.9);
		color: #172033;
		cursor: pointer;
		font: inherit;
		font-family: var(--font-sans);
		font-size: 0.78rem;
		font-weight: 800;
		letter-spacing: 0.02em;
		padding: 0.45rem 0.55rem;
	}

	.doodle-block__clear:disabled {
		cursor: wait;
		opacity: 0.62;
	}

	.doodle-block__tool,
	.doodle-block__swatch {
		border: 1px solid rgb(15 23 42 / 0.14);
		background: rgb(255 255 255 / 0.86);
		color: inherit;
		cursor: pointer;
		font: inherit;
	}

	.doodle-block__tool {
		display: inline-grid;
		place-items: center;
		width: 2.15rem;
		height: 2.15rem;
		border-radius: 999px;
		padding: 0;
		font-size: 0.78rem;
		font-weight: 800;
		letter-spacing: 0.02em;
	}

	.doodle-block__tool-icon {
		width: 1.15rem;
		height: 1.15rem;
	}

	.doodle-block__pencil-icon {
		color: var(--pencil-color, #000000);
	}

	.doodle-block__pencil-stroke {
		fill: none;
		stroke: currentColor;
		stroke-linecap: round;
		stroke-linejoin: round;
		stroke-width: 2.25;
	}

	.doodle-block__tool--selected {
		border-color: #172033;
		background: white;
		color: #172033;
		box-shadow: inset 0 0 0 1px #172033;
	}

	.doodle-block__paper {
		position: relative;
		min-height: 12rem;
		overflow: hidden;
		transform-origin: 92% 8%;
		border: 1px solid rgb(15 23 42 / 0.14);
		border-radius: 1.05rem;
		background:
			linear-gradient(rgb(35 59 132 / 0.09) 1px, transparent 1px),
			linear-gradient(90deg, rgb(35 59 132 / 0.09) 1px, transparent 1px), #ffffff;
		background-size: 1.25rem 1.25rem;
	}

	.doodle-block__paper::after {
		content: '';
		position: absolute;
		inset: -8% -18% -8% auto;
		width: 38%;
		border-radius: 55% 0 0 55%;
		background:
			linear-gradient(
				90deg,
				rgb(255 255 255 / 0),
				rgb(255 255 255 / 0.9) 42%,
				rgb(207 216 228 / 0.82)
			),
			linear-gradient(
				180deg,
				rgb(255 255 255 / 0.75),
				rgb(143 155 177 / 0.24) 56%,
				rgb(15 23 42 / 0.18)
			);
		box-shadow:
			-1.4rem 0 2.2rem rgb(15 23 42 / 0.16),
			inset 0.55rem 0 0.8rem rgb(255 255 255 / 0.75),
			inset -0.4rem 0 0.7rem rgb(15 23 42 / 0.12);
		opacity: 0;
		pointer-events: none;
		transform: translateX(58%) rotateY(-20deg) skewY(-4deg);
		transform-origin: right center;
	}

	.doodle-block__paper--peeling {
		pointer-events: none;
		animation: doodle-paper-peel 900ms cubic-bezier(0.18, 0.72, 0.18, 1) forwards;
		will-change: transform, opacity, filter;
	}

	.doodle-block__paper--peeling::after {
		animation: doodle-paper-curl 900ms cubic-bezier(0.18, 0.72, 0.18, 1) forwards;
		will-change: transform, opacity, filter;
	}

	.doodle-block__canvas {
		position: absolute;
		inset: 0;
		display: block;
		width: 100%;
		height: 100%;
		touch-action: none;
		cursor: crosshair;
	}

	.doodle-block__palette {
		display: grid;
		grid-template-columns: repeat(8, minmax(0, 1fr));
		gap: 0.35rem;
	}

	.doodle-block__swatch {
		position: relative;
		height: clamp(1.7rem, 7vw, 2.25rem);
		cursor: pointer;
		border: 1px solid rgb(15 23 42 / 0.22);
		border-radius: 0.45rem;
		background: var(--swatch-color);
		box-shadow: none;
	}

	.doodle-block__swatch[aria-pressed='true'] {
		outline: 2px solid #172033;
		outline-offset: 1px;
	}

	.doodle-block__swatch-label {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip: rect(0 0 0 0);
		white-space: nowrap;
		clip-path: inset(50%);
	}

	@keyframes doodle-paper-peel {
		0% {
			opacity: 1;
			filter: drop-shadow(0 0 0 rgb(15 23 42 / 0));
			transform: translate3d(0, 0, 0) rotate(0deg) scale(1);
		}

		32% {
			opacity: 1;
			filter: drop-shadow(-0.8rem 0.9rem 1.2rem rgb(15 23 42 / 0.12));
			transform: perspective(50rem) translate3d(0.45rem, -0.35rem, 0) rotateX(3deg) rotateY(-9deg)
				rotateZ(1deg) scale(0.995);
		}

		68% {
			opacity: 0.9;
			filter: drop-shadow(-1.2rem 1.4rem 1.7rem rgb(15 23 42 / 0.16));
			transform: perspective(50rem) translate3d(42%, -10%, 0) rotateX(4deg) rotateY(-18deg)
				rotateZ(5deg) scale(0.96);
		}

		100% {
			opacity: 0;
			filter: drop-shadow(-1rem 1.2rem 1.5rem rgb(15 23 42 / 0.08));
			transform: perspective(50rem) translate3d(115%, -22%, 0) rotateX(5deg) rotateY(-24deg)
				rotateZ(9deg) scale(0.92);
		}
	}

	@keyframes doodle-paper-curl {
		0% {
			opacity: 0;
			filter: blur(0);
			transform: translateX(58%) rotateY(-20deg) skewY(-4deg);
		}

		20% {
			opacity: 0.95;
			filter: blur(0);
			transform: translateX(24%) rotateY(-36deg) skewY(-6deg);
		}

		64% {
			opacity: 0.9;
			filter: blur(0.01rem);
			transform: translateX(-10%) rotateY(-48deg) skewY(-8deg) scaleX(1.16);
		}

		100% {
			opacity: 0;
			filter: blur(0.03rem);
			transform: translateX(-22%) rotateY(-56deg) skewY(-10deg) scaleX(1.24);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.doodle-block__paper--peeling {
			animation: doodle-paper-fade 120ms ease-out forwards;
		}

		.doodle-block__paper--peeling::after {
			animation: none;
		}
	}

	@keyframes doodle-paper-fade {
		to {
			opacity: 0;
		}
	}

	@media (min-width: 48rem) {
		.doodle-block {
			height: 100%;
			min-height: 100%;
		}

		.doodle-block__paper {
			min-height: 0;
		}
	}
</style>
