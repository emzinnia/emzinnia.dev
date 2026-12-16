import { publishedArticles, publicUrl, rssPath, type Article } from '$lib/articles';

// Serving a static .xml file drops the RSS content type. Cache the response with its headers.
export const prerender = false;

function xml(value: string) {
	return value
		.replaceAll('&', '&amp;')
		.replaceAll('<', '&lt;')
		.replaceAll('>', '&gt;')
		.replaceAll('"', '&quot;')
		.replaceAll("'", '&apos;');
}

function item(article: Article) {
	const url = xml(publicUrl(article.path));
	return `<item>
			<title>${xml(article.title)}</title>
			<link>${url}</link>
			<guid isPermaLink="true">${url}</guid>
			<pubDate>${new Date(article.published).toUTCString()}</pubDate>
			<description>${xml(article.description)}</description>
			<media:content url="${xml(publicUrl(article.image))}" medium="image" width="1200" height="630">
				<media:description type="plain">${xml(article.imageAlt)}</media:description>
			</media:content>
		</item>`;
}

export function GET() {
	const items = [...publishedArticles]
		.sort((a, b) => Date.parse(b.published) - Date.parse(a.published))
		.map(item);

	return new Response(
		`<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:media="http://search.yahoo.com/mrss/">
	<channel>
		<title>EMZINNIA articles</title>
		<link>${publicUrl('/')}</link>
		<description>Emma’s writing about design, code, and the web.</description>
		<language>en</language>
		<atom:link href="${publicUrl(rssPath)}" rel="self" type="application/rss+xml" />
		${items.join('\n\t\t')}
	</channel>
</rss>`,
		{
			headers: {
				'content-type': 'application/rss+xml; charset=utf-8',
				'cache-control': 'public, max-age=300, s-maxage=300, stale-while-revalidate=600'
			}
		}
	);
}
