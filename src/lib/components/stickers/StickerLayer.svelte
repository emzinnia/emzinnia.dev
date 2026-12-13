<script lang="ts">
	import StickerButton from '$lib/components/stickers/StickerButton.svelte';
	import {
		PLACED_SIZE,
		ROTATION_STEP,
		STICKER_TOOLS_WIDTH,
		stickerBoard
	} from '$lib/stores/stickers.svelte';
	import { onMount } from 'svelte';
	import { innerHeight, innerWidth } from 'svelte/reactivity/window';

	let placedStickers = $derived(stickerBoard.getPlacedStickers());
	let clearRight = $state(0);
	let clearBottom = $state(0);
	let clearHeight = $state(0);
	let clearOffset = $derived.by(() => {
		if (!clearHeight) return 0;
		const margin = clearHeight / 2 + 10;
		const limit = (innerHeight.current ?? 0) - clearBottom - 8;
		// Start at the top of the grid and only move down to avoid editing controls.
		for (let offset = 0; offset <= limit; offset += clearHeight + 12) {
			const y = clearBottom - clearHeight / 2 + offset;
			const blocked = placedStickers.some(({ placement }) => {
				const size = placement.scale * PLACED_SIZE;
				const bottom = placement.y + size;
				const center =
					placement.id === stickerBoard.selectedId && stickerBoard.zoomAnchor
						? stickerBoard.zoomAnchor.x
						: placement.x + size / 2;
				const toolLeft = Math.min(
					center - STICKER_TOOLS_WIDTH / 2,
					(innerWidth.current ?? 0) - STICKER_TOOLS_WIDTH - 8
				);
				const toolbar =
					toolLeft < clearRight && y + margin > placement.y - 57 && y - margin < placement.y;
				const corner = placement.x + size - 22 < clearRight && Math.abs(y - bottom) < margin + 22;
				const small =
					size < 100 && placement.x < clearRight && y + margin > placement.y && y - margin < bottom;
				return toolbar || corner || small;
			});
			if (!blocked) return offset;
		}
		return 0;
	});

	onMount(() => {
		stickerBoard.init();
	});

	function dismissTools(event: PointerEvent) {
		if (
			!(event.target instanceof Element && event.target.closest('.sticker-button, .sticker-clear'))
		) {
			stickerBoard.selectedId = null;
		}
	}

	function handleKeys(event: KeyboardEvent) {
		const id = stickerBoard.selectedId;
		if (!id || event.altKey || event.metaKey || event.ctrlKey) return;
		if (event.key === 'Escape') {
			stickerBoard.endGesture();
			stickerBoard.selectedId = null;
			return;
		}
		if (!(event.target instanceof Element && event.target.closest('.sticker-button--placed')))
			return;
		const step = event.shiftKey ? 24 : 4;
		switch (event.key) {
			case '[':
			case ']':
				stickerBoard.rotate(id, event.key === '[' ? -ROTATION_STEP : ROTATION_STEP);
				break;
			case '0':
				stickerBoard.rotate(id, -(stickerBoard.getPlacement(id)?.rotation ?? 0));
				break;
			case 'ArrowLeft':
				stickerBoard.nudge(id, -step, 0);
				break;
			case 'ArrowRight':
				stickerBoard.nudge(id, step, 0);
				break;
			case 'ArrowUp':
				stickerBoard.nudge(id, 0, -step);
				break;
			case 'ArrowDown':
				stickerBoard.nudge(id, 0, step);
				break;
			case '+':
			case '=':
				stickerBoard.zoom(id, 1);
				break;
			case '-':
				stickerBoard.zoom(id, -1);
				break;
			case 'Backspace':
			case 'Delete':
				stickerBoard.remove(id);
				break;
			default:
				return;
		}
		event.preventDefault();
	}
</script>

<svelte:window
	onpointerdown={dismissTools}
	onpointermove={(event) => stickerBoard.movePointer(event)}
	onpointerup={(event) => stickerBoard.endGesture(event)}
	onpointercancel={(event) => stickerBoard.endGesture(event)}
	onblur={() => stickerBoard.endGesture()}
	onresize={() => stickerBoard.fitViewport()}
	onkeydown={handleKeys}
/>

<div class="sticker-layer" role="group" aria-label="Placed stickers">
	{#each placedStickers as { sticker, placement } (sticker.id)}
		<StickerButton {sticker} {placement} />
	{/each}
</div>

{#if placedStickers.length > 0}
	<div
		class="sticker-clear"
		bind:clientWidth={clearRight}
		bind:clientHeight={clearBottom}
		style:top={`${clearOffset}px`}
	>
		<button
			type="button"
			class="sticker-layer__remove"
			bind:offsetHeight={clearHeight}
			aria-label="Clear stickers"
			title="Return all stickers to the tray"
			onclick={() => stickerBoard.clearPlacedStickers()}
		>
			<svg
				width="20"
				height="20"
				viewBox="0 0 24 24"
				fill="none"
				stroke="currentColor"
				stroke-width="2"
				stroke-linecap="round"
				stroke-linejoin="round"
				aria-hidden="true"
			>
				<path d="M3 6h18M9 6V3h6v3M5 6l1 13a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2l1-13M10 10v7m4-7v7" />
			</svg>
			<span>Clear <span class="sticker-clear__noun">stickers</span></span>
		</button>
	</div>
{/if}

<style>
	.sticker-layer {
		position: fixed;
		inset: 0;
		z-index: 60;
		pointer-events: none;
	}

	.sticker-clear {
		position: fixed;
		display: flex;
		justify-content: flex-end;
		pointer-events: none;
		z-index: 61;
		left: 0;
		right: calc((100% + var(--site-width)) / 2 + 0.875rem);
		padding-top: calc(var(--site-header-height, 4rem) + var(--site-gap));
	}

	.sticker-layer__remove {
		display: flex;
		pointer-events: auto;
		align-items: center;
		justify-content: center;
		gap: 0.5rem;
		padding: 0.75rem 0.9rem;
		min-height: 2.75rem;
		border: 2px solid #181c35;
		border-radius: 2rem;
		background: #ffb9ce;
		color: #181c35;
		cursor: pointer;
		font: 750 0.875rem/1.2 var(--font-sans);
		letter-spacing: -0.02em;
		box-shadow: 0 3px 0 #181c35;
		white-space: nowrap;
	}

	.sticker-layer__remove:hover {
		background: #ffd6e2;
	}

	.sticker-layer__remove:focus-visible {
		outline: 3px solid var(--link-color);
		outline-offset: 4px;
	}

	@media (max-width: 89.5rem) {
		.sticker-layer__remove {
			flex-direction: column;
			gap: 0.25rem;
			padding: 0.6rem 0.7rem;
			font-size: 0.8rem;
			border-radius: 1rem;
		}
		.sticker-clear__noun {
			display: block;
		}
	}

	@media (max-width: 79.5rem) {
		.sticker-clear {
			right: auto;
		}
		.sticker-layer__remove {
			border-left: none;
			border-radius: 0 1rem 1rem 0;
			padding-inline: max(0.45rem, env(safe-area-inset-left)) 0.55rem;
			font-size: 0.75rem;
		}
	}

	@media (prefers-reduced-motion: no-preference) {
		.sticker-layer__remove {
			animation: show-clear 250ms cubic-bezier(0.2, 1.5, 0.45, 1);
		}

		@keyframes show-clear {
			from {
				opacity: 0;
				transform: translateX(-1rem) scale(0.9);
			}
		}
	}
</style>
