import { browser } from '$app/environment';
import { SvelteSet } from 'svelte/reactivity';
import { homepageBlocks } from '$lib/registry/homepage';
import type { HomepageBlock } from '$lib/types/homepage';

const STORAGE_KEY = 'emzinnia:homepage-block-visibility';
const STORED_STATE_VERSION = 1;

type StoredState = {
	version: typeof STORED_STATE_VERSION;
	hidden: string[];
};

function isStoredState(value: unknown): value is StoredState {
	if (!value || typeof value !== 'object') return false;

	const candidate = value as Record<string, unknown>;
	return (
		candidate.version === STORED_STATE_VERSION &&
		Array.isArray(candidate.hidden) &&
		candidate.hidden.every((id) => typeof id === 'string')
	);
}

class HomepageBlocksStore {
	readonly hiddenIds = new SvelteSet<string>();
	initialized = false;

	init() {
		if (!browser || this.initialized) return;

		this.initialized = true;

		try {
			const raw = localStorage.getItem(STORAGE_KEY);
			if (!raw) return;

			const parsed = JSON.parse(raw) as unknown;
			if (!isStoredState(parsed)) return;

			const knownIds = new Set(homepageBlocks.map((block) => block.id));
			for (const id of parsed.hidden) {
				if (knownIds.has(id)) this.hiddenIds.add(id);
			}
		} catch {
			// Ignore stale visibility data.
		}
	}

	isVisible(blockId: string): boolean {
		return !this.hiddenIds.has(blockId);
	}

	setVisible(blockId: string, visible: boolean) {
		if (visible) {
			this.hiddenIds.delete(blockId);
		} else {
			this.hiddenIds.add(blockId);
		}

		this.persist();
	}

	toggle(blockId: string) {
		this.setVisible(blockId, !this.isVisible(blockId));
	}

	getBlocksInDisplayOrder(): HomepageBlock[] {
		return homepageBlocks;
	}

	getVisibleBlocks(): HomepageBlock[] {
		return this.getBlocksInDisplayOrder().filter((block) => this.isVisible(block.id));
	}

	persist() {
		if (!browser) return;

		localStorage.setItem(
			STORAGE_KEY,
			JSON.stringify({
				version: STORED_STATE_VERSION,
				hidden: [...this.hiddenIds]
			} satisfies StoredState)
		);
	}
}

export const homepageBlocksStore = new HomepageBlocksStore();
