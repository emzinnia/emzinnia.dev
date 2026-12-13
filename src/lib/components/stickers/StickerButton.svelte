<script lang="ts">
	import { tick } from 'svelte';
	import { devicePixelRatio } from 'svelte/reactivity/window';
	import {
		stickerBoard,
		PLACED_SIZE,
		ROTATION_STEP,
		STICKER_TOOLS_WIDTH,
		MIN_PLACED_SCALE,
		type StickerDefinition,
		type StickerPlacement
	} from '$lib/stores/stickers.svelte';

	interface Props {
		sticker: StickerDefinition;
		placement?: StickerPlacement;
	}

	let { sticker, placement }: Props = $props();
	let selected = $derived(stickerBoard.selectedId === sticker.id);
	let rotating = $derived(selected && stickerBoard.gesture?.kind === 'rotate');
	let size = $derived((placement?.scale ?? sticker.scale) * PLACED_SIZE);
	let placedImage = $derived(
		sticker.original && size * (devicePixelRatio.current ?? 1) > 512
			? sticker.original
			: sticker.image
	);

	function startPointer(event: PointerEvent, kind: 'move' | 'resize' | 'rotate' = 'move') {
		const handle = event.currentTarget;
		if (
			!(handle instanceof HTMLButtonElement) ||
			!event.isPrimary ||
			event.button !== 0 ||
			stickerBoard.gesture
		)
			return;
		event.preventDefault();
		if (!placement) {
			stickerBoard.startDrag(sticker, event, handle.getBoundingClientRect());
			// The tray button is replaced by a new element in the fixed layer.
			void focusPlaced(event.pointerId);
			return;
		}
		handle.focus({ preventScroll: true });
		handle.setPointerCapture(event.pointerId);
		if (kind === 'move') stickerBoard.startDrag(sticker, event);
		else stickerBoard.startTransform(sticker.id, event, kind);
	}

	async function focusPlaced(pointerId?: number) {
		await tick();
		const surface = document.getElementById('placed-' + sticker.id);
		surface?.focus({ preventScroll: true });
		if (pointerId !== undefined && stickerBoard.gesture?.pointerId === pointerId) {
			surface?.setPointerCapture(pointerId);
		}
	}

	function placeFromKeyboard(event: MouseEvent) {
		if (event.detail !== 0) return;
		stickerBoard.placeFromKeyboard(sticker);
		void focusPlaced();
	}
</script>

