<script lang="ts">
	import { onMount } from 'svelte';
	import { resolve } from '$app/paths';
	import { publicUrl, rssPath, type Article } from '$lib/articles';

	let { article }: { article: Article } = $props();
	const url = $derived(publicUrl(article.path));
	const params = $derived(new URLSearchParams({ text: article.title, url }).toString());
	let feedback = $state<'loading' | 'idle' | 'copied' | 'manual'>('loading');
	let reset: ReturnType<typeof setTimeout>;

	onMount(() => {
		feedback = 'idle';
		return () => clearTimeout(reset);
	});

	async function copyLink() {
		clearTimeout(reset);
		try {
			await navigator.clipboard.writeText(url);
			feedback = 'copied';
			reset = setTimeout(() => (feedback = 'idle'), 2500);
		} catch {
			feedback = 'manual';
		}
	}
</script>

<footer>
	<div class="actions" role="group" aria-label="Article sharing">
		<a
			class="style-none post"
			href="https://x.com/intent/tweet?{params}"
			target="_blank"
			rel="noopener noreferrer"
		>
			Share on X<span class="sr-only"> (opens in a new tab)</span>
			<svg aria-hidden="true" viewBox="0 0 24 24">
				<path d="M5 19 19 5M6 5h13v13" />
			</svg>
		</a>
		<button
			type="button"
			disabled={feedback === 'loading'}
			onclick={copyLink}
			class={{ copied: feedback === 'copied' }}
		>
			<svg aria-hidden="true" viewBox="0 0 24 24">
				{#if feedback === 'copied'}
					<path d="m4 12 5 5L20 6" />
				{:else}
					<path
						d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.08-7.08l-1.72 1.72M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.08 7.08l1.72-1.72"
					/>
				{/if}
			</svg>
			{feedback === 'copied' ? 'Copied!' : 'Copy link'}
		</button>
		<a class="style-none feed" href={resolve(rssPath)} data-sveltekit-reload aria-label="RSS feed">
			<svg aria-hidden="true" viewBox="0 0 24 24">
				<circle cx="5" cy="19" r="1.5" fill="currentColor" />
				<path d="M4 11a9 9 0 0 1 9 9M4 4a16 16 0 0 1 16 16" />
			</svg>
			<span>RSS</span>
		</a>
	</div>
	<span class="sr-only" role="status">{feedback === 'copied' ? 'Article link copied.' : ''}</span>
	{#if feedback === 'manual'}
		<label>
			Copy this link manually
			<textarea
				rows="2"
				readonly
				value={url}
				{@attach (input) => {
					input.focus();
					input.select();
				}}
			></textarea>
		</label>
	{/if}
</footer>

<style>
	footer {
		container-type: inline-size;
		margin-top: 1rem;
		padding-top: 1.25rem;
		border-top: 1px solid #77471040;
		color: var(--link-color);
		font: 650 0.9rem/1.3 var(--font-sans);
	}

	.actions {
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		gap: 0.6rem;
	}

	a,
	button {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 0.45rem;
		min-height: 2.75rem;
		padding: 0.5rem 1rem;
		border-radius: 2rem;
		cursor: pointer;
	}

	svg {
		width: 1.15em;
		height: 1.15em;
		fill: none;
		stroke: currentColor;
		stroke-width: 2.3;
		stroke-linecap: round;
		stroke-linejoin: round;
	}

	.post {
		color: #fffaf0;
		background: var(--link-color);
	}

	.post:hover {
		background: var(--link-hover);
	}

	button {
		min-width: 7.75rem;
		border: 1px solid currentColor;
	}

	.feed {
		margin-left: auto;
		padding-inline: 0.65rem;
		min-width: 2.75rem;
	}

	button:disabled {
		cursor: wait;
		opacity: 0.65;
	}

	button:enabled:hover,
	.feed:hover {
		background: #ffdb5d66;
	}

	button.copied {
		background: #d9efd8;
		color: #164929;
	}

	:is(a, button, textarea):focus-visible {
		outline: 2px solid currentColor;
		outline-offset: 2px;
	}

	.post:focus-visible {
		outline-color: var(--link-color);
	}

	label {
		display: grid;
		gap: 0.5rem;
		margin-top: 1rem;
	}

	textarea {
		min-width: 0;
		padding: 0.6rem;
		field-sizing: content;
		resize: vertical;
		overflow-wrap: anywhere;
		font-size: 1rem;
		font-weight: 400;
		border: 1px solid currentColor;
		border-radius: 0.5rem;
	}

	@container (width < 23rem) {
		.actions {
			gap: 0.375rem;
			font-size: 0.825rem;
		}

		a,
		button {
			gap: 0.375rem;
			padding-inline: 0.5rem;
		}

		button {
			min-width: 6.25rem;
		}
	}

	@container (width < 19rem) {
		.post svg {
			display: none;
		}
	}

	@container (width < 17.5rem) {
		.feed span {
			display: none;
		}
	}
</style>
