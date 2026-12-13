<script lang="ts">
	import { onMount } from 'svelte';
	import type { ChangelogResponse } from '$lib/types/changelog';

	let { class: className = '' }: { class?: string } = $props();
	const commitDate = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' });
	let changelog = $state.raw<ChangelogResponse | null>();

	async function load(signal: AbortSignal) {
		try {
			const response = await fetch('/api/github/changelog', { signal });
			changelog = response.ok ? await response.json() : null;
		} catch (error) {
			if (signal.aborted) return;
			console.error('Failed to load GitHub changelog:', error);
			changelog = null;
		}
	}

	onMount(() => {
		const controller = new AbortController();
		void load(controller.signal);
		return () => controller.abort();
	});
</script>

<!-- eslint-disable svelte/no-navigation-without-resolve -- The API supplies absolute GitHub URLs for the repository and its commits. -->
<section class={['changelog-block', className]} aria-labelledby="changelog-block-heading">
	<header>
		<h2 id="changelog-block-heading">Changelog</h2>
		{#if changelog?.repository.url}
			<a
				class="style-none"
				href={changelog.repository.url}
				rel="noopener noreferrer"
				target="_blank"
			>
				GitHub <span aria-hidden="true">↗</span>
			</a>
		{/if}
	</header>

	{#if changelog === undefined}
		<p aria-live="polite">Loading recent commits…</p>
	{:else if !changelog || !changelog.commits.length}
		<p>Recent commits are temporarily unavailable.</p>
	{:else}
		<ol>
			{#each changelog.commits as commit (commit.sha)}
				{@const message = commit.message.replace(/\bPokemon\b/gi, 'Pokémon')}
				<li>
					<a
						class="style-none"
						href={commit.url}
						rel="noopener noreferrer"
						target="_blank"
						title={`${commit.type} · ${commit.shortSha} · ${message}`}
					>
						<time datetime={commit.date}>{commitDate.format(new Date(commit.date))}</time>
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