{#if placement}
	<div
		class={[
			'sticker-button sticker-button--placed',
			{
				selected,
				available: stickerBoard.selectedId === null,
				dragging: stickerBoard.gesture?.id === sticker.id
			}
		]}
		style:--sticker-rotation={`${placement.rotation}deg`}
		style:--tools-width={`min(${STICKER_TOOLS_WIDTH}px, 100vw - 16px)`}
		style:--sticker-x={`${placement.x}px`}
		style:--tools-center={selected && stickerBoard.zoomAnchor
			? `${stickerBoard.zoomAnchor.x - placement.x}px`
			: '50%'}
		style:width={`${size}px`}
		style:top={`${placement.y}px`}
		style:z-index={placement.zIndex}
		role="group"
		aria-label={`${sticker.label} controls`}
	>
		<button
			id={'placed-' + sticker.id}
			type="button"
			class="sticker-button__surface"
			aria-label={`Move ${sticker.label}`}
			title="Drag to move · Use + and − to resize · Use [ and ] to rotate"
			onpointerdown={(event) => startPointer(event)}
			onfocus={() => stickerBoard.select(sticker.id)}
			onclick={() => stickerBoard.select(sticker.id)}
		>
			<img src={placedImage} alt="" draggable="false" />
		</button>
		<div class="sticker-tools" role="group" aria-label="Edit sticker">
			<button
				type="button"
				class="sticker-tools__move"
				title="Drag to move"
				aria-label={`Drag ${sticker.label}`}
				onpointerdown={(event) => startPointer(event)}
				onfocus={() => stickerBoard.select(sticker.id)}
			>
				<svg viewBox="0 0 24 24" aria-hidden="true"
					><path
						d="M12 2v20M2 12h20M8.5 5.5 12 2l3.5 3.5M8.5 18.5 12 22l3.5-3.5M5.5 8.5 2 12l3.5 3.5M18.5 8.5 22 12l-3.5 3.5"
					/></svg
				>
				Move
			</button>
			<button
				type="button"
				aria-label="Make sticker smaller"
				title="Make smaller"
				disabled={placement.scale <= MIN_PLACED_SCALE}
				onclick={() => stickerBoard.zoom(sticker.id, -1)}
			>
				<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14" /></svg>
			</button>
			<button
				type="button"
				aria-label="Make sticker larger"
				title="Make larger"
				disabled={placement.scale >= stickerBoard.maxScale}
				onclick={() => stickerBoard.zoom(sticker.id, 1)}
			>
				<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M12 5v14" /></svg>
			</button>
			<button
				type="button"
				class="sticker-tools__rotate"
				title="Drag around the sticker to rotate · Tap for 15° · Press 0 to reset"
				aria-label={`Rotate ${sticker.label}, ${placement.rotation}°`}
				aria-keyshortcuts="[ ] 0"
				onpointerdown={(event) => startPointer(event, 'rotate')}
				onfocus={() => stickerBoard.select(sticker.id)}
				onclick={(event) => {
					if (event.detail === 0) stickerBoard.rotate(sticker.id, ROTATION_STEP);
				}}
			>
				<svg viewBox="0 0 24 24" aria-hidden="true"
					><path d="M20 4v6h-6M20 10a8.5 8.5 0 1 0 0 5" /></svg
				>
				{rotating ? `${placement.rotation}°` : 'Rotate'}
			</button>
			<button
				type="button"
				class="sticker-tools__remove"
				aria-label={`Remove ${sticker.label}`}
				title="Remove sticker"
				onclick={() => stickerBoard.remove(sticker.id)}
			>
				<svg viewBox="0 0 24 24" aria-hidden="true"
					><path
						d="M3 6h18M9 6V3h6v3M5 6l1 13a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2l1-13M10 10v7m4-7v7"
					/></svg
				>
			</button>
		</div>
		<button
			type="button"
			class="sticker-resize"
			aria-label={`Resize ${sticker.label}`}
			title="Drag to resize"
			onpointerdown={(event) => startPointer(event, 'resize')}
			onfocus={() => stickerBoard.select(sticker.id)}
			onclick={(event) => {
				if (event.detail === 0) stickerBoard.zoom(sticker.id, 1);
			}}
		>
			<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12V5h7M12 19h7v-7M5 5l14 14" /></svg>
		</button>
	</div>
{:else}
	<button
		type="button"
		class="sticker-button sticker-button--tray"
		style:--sticker-rotation={`${sticker.rotation}deg`}
		style:--sticker-scale={sticker.scale}
		style:top={`${sticker.trayY}%`}
		style:left={`${sticker.trayX}%`}
		style:z-index={sticker.trayZIndex}
		aria-label={`Place ${sticker.label} ${sticker.scale}x`}
		onpointerdown={(event) => startPointer(event)}
		onclick={placeFromKeyboard}
	>
		<img src={sticker.image} alt="" draggable="false" />
	</button>
{/if}

<style>
	.sticker-button {
		display: grid;
		aspect-ratio: 1;
		touch-action: none;
		padding: 0;
	}

	.sticker-button--tray {
		position: absolute;
		width: calc(var(--sticker-size, 4rem) * var(--sticker-scale));
		height: calc(var(--sticker-size, 4rem) * var(--sticker-scale));
		transform: translate(-50%, -50%) rotate(var(--sticker-rotation));
		transition: transform 140ms ease;
	}

	.sticker-button--tray:hover {
		transform: translate(-50%, -50%) rotate(var(--sticker-rotation)) translateY(-0.08rem);
	}

	.sticker-button--placed {
		position: fixed;
		left: var(--sticker-x);
		grid-template: minmax(0, 1fr) / minmax(0, 1fr);
		pointer-events: auto;
	}

	.sticker-button__surface {
		width: 100%;
		height: 100%;
		padding: 0;
		border-radius: 0.75rem;
	}

	.sticker-button img {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: contain;
		filter: drop-shadow(0 0.25rem 0 rgb(17 24 39 / 0.16));
		pointer-events: none;
		user-select: none;
	}

	.sticker-button__surface img {
		transform: rotate(var(--sticker-rotation));
	}

	.sticker-button--tray,
	.sticker-button__surface,
	.sticker-tools .sticker-tools__move {
		cursor: grab;
		touch-action: none;
	}

	.sticker-button--tray:active,
	.dragging .sticker-button__surface,
	.dragging .sticker-tools__move {
		cursor: grabbing;
	}

	.sticker-button--tray:focus-visible,
	.sticker-button button:focus-visible {
		outline: 3px solid #4961ed;
		outline-offset: 2px;
	}

	.sticker-button--placed:is(.selected, .available:hover) .sticker-button__surface {
		box-shadow:
			0 0 0 2px #4961ed,
			0 0 0 3px #fff;
	}

	.sticker-tools,
	.sticker-resize {
		position: absolute;
		visibility: hidden;
		touch-action: none;
	}

	.sticker-button--placed:is(.selected, .available:hover) :is(.sticker-tools, .sticker-resize) {
		visibility: visible;
	}

	.sticker-button svg {
		width: 20px;
		height: 20px;
		stroke: currentColor;
		stroke-width: 2.2;
		stroke-linecap: round;
		stroke-linejoin: round;
		fill: none;
	}

	.sticker-tools {
		display: flex;
		align-items: center;
		width: var(--tools-width);
		bottom: calc(100% + 9px);
		left: clamp(
			calc(8px - var(--sticker-x)),
			calc(var(--tools-center) - var(--tools-width) / 2),
			calc(100vw - 8px - var(--tools-width) - var(--sticker-x))
		);
		border-radius: 24px;
		border: 2px solid #181c35;
		background: #fffdf7;
		color: #181c35;
		box-shadow: 0 3px 0 #181c35;
	}

	.sticker-tools::after {
		content: '';
		position: absolute;
		top: 100%;
		width: 100%;
		height: 12px;
	}

	.sticker-tools button {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 6px;
		width: 44px;
		height: 44px;
		cursor: pointer;
		border-radius: 22px;
		font: 750 0.84rem/1 var(--font-sans);
	}

	.sticker-tools .sticker-tools__move,
	.sticker-tools .sticker-tools__rotate {
		width: 84px;
	}

	.sticker-tools .sticker-tools__rotate:active {
		background: #e3e8ff;
		cursor: grabbing;
	}

	.sticker-tools .sticker-tools__remove {
		color: #b22643;
	}

	.sticker-tools button:hover:not(:disabled) {
		background: #e3e8ff;
	}

	.sticker-tools .sticker-tools__remove:hover {
		background: #ffe0e7;
	}

	.sticker-tools button:disabled {
		opacity: 0.35;
		cursor: default;
	}

	.sticker-resize {
		/* Leave the middle of even a tiny sticker free for dragging. */
		bottom: min(-22px, 50% - 39px);
		right: min(-22px, 50% - 39px);
		border-radius: 50%;
		display: grid;
		place-items: center;
		height: 44px;
		width: 44px;
		cursor: nwse-resize;
	}

	.sticker-resize svg {
		width: 32px;
		height: 32px;
		padding: 5px;
		border: 2px solid white;
		border-radius: 50%;
		background: #344ed2;
		color: white;
		box-shadow: 0 2px 5px #181c3566;
	}

	.sticker-resize:hover svg {
		background: #182eaa;
	}
</style>
