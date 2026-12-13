<script lang="ts">
	import AchievementBadge from './AchievementBadge.svelte';
	import { achievementsStore } from '$lib/stores/achievementsStore.svelte';

	type Props = {
		achievementName: string;
		interludeKey: number;
	};

	let { achievementName, interludeKey }: Props = $props();

	function handleClaimInterludeAnimationEnd(event: AnimationEvent) {
		if (event.target !== event.currentTarget) {
			return;
		}

		achievementsStore.finishInterlude();
	}
</script>

{#key interludeKey}
	<div
		class="achievement-interlude"
		role="status"
		aria-live="polite"
		aria-label={`${achievementName} claimed`}
		onanimationend={handleClaimInterludeAnimationEnd}
	>
		<div class="achievement-interlude__burst" aria-hidden="true"></div>
		<div class="achievement-interlude__card">
			<span class="achievement-interlude__badge" aria-hidden="true">
				<AchievementBadge />
			</span>
			<span class="achievement-interlude__eyebrow">Achievement Claimed</span>
			<span class="achievement-interlude__title">{achievementName}</span>
		</div>
	</div>
{/key}

<style>
	.achievement-interlude {
		position: fixed;
		inset: 0;
		z-index: 60;
		display: grid;
		place-items: center;
		overflow: hidden;
		background: rgb(9 12 31 / 78%);
		color: #f4fff0;
		padding: 1rem;
		pointer-events: auto;
		animation: achievement-interlude-shell 1600ms cubic-bezier(0.2, 0.82, 0.2, 1) forwards;
	}

	.achievement-interlude__burst {
		position: absolute;
		width: min(28rem, 84vw);
		aspect-ratio: 1;
		border-radius: 999px;
		border: 4px solid #ffdb5d;
		animation: achievement-interlude-burst 1600ms ease-out forwards;
	}

	.achievement-interlude__card {
		position: relative;
		display: grid;
		width: min(19rem, calc(100vw - 2rem));
		justify-items: center;
		gap: 0.55rem;
		border: 2px solid #251b51;
		border-radius: 1.5rem;
		background: #483594;
		padding: 1.5rem;
		text-align: center;
		animation: achievement-interlude-card 1600ms cubic-bezier(0.2, 0.82, 0.2, 1) forwards;
	}

	.achievement-interlude__badge {
		position: relative;
		display: block;
		width: 5.6rem;
	}

	.achievement-interlude__eyebrow,
	.achievement-interlude__title {
		font-family: var(--font-pixel), var(--font-sans);
		font-weight: 800;
		line-height: 1.12;
	}

	.achievement-interlude__eyebrow {
		color: #ffed9c;
		font-size: 0.84rem;
		letter-spacing: 0.08em;
		text-transform: uppercase;
	}

	.achievement-interlude__title {
		font-size: clamp(1.3rem, 8vw, 2.05rem);
		letter-spacing: -0.04em;
	}

	@keyframes achievement-interlude-shell {
		0% {
			opacity: 0;
		}

		12%,
		78% {
			opacity: 1;
		}

		100% {
			opacity: 0;
		}
	}

	@keyframes achievement-interlude-card {
		0% {
			opacity: 0;
			transform: translateY(0.8rem) scale(0.68) rotate(-4deg);
		}

		20% {
			opacity: 1;
			transform: translateY(0) scale(1.1) rotate(2deg);
		}

		34%,
		76% {
			opacity: 1;
			transform: translateY(0) scale(1) rotate(0deg);
		}

		100% {
			opacity: 0;
			transform: translateY(-0.35rem) scale(0.94);
		}
	}

	@keyframes achievement-interlude-burst {
		0% {
			opacity: 0;
			transform: scale(0.6) rotate(0deg);
		}

		18% {
			opacity: 0.86;
		}

		100% {
			opacity: 0;
			transform: scale(1.22) rotate(38deg);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.achievement-interlude,
		.achievement-interlude__burst,
		.achievement-interlude__card {
			animation: none;
		}
	}
</style>
