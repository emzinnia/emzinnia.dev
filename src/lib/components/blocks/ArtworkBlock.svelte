<script lang="ts">
	import { tick } from 'svelte';
	import type { Attachment } from 'svelte/attachments';
	import { fade, scale } from 'svelte/transition';

	type Props = {
		alt: string;
		class?: string;
		image: string;
		title: string;
	};

	let { alt, class: className = '', image, title }: Props = $props();
	let closeButton: HTMLButtonElement | undefined;
	let isOpen = $state(false);
	let triggerButton: HTMLButtonElement | undefined;

	const captureTrigger: Attachment<HTMLButtonElement> = (element) => {
		triggerButton = element;

		return () => {
			if (triggerButton === element) {
				triggerButton = undefined;
			}
		};
	};

	const captureCloseButton: Attachment<HTMLButtonElement> = (element) => {
		closeButton = element;

		return () => {
			if (closeButton === element) {
				closeButton = undefined;
			}
		};
	};

	async function openLightroom() {
		isOpen = true;
		await tick();
		closeButton?.focus();
	}

	function closeLightroom() {
		if (!isOpen) return;

		isOpen = false;
		triggerButton?.focus();
	}

	function handleKeydown(event: KeyboardEvent) {
		if (event.key === 'Escape') {
			closeLightroom();
		}
	}
</script>

<svelte:window onkeydown={handleKeydown} />

<button
	{@attach captureTrigger}
	type="button"
	class={['artwork-block', className]}
	aria-label={`Open ${title} artwork`}
	onclick={openLightroom}
>
	<img
		class="artwork-block__image"
		src={image}
		{alt}
		draggable="false"
		loading="lazy"
		decoding="async"
	/>
	<span class="artwork-block__caption">{title}</span>
</button>

