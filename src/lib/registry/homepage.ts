import { showFearAndRespect } from '$lib/articles';
import type { HomepageBlock } from '$lib/types/homepage';

const artworkImageModules = import.meta.glob<string>(
	'../images/homepage-artwork/*.{avif,jpeg,jpg,png,webp}',
	{
		eager: true,
		import: 'default'
	}
);

const artworkPreviews = import.meta.glob<string>('../images/optimized/*-preview-*.avif', {
	eager: true,
	import: 'default'
});

function artworkSrcset(filename: string) {
	const base = '../images/optimized/' + filename + '-preview-';
	return [420, 640]
		.flatMap((width) => {
			const url = artworkPreviews[base + width + '.avif'];
			return url ? [url + ' ' + width + 'w'] : [];
		})
		.join(', ');
}

const artworkBlocks: HomepageBlock[] = Object.entries(artworkImageModules)
	.sort(([a], [b]) => a.localeCompare(b))
	.map(([path, image]) => {
		const filename = path.slice(path.lastIndexOf('/') + 1, path.lastIndexOf('.'));
		const title = filename
			.split('-')
			.map((word) => word[0].toUpperCase() + word.slice(1))
			.join(' ');

		return {
			id: `artwork-${filename}`,
			kind: 'artwork',
			settings: {
				previewSrcset: artworkSrcset(filename),
				alt: `${title} artwork`,
				ariaLabel: title,
				image,
				title
			}
		};
	});

// The editor and the page share this reading order. The grid packs only visible blocks.
export const homepageBlocks: HomepageBlock[] = [
	{
		id: 'welcome-internet',
		kind: 'welcome-internet',
		settings: { labelledBy: 'welcome-internet-heading' }
	},
	{ id: 'redesigning-article', kind: 'redesigning-article' },
	{ id: 'home', kind: 'home', settings: { ariaLabel: 'Home location' } },
	{ id: 'houston', kind: 'houston', settings: { ariaLabel: 'Home location in Houston' } },
	{ id: 'pokemon', kind: 'pokemon', settings: { ariaLabel: 'Pokémon team' } },
	{ id: 'sticker', kind: 'sticker', settings: { ariaLabel: 'Sticker tray' } },
	{ id: 'disco', kind: 'disco', settings: { ariaLabel: 'Disco area' } },
	...artworkBlocks,
	{ id: 'achievement', kind: 'achievement', settings: { ariaLabel: 'Achievement unlocked' } },
	{ id: 'doodle', kind: 'doodle', settings: { ariaLabel: 'Doodle pad' } },
	{ id: 'changelog', kind: 'changelog', settings: { ariaLabel: 'Recent project changelog' } },
	...(showFearAndRespect
		? [
				{
					id: 'fear-and-respect',
					kind: 'fear-and-respect',
					settings: { labelledBy: 'fear-and-respect-heading' }
				} satisfies HomepageBlock
			]
		: []),
	{
		id: 'visitor-counter',
		kind: 'visitor-counter',
		settings: { labelledBy: 'visitor-counter-heading' }
	}
];
