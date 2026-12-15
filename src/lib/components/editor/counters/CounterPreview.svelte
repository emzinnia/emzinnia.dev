<script lang="ts">
	import AchievementBadge from '$lib/components/blocks/AchievementBadge.svelte';
	import VisitorCounterBlock from '$lib/components/blocks/VisitorCounterBlock.svelte';
	import type { CounterVariant } from './variants';
	import './variants.css';

	let { variant, id }: { variant: CounterVariant; id?: string } = $props();
</script>

{#if variant === 'pixel'}
	<VisitorCounterBlock {id} />
{:else}
	<div class="counter-preview" data-variant={variant}>
		<VisitorCounterBlock {id}>
			{#snippet decoration()}
				{#if variant === 'badge'}
					<span class="medal" aria-hidden="true"><AchievementBadge /></span>
				{:else}
					<span class="stub" aria-hidden="true">Admit one</span>
				{/if}
			{/snippet}
		</VisitorCounterBlock>
	</div>
{/if}
