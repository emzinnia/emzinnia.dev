<script lang="ts">
	import { theme } from '$lib/stores';

	let isDark = $derived($theme === 'dark');
</script>

<button
	type="button"
	onclick={() => theme.toggle()}
	aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
>
	<span class={{ moon: isDark }}>
		{#if isDark}
			<svg fill="currentColor" viewBox="0 0 20 20">
				<path d="M17.293 13.293A8 8 0 016.707 2.707a8.001 8.001 0 1010.586 10.586z" />
			</svg>
		{:else}
			<svg fill="currentColor" viewBox="0 0 20 20">
				<path
					fill-rule="evenodd"
					d="M10 2a1 1 0 011 1v1a1 1 0 11-2 0V3a1 1 0 011-1zm4 8a4 4 0 11-8 0 4 4 0 018 0zm-.464 4.95l.707.707a1 1 0 001.414-1.414l-.707-.707a1 1 0 00-1.414 1.414zm2.12-10.607a1 1 0 010 1.414l-.706.707a1 1 0 11-1.414-1.414l.707-.707a1 1 0 011.414 0zM17 11a1 1 0 100-2h-1a1 1 0 100 2h1zm-7 4a1 1 0 011 1v1a1 1 0 11-2 0v-1a1 1 0 011-1zM5.05 6.464A1 1 0 106.465 5.05l-.708-.707a1 1 0 00-1.414 1.414l.707.707zm1.414 8.486l-.707.707a1 1 0 01-1.414-1.414l.707-.707a1 1 0 011.414 1.414zM4 11a1 1 0 100-2H3a1 1 0 000 2h1z"
					clip-rule="evenodd"
				/>
			</svg>
		{/if}
	</span>
</button>

<style>
	button {
		position: relative;
		flex-shrink: 0;
		width: 3.5rem;
		height: 2rem;
		border: 2px solid var(--border-color);
		border-radius: 1rem;
		background: var(--page-bg-subtle);
		transition:
			background-color 300ms cubic-bezier(0.4, 0, 0.2, 1),
			border-color 300ms cubic-bezier(0.4, 0, 0.2, 1);
	}

	button:focus-visible {
		outline: 2px solid var(--caroline-blue-600);
	}

	@media (hover: hover) {
		button:hover {
			background: var(--page-bg-muted);
		}
	}

	span {
		position: absolute;
		top: 0.25rem;
		left: 0.25rem;
		display: grid;
		place-items: center;
		width: 1.25rem;
		height: 1.25rem;
		border-radius: 50%;
		background: var(--liver-brown-700);
		color: var(--sandy-tan-200);
		transition:
			background-color 300ms cubic-bezier(0, 0, 0.2, 1),
			translate 300ms cubic-bezier(0, 0, 0.2, 1);
	}

	span.moon {
		translate: 1.5rem;
		background: var(--text-primary);
		color: var(--page-bg);
	}

	svg {
		width: 0.75rem;
		height: 0.75rem;
	}
</style>
