<script lang="ts">
	import PortraitReveal from '$lib/components/hero/PortraitReveal.svelte';
	interface Props {
		class?: string;
	}

	let { class: className = '' }: Props = $props();
</script>

<div class="welcome-internet {className}">
	<div class="welcome-internet__portrait"><PortraitReveal /></div>
	<div
		class="welcome-internet__copy flex flex-col justify-center gap-4 px-6 py-8 md:px-10 md:py-10"
	>
		<h2
			id="welcome-internet-heading"
			class="welcome-internet__title font-serif text-2xl font-medium tracking-tight md:text-3xl"
		>
			welcome to my internet
		</h2>
		<p class="welcome-internet__intro max-w-3xl text-base leading-relaxed md:text-lg">
			my name's emma and my biggest passion is making stuff with code. i'm into startups, fashion,
			finance, and AI.
		</p>
	</div>
</div>

<style>
	.welcome-internet {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		min-height: 100%;
		background: #000;
		color: #e8c547;
		border-radius: inherit;
		overflow: hidden;
	}

	.welcome-internet__portrait,
	.welcome-internet__copy {
		min-width: 0;
	}
	@media (min-width: 48rem) {
		.welcome-internet {
			grid-template-columns: 1fr 1fr;
		}
	}

	.welcome-internet__title {
		color: #f5d76e;
	}

	.welcome-internet__intro {
		font-family: var(--font-sans);
		color: rgb(232 197 71 / 0.92);
	}
</style>
