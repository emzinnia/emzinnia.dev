import type { Handle } from '@sveltejs/kit';
import portrait from '$lib/images/optimized/me.avif';
import paper from '$lib/images/optimized/article-concrete-texture.avif';

function preloadImage(url: string, media = 'all') {
	return `<link rel="preload" as="image" type="image/avif" fetchpriority="high" href="${url}" media="${media}">`;
}

// Put the main images ahead of SvelteKit's module preloads. The article tile spans
// three columns on desktop, where its paper texture is the largest visible image.
const pageImages: Record<string, string> = {
	'/': preloadImage(portrait) + preloadImage(paper, '(min-width: 62rem)'),
	'/article/redesigning-article': preloadImage(paper)
};

export const handle: Handle = async ({ event, resolve }) => {
	event.locals.user = null;
	event.locals.session = null;
	const images = pageImages[event.route.id ?? ''] ?? '';
	return resolve(event, {
		transformPageChunk: ({ html }) =>
			html.replace('<!-- page-image -->', (marker) => marker + images)
	});
};
