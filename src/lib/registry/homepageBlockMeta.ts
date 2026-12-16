import type { HomepageBlock, HomepageBlockKind } from '$lib/types/homepage';

const homepageBlockLabels: Record<HomepageBlockKind, string> = {
	'welcome-internet': 'Welcome to the Internet',
	artwork: 'Artwork',
	home: 'Seattle',
	'redesigning-article': 'Redesigning This Website, Again',
	'fear-and-respect': 'Fear & Respect',
	disco: 'Disco',
	pokemon: 'Pokémon Team',
	houston: 'Houston',
	doodle: 'Doodle Pad',
	sticker: 'Sticker Tray',
	achievement: 'Achievement',
	changelog: 'Changelog',
	'visitor-counter': 'Visitor Counter'
};

export function getHomepageBlockLabel(block: HomepageBlock): string {
	return homepageBlockLabels[block.kind];
}
