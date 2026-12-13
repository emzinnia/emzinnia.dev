<script lang="ts">
	import StickerButton from '$lib/components/stickers/StickerButton.svelte';
	import { stickerBoard } from '$lib/stores/stickers.svelte';
	import { onMount } from 'svelte';

	interface Props {
		class?: string;
	}

	let { class: className = '' }: Props = $props();
	let trayStickers = $derived(stickerBoard.getTrayStickers());

	onMount(() => {
		stickerBoard.init();
	});
</script>

<div class={['sticker-block', className]}>
	<h2>Drag a sticker</h2>
	<div class="sticker-block__tray" role="group" aria-label="Sticker tray">
		{#each trayStickers as sticker (sticker.id)}
			<StickerButton {sticker} />
		{/each}
	</div>
</div>

<style>
	.sticker-block {
		container-type: inline-size;
		display: grid;
		grid-template-rows: auto 1fr;
		min-height: 0;
		min-width: 0;
		overflow: hidden;
		border: 1px solid rgb(17 24 39 / 0.14);
		border-radius: 1.5rem;
		background: #ffb9ce;
		padding: 1.25rem;
		color: #172033;
	}

	h2 {
		font-size: 1.35rem;
		letter-spacing: -0.04em;
		line-height: 1.2;
	}

	.sticker-block__tray {
		position: relative;
		margin: 1rem 0.25rem 0.5rem;
	}

	.sticker-block__tray :global(.sticker-button) {
		--sticker-size: clamp(2.8rem, 18cqw, 3.7rem);
	}
</style>
