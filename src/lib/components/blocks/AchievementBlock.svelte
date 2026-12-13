<script lang="ts">
	import { tick } from 'svelte';
	import type { Attachment } from 'svelte/attachments';
	import { achievementsStore } from '$lib/stores/achievementsStore.svelte';
	import AchievementBadge from './AchievementBadge.svelte';
	import { ACHIEVEMENT_IDS } from '$lib/types/achievements';

	type Props = {
		class?: string;
	};

	const achievementUnlockerId = 'achievement-unlocker' as const;

	let { class: className = '' }: Props = $props();
	let achievementsDialog: HTMLDialogElement | undefined;
	let isAchievementsDialogOpen = $state(false);
	let isClaimInProgress = $state(false);
	let highlightedAchievementId = $state<string | null>(null);

	const hasClaimedAchievement = $derived(achievementsStore.hasUnlocked(achievementUnlockerId));
	const unlockedAchievements = $derived(achievementsStore.getUnlockedInDisplayOrder());
	const claimButtonLabel = $derived(
		isClaimInProgress
			? 'Claiming…'
			: hasClaimedAchievement
				? 'View My Achievements'
				: 'Claim My Achievement'
	);

	const attachAchievementsDialog: Attachment<HTMLDialogElement> = (dialog) => {
		achievementsDialog = dialog;

		return () => {
			if (achievementsDialog === dialog) {
				achievementsDialog = undefined;
			}
		};
	};

	function openAchievementsDialog(highlightId: string | null = null) {
		if (!achievementsDialog) {
			return;
		}

		if (isAchievementsDialogOpen && achievementsDialog.open) {
			return;
		}

		highlightedAchievementId = highlightId;
		isAchievementsDialogOpen = true;
		achievementsDialog.showModal();
	}

	function closeAchievementsDialog() {
		achievementsDialog?.close();
		isAchievementsDialogOpen = false;
		highlightedAchievementId = null;
	}

	function handleAchievementsDialogClose() {
		isAchievementsDialogOpen = false;
		highlightedAchievementId = null;
	}

	function handleClaimButtonClick() {
		if (isClaimInProgress || isAchievementsDialogOpen) {
			return;
		}

		if (hasClaimedAchievement) {
			openAchievementsDialog();
			return;
		}

		isClaimInProgress = true;

		achievementsStore.unlock(achievementUnlockerId, {
			animate: true,
			onComplete: async () => {
				isClaimInProgress = false;
				await tick();
				openAchievementsDialog(achievementUnlockerId);
			}
		});
	}
</script>

<div class={['achievement-block', className]}>
	<div class="badge"><AchievementBadge /></div>
	<h2>{hasClaimedAchievement ? 'My Achievements' : 'Achievement Unlocked'}</h2>
	<button
		type="button"
		disabled={isClaimInProgress}
		aria-busy={isClaimInProgress}
		onclick={handleClaimButtonClick}
	>
		{claimButtonLabel}
	</button>
</div>

<dialog
	{@attach attachAchievementsDialog}
	aria-labelledby="achievements-dialog-title"
	onclose={handleAchievementsDialogClose}
>
	<header>
		<div>
			<h2 id="achievements-dialog-title">Achievements</h2>
			<p>{unlockedAchievements.length} of {ACHIEVEMENT_IDS.length} unlocked</p>
		</div>
		<button type="button" aria-label="Close achievements dialog" onclick={closeAchievementsDialog}>
			<span aria-hidden="true">×</span>
		</button>
	</header>
	<ul aria-label="Achievements">
		{#each ACHIEVEMENT_IDS as id (id)}
			{@const unlocked = achievementsStore.hasUnlocked(id)}
			<li class={{ unlocked, earned: highlightedAchievementId === id }}>
				{#if unlocked}
					<div class="badge"><AchievementBadge /></div>
					{achievementsStore.getName(id)}
				{:else}
					<svg
						width="24"
						height="24"
						viewBox="0 0 24 24"
						stroke="currentColor"
						fill="none"
						stroke-width="2"
						aria-hidden="true"
					>
						<rect x="5" y="10" width="14" height="11" rx="2" />
						<path d="M8 10V7a4 4 0 0 1 8 0v3" />
					</svg>
					Locked
				{/if}
			</li>
		{/each}
	</ul>
</dialog>

<style>
	.achievement-block,
	dialog {
		background: #483594;
		color: #fffaf0;
		border-radius: 1.5rem;
		padding: 1.25rem;
	}

	.achievement-block {
		display: grid;
		place-content: center;
		justify-items: center;
		text-align: center;
		gap: 0.8rem;
		padding-inline: 0.8rem;
	}

	.badge {
		width: 5.25rem;
	}

	h2 {
		font: 800 clamp(1.28rem, 2vw, 1.55rem)/1.05 var(--font-sans);
		letter-spacing: -0.04em;
		text-wrap: balance;
	}

	button {
		display: grid;
		place-items: center;
		min-height: 2.75rem;
		padding: 0.5rem 0.85rem;
		background: #ffdb5d;
		color: #251b51;
		font-weight: 750;
		font-size: 0.84rem;
		line-height: 1.15;
		border-radius: 999px;
		cursor: pointer;
	}

	button:hover {
		background: #ffed9c;
	}

	button:focus-visible {
		outline: 2px solid white;
		outline-offset: 3px;
	}

	button:disabled {
		cursor: progress;
	}

	dialog {
		margin: auto;
		width: min(32rem, 100% - 2rem);
		max-height: calc(100dvh - 2rem);
		border: 2px solid #251b51;
	}

	dialog::backdrop {
		background: rgb(9 12 31 / 78%);
	}

	header {
		display: flex;
		align-items: start;
		justify-content: space-between;
		margin-bottom: 1.25rem;
	}

	header button {
		width: 2.75rem;
		padding: 0;
		font-size: 1.6rem;
		line-height: 1;
	}

	p {
		margin-top: 0.4rem;
		font-size: 0.875rem;
	}

	ul {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 0.625rem;
	}

	li {
		display: grid;
		align-content: center;
		justify-items: center;
		min-height: 7.75rem;
		gap: 0.45rem;
		padding: 0.55rem;
		background: #352774;
		color: #d9d2ff;
		border-radius: 1rem;
		font-size: 0.8rem;
		font-weight: 650;
		line-height: 1.2;
		text-align: center;
	}

	li.unlocked {
		background: #fff6cf;
		color: #251b51;
	}

	li .badge {
		width: 3.3rem;
	}

	@media (min-width: 30rem) {
		ul {
			grid-template-columns: repeat(3, 1fr);
		}
	}

	@media (prefers-reduced-motion: no-preference) {
		dialog[open] .earned {
			animation: celebrate 550ms ease-out;
		}
	}

	@keyframes celebrate {
		from {
			transform: scale(0.85);
		}
		70% {
			transform: scale(1.06);
		}
	}
</style>
