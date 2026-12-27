import { SvelteSet } from 'svelte/reactivity';
import { homepageBlocks } from '$lib/registry/homepage';
import { loadRecord, saveRecord } from './storage';

const STORAGE_KEY = 'emzinnia:homepage-block-visibility';
const STORED_STATE_VERSION = 1;

class HomepageBlocksStore {
	private readonly hiddenIds = new SvelteSet<string>();
	readonly visibleBlocks = $derived(homepageBlocks.filter((block) => this.isVisible(block.id)));
	initialized = $state(false);

	init() {
		if (this.initialized) return;
		this.initialized = true;

		const hidden = loadRecord(STORAGE_KEY, STORED_STATE_VERSION)?.hidden;
		if (!Array.isArray(hidden)) return;

		for (const { id } of homepageBlocks) if (hidden.includes(id)) this.hiddenIds.add(id);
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

		saveRecord(STORAGE_KEY, STORED_STATE_VERSION, { hidden: [...this.hiddenIds] });
	}
}

export const homepageBlocksStore = new HomepageBlocksStore();
