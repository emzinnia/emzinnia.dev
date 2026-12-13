<script lang="ts">
	let { label, city }: { label: string; city: string } = $props();
</script>

<div class="location-caption">
	<span>{label}</span>
	<strong>{city}</strong>
</div>

<style>
	.location-caption {
		position: absolute;
		inset: auto 0 0;
		z-index: 30;
		pointer-events: none;
		display: grid;
		gap: 0.3rem;
		padding: 2.75rem clamp(0.85rem, 3.5vw, 1.25rem) clamp(1rem, 4vw, 1.25rem);
		background: linear-gradient(transparent, rgb(4 9 21 / 85%));
		color: white;
		text-shadow: 0 1px 4px rgb(0 0 0 / 52%);
	}

	span {
		font: 650 0.68rem/1.2 var(--font-sans);
		letter-spacing: 0.14em;
		text-transform: uppercase;
	}

	strong {
		font: 400 clamp(0.95rem, 4.2vw, 1.38rem)/1.18 var(--font-serif);
		letter-spacing: -0.04em;
	}
</style>
