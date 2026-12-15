<script lang="ts">
	import { resolve } from '$app/paths';
	import { counterEditor } from '$lib/components/editor/counters/variants';

	let phone = $state(false);
</script>

<svelte:head>
	<title>Visitor counters · emzinnia.dev</title>
</svelte:head>

{#if counterEditor}
	<div class="studio">
		<header>
			<div>
				<h1>Visitor counters</h1>
				<p>
					Pull a handle to try it.
					<a href={resolve('/?counter=original#visitor-counter')}>See the original</a>
				</p>
			</div>
			<div class="sizes" role="group" aria-label="Preview width">
				<button type="button" aria-pressed={!phone} onclick={() => (phone = false)}
					>Full width</button
				>
				<button type="button" aria-pressed={phone} onclick={() => (phone = true)}
					>Phone width</button
				>
			</div>
		</header>

		<div class={['studies', { phone }]}>
			{#each counterEditor.variants as variant, index (variant.id)}
				<section aria-labelledby={variant.id + '-title'}>
					<div class="caption">
						<h2 id={variant.id + '-title'}><span>{'ABC'[index]}</span>{variant.name}</h2>
						<a
							href={resolve(`/?counter=${variant.id}#visitor-counter`)}
							aria-label={'See ' + variant.name + ' on homepage'}
							>On homepage <span aria-hidden="true">↗</span></a
						>
					</div>
					<div class="frame">
						<counterEditor.Preview id={variant.id} variant={variant.id} />
					</div>
				</section>
			{/each}
		</div>
	</div>
{/if}

<style>
	.studio {
		width: var(--site-width);
		margin-inline: auto;
		padding-block: var(--site-gap) 3rem;
	}
	header,
	.caption,
	h2,
	.sizes {
		display: flex;
		align-items: center;
	}
	header,
	.caption {
		justify-content: space-between;
		gap: 0.75rem;
	}
	header {
		flex-wrap: wrap;
		margin-bottom: 1rem;
	}
	h1 {
		font-size: clamp(1.75rem, 3.5vw, 2.5rem);
		letter-spacing: -0.06em;
	}
	p {
		color: var(--text-secondary);
		font-size: 0.9rem;
	}
	.sizes {
		border-radius: 2rem;
		padding: 0.25rem;
		background: var(--page-bg-muted);
	}
	button {
		padding: 0.55rem 1rem;
		cursor: pointer;
		border-radius: 1.5rem;
		font-size: 0.875rem;
		font-weight: 650;
	}
	button[aria-pressed='true'] {
		color: var(--page-bg);
		background: var(--text-primary);
	}
	.studies {
		display: grid;
		gap: var(--site-gap);
	}
	section {
		min-width: 0;
	}
	.caption {
		min-height: 2.75rem;
		flex-wrap: wrap;
	}
	h2 {
		gap: 0.55rem;
		font: 750 1rem/1.2 var(--font-sans);
		letter-spacing: -0.03em;
	}
	h2 span {
		color: var(--text-secondary);
		font-size: 0.8rem;
	}
	.caption a {
		padding-block: 0.45rem;
		font-size: 0.8rem;
		text-decoration: none;
	}
	.caption a:hover {
		text-decoration: underline;
	}
	.frame {
		overflow: hidden;
		border-radius: 1.5rem;
	}
	@media (width > 32rem) {
		.phone {
			grid-template-columns: repeat(auto-fit, minmax(min(100%, 18rem), 1fr));
		}
		.phone section {
			width: min(100%, 22.375rem);
			margin-inline: auto;
		}
	}
	@media (max-width: 32rem) {
		.sizes {
			display: none;
		}
		h2 {
			font-size: 0.9rem;
		}
	}
</style>
