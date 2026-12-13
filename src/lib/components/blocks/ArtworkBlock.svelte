<script lang="ts">
	type Props = {
		alt: string;
		class?: string;
		image: string;
		previewSrcset?: string;
		title: string;
	};

	let { alt, class: className = '', image, previewSrcset, title }: Props = $props();

	let viewer: HTMLDialogElement;
	let thumbnail: HTMLImageElement;
	let preview = $state<{ src: string; ratio: number }>();

	function openViewer() {
		// Keep the artwork in place as the full-size image replaces the cached preview.
		preview = {
			src: thumbnail.currentSrc,
			ratio: thumbnail.naturalWidth / thumbnail.naturalHeight || 1
		};
		viewer.showModal();
	}

	function clearPreview() {
		// A queued close event can arrive after a quick reopen.
		if (!viewer.open) preview = undefined;
	}
</script>

<button
	type="button"
	class={['artwork-block', className]}
	aria-label={`Open ${title} artwork`}
	aria-haspopup="dialog"
	onclick={openViewer}
>
	<picture>
		{#if previewSrcset}
			<source
				type="image/avif"
				srcset={previewSrcset}
				sizes="auto, (min-width: 62rem) 16.1rem, 48vw"
				media="(max-resolution: 2dppx)"
			/>
		{/if}
		<img
			{@attach (element) => {
				thumbnail = element;
			}}
			class="artwork-block__image"
			src={image}
			{alt}
			draggable="false"
			loading="lazy"
			decoding="async"
		/>
	</picture>
	<span class="artwork-block__caption">{title}</span>
</button>

<dialog
	{@attach (element) => {
		viewer = element;
	}}
	class="artwork-lightroom"
	aria-label={title}
	onclose={clearPreview}
>
	<form method="dialog">
		<button type="submit" class="artwork-lightroom__close" aria-label="Close" title="Close">
			<svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
				<path
					d="M5 5L19 19M19 5L5 19"
					stroke="currentColor"
					stroke-width="1.75"
					stroke-linecap="round"
				/>
			</svg>
		</button>
		<button
			type="submit"
			class="artwork-lightroom__backdrop"
			aria-label={`Close ${title} artwork`}
			tabindex="-1"
		></button>
	</form>

	{#if preview}
		<figure style:--ratio={preview.ratio}>
			<img
				src={image}
				{alt}
				draggable="false"
				decoding="async"
				style:background-image={preview.src ? `url("${preview.src}")` : undefined}
				onload={() => {
					if (preview) preview.src = '';
				}}
			/>
			<figcaption>{title}</figcaption>
		</figure>
	{/if}
</dialog>

<style>
	.artwork-block {
		position: relative;
		display: grid;
		place-items: stretch;
		width: 100%;
		min-height: 0;
		height: 100%;
		overflow: hidden;
		border: 1px solid rgb(15 23 42 / 0.14);
		border-radius: 1.5rem;
		background: #101015;
		color: inherit;
		cursor: zoom-in;
		isolation: isolate;
		padding: 0;
		text-align: left;
		transition:
			filter 200ms ease,
			transform 200ms ease;
	}

	.artwork-block:hover,
	.artwork-block:focus-visible {
		filter: saturate(1.08) contrast(1.04);
		transform: translateY(-0.18rem);
	}

	.artwork-block:focus-visible {
		outline: 0.1875rem solid color-mix(in srgb, var(--transit-yellow-500) 80%, white);
		outline-offset: 0.1875rem;
	}

	.artwork-block > picture,
	.artwork-block__caption {
		grid-area: 1 / 1;
	}

	.artwork-block .artwork-block__image {
		position: absolute;
		inset: 0;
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
		position: relative;
		align-self: end;
		margin: 0;
		padding: 3rem clamp(0.85rem, 3.5vw, 1.25rem) clamp(1rem, 4vw, 1.25rem);
		background: linear-gradient(to top, rgb(0 0 0 / 0.68), transparent);
		color: #fffaf0;
		font-family: var(--font-serif);
		font-size: clamp(0.95rem, 4.2vw, 1.38rem);
		letter-spacing: -0.04em;
		line-height: 1.1;
		text-shadow: 0 1px 0 rgb(0 0 0 / 0.28);
	}

	:global(html):has(.artwork-lightroom[open]) {
		overflow: hidden;
	}

	.artwork-lightroom {
		--edge: clamp(0.75rem, 2.5vmin, 1.5rem);
		--top: calc(env(safe-area-inset-top) + 2.75rem + var(--edge));
		--bottom: calc(env(safe-area-inset-bottom) + var(--edge));
		position: fixed;
		inset: 0;
		width: 100%;
		height: 100dvh;
		max-width: none;
		max-height: none;
		margin: 0;
		border: 0;
		padding: var(--top) var(--edge) var(--bottom);
		background: transparent;
		color: #faf7f1;
	}

	.artwork-lightroom[open] {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		place-items: center;
	}

	.artwork-lightroom::backdrop {
		background: #101014;
	}

	.artwork-lightroom form {
		position: absolute;
		inset: 0;
	}

	.artwork-lightroom__close {
		position: absolute;
		z-index: 1;
		top: calc(env(safe-area-inset-top) + var(--edge) / 2);
		right: calc(env(safe-area-inset-right) + var(--edge) / 2);
		display: grid;
		place-items: center;
		width: 2.75rem;
		height: 2.75rem;
		color: #cfccd0;
		cursor: pointer;
	}

	.artwork-lightroom__close:hover,
	.artwork-lightroom__close:focus-visible {
		color: white;
	}

	.artwork-lightroom__close:focus-visible {
		outline: 2px solid currentColor;
		border-radius: 50%;
	}

	.artwork-lightroom__backdrop {
		position: absolute;
		inset: 0;
		cursor: zoom-out;
	}

	.artwork-lightroom figure {
		position: relative;
		width: calc((100dvh - var(--top) - var(--bottom) - 2.5rem) * var(--ratio));
		max-width: 100%;
		margin: 0;
	}

	.artwork-lightroom img {
		display: block;
		width: 100%;
		aspect-ratio: auto var(--ratio);
		background: center / contain no-repeat;
		border-radius: 0.375rem;
		image-rendering: auto;
	}

	.artwork-lightroom figcaption {
		margin-top: 1rem;
		color: #dedbe0;
		font: 400 clamp(0.9rem, 1.5vw, 1.05rem)/1.4 var(--font-serif);
		letter-spacing: -0.02em;
		text-align: center;
	}

	@media (prefers-reduced-motion: no-preference) {
		.artwork-lightroom[open],
		.artwork-lightroom[open]::backdrop {
			animation: reveal-artwork 180ms ease-out;
		}
	}

	@keyframes reveal-artwork {
		from {
			opacity: 0;
		}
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
