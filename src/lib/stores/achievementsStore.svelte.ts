import { browser } from '$app/environment';
import { SvelteSet } from 'svelte/reactivity';
import { ACHIEVEMENT_IDS, type AchievementId, getAchievementName } from '$lib/types/achievements';

const STORAGE_KEY = 'emzinnia:achievements';
const STORED_STATE_VERSION = 1;

type StoredState = {
	version: typeof STORED_STATE_VERSION;
	unlocked: AchievementId[];
};

type ActiveInterlude = {
	id: AchievementId;
	key: number;
	onComplete?: () => void;
};

type UnlockOptions = {
	animate?: boolean;
	onComplete?: () => void;
};

function isAchievementId(value: string): value is AchievementId {
	return ACHIEVEMENT_IDS.includes(value as AchievementId);
}

function isStoredState(value: unknown): value is StoredState {
	if (!value || typeof value !== 'object') return false;

	const candidate = value as Record<string, unknown>;
	return (
		candidate.version === STORED_STATE_VERSION &&
		Array.isArray(candidate.unlocked) &&
		candidate.unlocked.every((id) => typeof id === 'string' && isAchievementId(id))
	);
}

class AchievementsStore {
	private readonly unlockedIds = new SvelteSet<AchievementId>();
	activeInterlude = $state<ActiveInterlude | null>(null);
	initialized = false;

	private interludeKey = 0;

	init() {
		if (!browser || this.initialized) return;

		this.initialized = true;

		try {
			const raw = localStorage.getItem(STORAGE_KEY);
			if (!raw) return;

			const parsed = JSON.parse(raw) as unknown;
			if (!isStoredState(parsed)) return;

			for (const id of parsed.unlocked) this.unlockedIds.add(id);
		} catch {
			// Ignore stale achievement data.
		}
	}

	hasUnlocked(id: AchievementId): boolean {
		return this.unlockedIds.has(id);
	}

	get unlockedCount() {
		return this.unlockedIds.size;
	}

	getName(id: AchievementId): string {
		return getAchievementName(id);
	}

	unlock(id: AchievementId, options: UnlockOptions = {}) {
		if (this.hasUnlocked(id)) return;

		const animate = options.animate ?? this.unlockedCount > 0;
		this.unlockedIds.add(id);
		this.persist();

		if (animate && browser && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
			this.interludeKey += 1;
			this.activeInterlude = {
				id,
				key: this.interludeKey,
				onComplete: options.onComplete
			};
			return;
		}

		options.onComplete?.();
	}

	finishInterlude() {
		const onComplete = this.activeInterlude?.onComplete;
		this.activeInterlude = null;
		onComplete?.();
	}

	private persist() {
		if (!browser) return;

		localStorage.setItem(
			STORAGE_KEY,
			JSON.stringify({
				version: STORED_STATE_VERSION,
				unlocked: ACHIEVEMENT_IDS.filter((id) => this.hasUnlocked(id))
			} satisfies StoredState)
		);
	}
}

export const achievementsStore = new AchievementsStore();
