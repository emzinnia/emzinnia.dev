import { SvelteSet } from 'svelte/reactivity';
import { ACHIEVEMENT_IDS, type AchievementId, getAchievementName } from '$lib/types/achievements';
import { loadRecord, saveRecord } from './storage';

const STORAGE_KEY = 'emzinnia:achievements';
const STORED_STATE_VERSION = 1;

type ActiveInterlude = {
	id: AchievementId;
	key: number;
	onComplete?: () => void;
};

type UnlockOptions = {
	animate?: boolean;
	onComplete?: () => void;
};

function isAchievementId(value: unknown): value is AchievementId {
	return ACHIEVEMENT_IDS.includes(value as AchievementId);
}

class AchievementsStore {
	private readonly unlockedIds = new SvelteSet<AchievementId>();
	activeInterlude = $state<ActiveInterlude | null>(null);

	private interludeKey = 0;

	init() {
		const unlocked = loadRecord(STORAGE_KEY, STORED_STATE_VERSION)?.unlocked;
		if (!Array.isArray(unlocked)) return;

		for (const id of unlocked) if (isAchievementId(id)) this.unlockedIds.add(id);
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

		if (animate && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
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
		saveRecord(STORAGE_KEY, STORED_STATE_VERSION, { unlocked: [...this.unlockedIds] });
	}
}

export const achievementsStore = new AchievementsStore();
