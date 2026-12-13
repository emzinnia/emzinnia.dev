<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { ClassValue } from 'clsx';
	import { resolve } from '$app/paths';
	import { cn } from '$lib/utils';

	interface HeaderNavItemProps {
		class?: ClassValue;
		href: Parameters<typeof resolve>[0];
		active?: boolean;
		children?: Snippet;
	}

	let { class: className, href, active = false, children }: HeaderNavItemProps = $props();
</script>

<a
	href={resolve(href)}
	class={cn(
		'style-none inline-flex min-h-11 items-center rounded px-1 text-sm font-medium whitespace-nowrap underline-offset-4',
		'text-(--text-secondary) transition-colors hover:text-(--text-primary) hover:underline',
		'focus-visible:outline-2 focus-visible:-outline-offset-2',
		active && 'text-(--text-primary) underline',
		className
	)}
	aria-current={active ? 'page' : undefined}
>
	{#if children}
		{@render children()}
	{/if}
</a>
