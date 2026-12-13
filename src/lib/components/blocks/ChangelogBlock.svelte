<script lang="ts">
	import { onMount } from 'svelte';
	import type { ChangelogEntry, ChangelogResponse } from '$lib/types/changelog';

	type Props = {
		class?: string;
	};

	let { class: className = '' }: Props = $props();
	let commits = $state<ChangelogEntry[]>([]);
	let repositoryUrl = $state<string | null>(null);
	let loadState = $state<'loading' | 'ready' | 'error'>('loading');

	function formatCommitDate(isoDate: string) {
		const date = new Date(isoDate);

		return new Intl.DateTimeFormat(undefined, {
			month: 'short',
			day: 'numeric'
		}).format(date);
	}

	onMount(() => {
		const controller = new AbortController();

		void (async () => {
			try {
				const response = await fetch('/api/github/changelog', {
					signal: controller.signal
				});

				if (!response.ok) {
					loadState = 'error';
					return;
				}

				const payload = (await response.json()) as ChangelogResponse;
				commits = payload.commits;
				repositoryUrl = payload.repository.url;
				loadState = payload.commits.length > 0 ? 'ready' : 'error';
			} catch (error) {
				if (error instanceof DOMException && error.name === 'AbortError') {
					return;
				}

				console.error('Failed to load GitHub changelog:', error);
				loadState = 'error';
			}
		})();

		return () => {
			controller.abort();
		};
	});
</script>

<!-- eslint-disable svelte/no-navigation-without-resolve -- The API supplies absolute GitHub URLs for the repository and its commits. -->
<section class={['changelog-block', className]} aria-labelledby="changelog-block-heading">
	<header>
		<h2 id="changelog-block-heading">Changelog</h2>
		{#if repositoryUrl}
			<a class="style-none" href={repositoryUrl} rel="noopener noreferrer" target="_blank">
				GitHub <span aria-hidden="true">↗</span>
			</a>
		{/if}
	</header>

	{#if loadState === 'loading'}
		<p aria-live="polite">Loading recent commits…</p>
	{:else if loadState === 'error'}
		<p>Recent commits are temporarily unavailable.</p>
	{:else}
		<ol>
			{#each commits as commit (commit.sha)}
				{@const message = commit.message.replace(/\bPokemon\b/gi, 'Pokémon')}
				<li>
					<a
						class="style-none"
						href={commit.url}
						rel="noopener noreferrer"
						target="_blank"
						title={`${commit.type} · ${commit.shortSha} · ${message}`}
					>
						<time datetime={commit.date}>{formatCommitDate(commit.date)}</time>
						<span>{message}</span>
					</a>
				</li>
			{/each}
		</ol>
	{/if}
</section>

<!-- eslint-enable svelte/no-navigation-without-resolve -->

<style>
	.changelog-block {
		display: grid;
		grid-template-rows: auto minmax(0, 1fr);
		contain: size;
		height: 100%;
		overflow: hidden;
		border: 1px solid color-mix(in srgb, var(--border-color) 22%, transparent);
		border-radius: inherit;
		background-color: var(--card-bg);
		color: var(--text-primary);
		padding: 0 1.25rem 0.5rem;
	}

	header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding-block: 1.1rem 0.9rem;
		border-bottom: 1px solid color-mix(in srgb, var(--border-color) 22%, transparent);
	}

	h2 {
		font-size: 1.35rem;
		letter-spacing: -0.04em;
		line-height: 1.2;
	}

	header a,
	time,
	p {
		font-size: 0.82rem;
		color: var(--text-secondary);
	}

	p {
		align-self: center;
		text-align: center;
	}

	a:hover,
	a:focus-visible {
		text-decoration: underline;
		text-underline-offset: 0.2em;
	}

	ol {
		min-height: 0;
		overflow: auto;
		scrollbar-width: thin;
	}

	li + li {
		border-top: 1px solid color-mix(in srgb, var(--border-color) 12%, transparent);
	}

	li a {
		display: grid;
		grid-template-columns: 3.6rem minmax(0, 1fr);
		align-items: baseline;
		gap: 0.6rem;
		padding-block: 0.7rem;
		font-size: 0.9rem;
		line-height: 1.4;
		overflow-wrap: anywhere;
		outline-offset: -2px;
	}

	time {
		font-variant-numeric: tabular-nums;
	}
</style>
