<script lang="ts">
	import type { Component } from 'svelte';
	import type { Attachment } from 'svelte/attachments';

	type DeferredBlockProps = { class?: string };

	const blockLoaders = {
		changelog: () => import('./ChangelogBlock.svelte'),
		houston: () => import('./HoustonBlock.svelte'),
		sticker: () => import('./StickerBlock.svelte')
	};

	let { kind, class: className = '' }: DeferredBlockProps & { kind: keyof typeof blockLoaders } =
		$props();
	let LoadedBlock = $state.raw<Component<DeferredBlockProps>>();

	const loadNearViewport: Attachment<HTMLDivElement> = (element) => {
		const observer = new IntersectionObserver(
			async (entries) => {
				if (!entries.some((entry) => entry.isIntersecting)) return;

				observer.disconnect();
				LoadedBlock = (await blockLoaders[kind]()).default;
			},
			{ rootMargin: '360px 0px' }
		);
		observer.observe(element);
		return () => observer.disconnect();
	};
</script>

<div
	{@attach loadNearViewport}
	class="deferred-homepage-block"
	aria-busy={LoadedBlock ? undefined : 'true'}
>
	{#if LoadedBlock}
		<LoadedBlock class={className} />
	{:else}
		<div class="deferred-homepage-block__placeholder" aria-hidden="true"></div>
	{/if}
</div>

<style>
	.deferred-homepage-block,
	.deferred-homepage-block__placeholder {
		width: 100%;
		height: 100%;
		min-height: inherit;
		border-radius: inherit;
	}

	.deferred-homepage-block__placeholder {
		background: var(--card-bg);
	}
</style>
