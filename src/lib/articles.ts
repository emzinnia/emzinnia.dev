// Prerenders, preview deployments and copied links all point to the public site.
export function publicUrl(path: `/${string}`) {
	return `https://www.emzinnia.dev${path}`;
}

// Only controls the visible row at the end of articles. Previews and RSS stay enabled.
export const showArticleShareFooter = false;

export type Article = {
	path: `/article/${string}`;
	title: string;
	description: string;
	published: string;
	image: `/${string}`;
	imageAlt: string;
};

export const redesigningArticle = {
	path: '/article/redesigning-article',
	title: 'Redesigning This Website, Again',
	description:
		'Emma on rebuilding her personal website with SvelteKit, Three.js, and a lot of experiments.',
	published: '2026-12-13T11:20:01Z',
	image: '/social/redesigning-article.jpg',
	imageAlt: 'Redesigning This Website, Again, framed by marble columns and olive branches on gold.'
} as const satisfies Article;

export const fearAndRespectArticle = {
	path: '/article/fear-and-respect',
	title: 'Fear & Respect',
	description: 'How leaders earn respect by helping people resolve their own fears.',
	published: '2026-12-16T10:07:24Z',
	image: '/social/fear-and-respect.jpg',
	imageAlt:
		'Fear & Respect in jagged lettering and flowing script with a gold ampersand on oxblood.'
} as const satisfies Article;

export const rssPath = '/rss.xml';
export const publishedArticles: readonly Article[] = [fearAndRespectArticle, redesigningArticle];
