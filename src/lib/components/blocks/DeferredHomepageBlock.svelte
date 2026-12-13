<script lang="ts">
	import type { Component } from 'svelte';
	import type { Attachment } from 'svelte/attachments';

	type DeferredBlockKind = 'changelog' | 'houston' | 'sticker';
	type DeferredBlockProps = {
		class?: string;
	};
	type Props = DeferredBlockProps & {
		kind: DeferredBlockKind;
	};

	const blockLoaders = {
		changelog: () => import('./ChangelogBlock.svelte'),
		houston: () => import('./HoustonBlock.svelte'),
		sticker: () => import('./StickerBlock.svelte')
	} as const;

	let { kind, class: className = '' }: Props = $props();
	let LoadedBlock = $state<Component<DeferredBlockProps> | null>(null);
	let isLoading = false;

	async function loadBlock() {
		if (LoadedBlock || isLoading) return;

		isLoading = true;
		const module = await blockLoaders[kind]();
		LoadedBlock = module.default as Component<DeferredBlockProps>;
	}

	const observeViewport: Attachment<HTMLDivElement> = (element) => {
		if (typeof IntersectionObserver === 'undefined') {
			void loadBlock();
			return;
		}

		const observer = new IntersectionObserver(
			(entries) => {
				if (!entries.some((entry) => entry.isIntersecting)) return;

				observer.disconnect();
				void loadBlock();
			},
			{ rootMargin: '360px 0px' }
		);

		observer.observe(element);

		return () => observer.disconnect();
	};
</script>

<div
	{@attach observeViewport}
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