{#if isOpen}
	<div class="artwork-lightroom" role="presentation" transition:fade={{ duration: 180 }}>
		<button
			type="button"
			class="artwork-lightroom__backdrop"
			aria-label={`Close ${title} artwork`}
			onclick={closeLightroom}
		></button>

		<div
			class="artwork-lightroom__stage"
			role="dialog"
			aria-modal="true"
			aria-label={title}
			transition:scale={{ duration: 260, start: 0.94 }}
		>
			<button
				{@attach captureCloseButton}
				type="button"
				class="artwork-lightroom__close"
				aria-label="Close"
				onclick={closeLightroom}
			>
				<span aria-hidden="true">X</span>
			</button>

			<img class="artwork-lightroom__image" src={image} {alt} draggable="false" decoding="async" />
			<p class="artwork-lightroom__caption">{title}</p>
		</div>
	</div>
{/if}

<style>
	.artwork-block {
		position: relative;
		display: grid;
		place-items: stretch;
		width: 100%;
		min-height: min(16rem, calc(100vw - 2rem));
		height: 100%;
		overflow: hidden;
		border: 1px solid rgb(15 23 42 / 0.14);
		border-radius: 1.5rem;
		background: #101015;
		box-shadow: 0 1rem 2rem rgb(15 23 42 / 0.14);
		color: inherit;
		cursor: zoom-in;
		isolation: isolate;
		padding: 0;
		text-align: left;
		transition:
			box-shadow 200ms ease,
			filter 200ms ease,
			transform 200ms ease;
	}

	.artwork-block:hover,
	.artwork-block:focus-visible {
		box-shadow: 0 1.35rem 2.5rem rgb(15 23 42 / 0.22);
		filter: saturate(1.08) contrast(1.04);
		transform: translateY(-0.18rem);
	}

	.artwork-block:focus-visible {
		outline: 0.1875rem solid color-mix(in srgb, var(--transit-yellow-500) 80%, white);
		outline-offset: 0.1875rem;
	}

	.artwork-block .artwork-block__image {
		grid-area: 1 / 1;
		width: 100%;
		height: 100%;
		min-height: inherit;
		object-fit: cover;
		image-rendering: auto;
		transform: scale(1);
		user-select: none;
		transition: transform 360ms ease;
	}

	.artwork-block:hover .artwork-block__image,
	.artwork-block:focus-visible .artwork-block__image {
		transform: scale(1.08);
	}

	.artwork-block__caption {
		grid-area: 1 / 1;
		align-self: end;
		margin: 0;
		padding: 2.75rem 0.95rem 0.9rem;
		background: linear-gradient(to top, rgb(0 0 0 / 0.68), transparent);
		color: #fffaf0;
		font-family: var(--font-serif);
		font-size: 1rem;
		font-weight: 600;
		line-height: 1.1;
		text-shadow: 0 1px 0 rgb(0 0 0 / 0.28);
	}

	.artwork-lightroom {
		position: fixed;
		inset: 0;
		z-index: 80;
		display: grid;
		place-items: center;
		padding: clamp(4rem, 8vw, 5.5rem) clamp(1rem, 4vw, 3rem) clamp(1rem, 4vw, 3rem);
	}

	.artwork-lightroom__backdrop {
		position: absolute;
		inset: 0;
		border: 0;
		background:
			radial-gradient(circle at 50% 36%, rgb(255 255 255 / 0.16), transparent 34rem),
			rgb(8 8 11 / 0.86);
		backdrop-filter: blur(1.25rem) saturate(1.35);
		cursor: zoom-out;
	}

	.artwork-lightroom__stage {
		position: relative;
		z-index: 1;
		display: grid;
		grid-template-rows: minmax(0, 1fr) auto;
		width: min(100%, 58rem);
		max-height: min(86vh, 58rem);
		margin: 0;
		overflow: visible;
		border: 0;
		border-radius: 1rem;
		background: rgb(8 8 11 / 0.92);
		box-shadow: 0 2rem 5rem rgb(0 0 0 / 0.42);
	}

	.artwork-lightroom__close {
		position: absolute;
		top: -3rem;
		right: 0;
		z-index: 2;
		display: grid;
		place-items: center;
		width: 2.35rem;
		height: 2.35rem;
		border: 1px solid rgb(255 255 255 / 0.34);
		border-radius: 999rem;
		background: rgb(0 0 0 / 0.62);
		color: #fffaf0;
		font-family: var(--font-sans);
		font-size: 1rem;
		font-weight: 700;
		line-height: 1;
		cursor: pointer;
	}

	.artwork-lightroom__close:hover,
	.artwork-lightroom__close:focus-visible {
		background: rgb(255 250 240 / 0.94);
		color: #08080b;
	}

	.artwork-lightroom__close:focus-visible {
		outline: 0.1875rem solid var(--transit-yellow-500);
		outline-offset: 0.1875rem;
	}

	.artwork-lightroom .artwork-lightroom__image {
		display: block;
		width: 100%;
		height: 100%;
		max-height: calc(86vh - 4.5rem);
		object-fit: contain;
		background:
			linear-gradient(90deg, rgb(255 255 255 / 0.05) 1px, transparent 1px),
			linear-gradient(rgb(255 255 255 / 0.05) 1px, transparent 1px), #101015;
		background-size: 1.25rem 1.25rem;
		border-radius: 1rem 1rem 0 0;
		image-rendering: auto;
	}

	.artwork-lightroom__caption {
		margin: 0;
		padding: 0.85rem 1rem 1rem;
		color: #fffaf0;
		font-family: var(--font-serif);
		font-size: clamp(1.05rem, 2vw, 1.45rem);
		font-weight: 600;
		line-height: 1.1;
		border-radius: 0 0 1rem 1rem;
	}

	@media (min-width: 48rem) {
		.artwork-block {
			min-height: 100%;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.artwork-block,
		.artwork-block__image {
			transition: none;
		}

		.artwork-block:hover,
		.artwork-block:focus-visible,
		.artwork-block:hover .artwork-block__image,
		.artwork-block:focus-visible .artwork-block__image {
			transform: none;
		}
	}
</style>
