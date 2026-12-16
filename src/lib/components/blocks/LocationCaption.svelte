<script lang="ts">
	let {
		label,
		city,
		expanded = false
	}: { label: string; city: string; expanded?: boolean } = $props();
</script>

<div class={['location-caption', { expanded }]}>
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

	.expanded {
		padding: 7rem clamp(1.5rem, 4vw, 2.5rem) clamp(1.5rem, 4vw, 2.25rem);
		background: radial-gradient(
			ellipse 26rem 14rem at left 3rem bottom -2rem,
			rgb(4 9 21 / 88%),
			rgb(4 9 21 / 72%) 36%,
			transparent 92%
		);
	}

	.expanded span {
		font-size: 0.8rem;
	}

	.expanded strong {
		font-size: clamp(2rem, 4vw, 2.6rem);
	}

	@media (prefers-reduced-motion: no-preference) {
		.location-caption {
			transition: padding 420ms ease;
		}

		span,
		strong {
			transition: font-size 420ms ease;
		}
	}
</style>
