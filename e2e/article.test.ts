import { expect, test } from '@playwright/test';

const path = '/article/redesigning-article';
const canonical = 'https://www.emzinnia.dev' + path;
const title = 'Redesigning This Website, Again';
const image = 'https://www.emzinnia.dev/social/redesigning-article.jpg';

test.describe('article previews', () => {
	test.use({ javaScriptEnabled: false, userAgent: 'Twitterbot/1.0' });

	test('the initial HTML describes the article and its large card', async ({ page }) => {
		await page.goto(path + '?utm_source=test');
		await expect(page.getByRole('heading', { name: title, level: 1 })).toBeVisible();
		await expect(page.getByRole('button', { name: 'Copy link' })).toBeDisabled();
		await expect(page.locator('head link[rel="canonical"]')).toHaveAttribute('href', canonical);
		const meta = (key: string) =>
			page.locator(`head meta[name="${key}"], head meta[property="${key}"]`);
		await expect(meta('og:url')).toHaveAttribute('content', canonical);
		await expect(meta('og:type')).toHaveAttribute('content', 'article');
		await expect(meta('twitter:card')).toHaveAttribute('content', 'summary_large_image');
		const description = (await meta('description').getAttribute('content')) ?? '';
		expect(description).toBeTruthy();
		await expect(meta('og:image:width')).toHaveAttribute('content', '1200');
		await expect(meta('og:image:height')).toHaveAttribute('content', '630');
		for (const prefix of ['og', 'twitter']) {
			await expect(meta(prefix + ':title')).toHaveAttribute('content', title);
			await expect(meta(prefix + ':description')).toHaveAttribute('content', description);
			await expect(meta(prefix + ':image')).toHaveAttribute('content', image);
			await expect(meta(prefix + ':image:alt')).toHaveAttribute('content', /marble columns/);
		}
	});
});

test('the social card loads at the advertised dimensions', async ({ page }) => {
	const response = await page.goto(new URL(image).pathname);
	expect(response?.status()).toBe(200);
	expect(response?.headers()['content-type']).toContain('image/jpeg');
	await expect(page.locator('img')).toHaveJSProperty('naturalWidth', 1200);
	await expect(page.locator('img')).toHaveJSProperty('naturalHeight', 630);
});

test('readers can discover a valid RSS feed of published articles', async ({ page }) => {
	const feed = 'https://www.emzinnia.dev/rss.xml';
	for (const url of ['/', path]) {
		await page.goto(url);
		await expect(
			page.locator('head link[rel="alternate"][type="application/rss+xml"]')
		).toHaveAttribute('href', feed);
	}

	const response = await page.request.get(new URL(feed).pathname);
	expect(response.status()).toBe(200);
	expect(response.headers()['content-type']).toContain('application/rss+xml');
	const xml = await response.text();
	expect(xml).not.toContain('/article/the-three-moats');
	const parsed = await page.evaluate((source) => {
		const doc = new DOMParser().parseFromString(source, 'application/xml');
		const channel = doc.querySelector('rss[version="2.0"] > channel');
		const item = Array.from(doc.querySelectorAll('item')).find(
			(entry) =>
				entry.querySelector('title')?.textContent === document.querySelector('h1')?.textContent
		);
		return {
			error: doc.querySelector('parsererror')?.textContent,
			self: channel
				?.getElementsByTagNameNS('http://www.w3.org/2005/Atom', 'link')[0]
				?.getAttribute('href'),
			link: item?.querySelector('link')?.textContent,
			guid: item?.querySelector('guid')?.textContent,
			date: item?.querySelector('pubDate')?.textContent,
			image: item
				?.getElementsByTagNameNS('http://search.yahoo.com/mrss/', 'content')[0]
				?.getAttribute('url')
		};
	}, xml);
	expect(parsed.error).toBeUndefined();
	expect(parsed.self).toBe(feed);
	expect(parsed.link).toBe(canonical);
	expect(parsed.guid).toBe(canonical);
	expect(Date.parse(parsed.date ?? '')).toBe(Date.parse('2026-12-13T11:20:01Z'));
	expect(parsed.image).toBe(
		await page.locator('meta[property="og:image"]').getAttribute('content')
	);
});

test('sharing uses the public permalink without tracking or fragment data', async ({ page }) => {
	// Capture the clipboard write without changing the system clipboard.
	await page.addInitScript(() => {
		Object.defineProperty(navigator, 'clipboard', {
			value: { writeText: async (text: string) => sessionStorage.setItem('copied', text) }
		});
	});
	await page.goto(path + '?utm_source=reader#redesigning-title');
	const actions = page.getByRole('group', { name: 'Article sharing' });
	const post = actions.getByRole('link', { name: /Share on X/ });
	const intent = new URL((await post.getAttribute('href')) ?? '');
	expect(intent.origin + intent.pathname).toBe('https://x.com/intent/tweet');
	expect(intent.searchParams.get('url')).toBe(canonical);
	expect(intent.searchParams.get('text')).toBe(title);
	await expect(post).toHaveAttribute('target', '_blank');
	await expect(actions.getByRole('link', { name: 'RSS feed' })).toHaveJSProperty(
		'pathname',
		'/rss.xml'
	);

	const copy = actions.getByRole('button', { name: 'Copy link' });
	await expect(copy).toBeEnabled();
	await copy.press('Enter');
	await expect(page.getByText('Article link copied.', { exact: true })).toBeAttached();
	expect(await page.evaluate(() => sessionStorage.getItem('copied'))).toBe(canonical);
});

test('a blocked clipboard leaves a selected link on narrow screens', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 640 });
	await page.addInitScript(() => {
		Object.defineProperty(navigator, 'clipboard', {
			value: {
				writeText: async () => {
					throw new DOMException('Clipboard blocked', 'NotAllowedError');
				}
			}
		});
	});
	await page.goto(path);
	const actions = page.getByRole('group', { name: 'Article sharing' });
	await page.evaluate(() => document.fonts.ready);
	const rows = await actions
		.locator('a, button')
		.evaluateAll((controls) =>
			controls.map((control) => Math.round(control.getBoundingClientRect().top))
		);
	expect(new Set(rows).size).toBe(1);
	await actions.getByRole('button', { name: 'Copy link' }).click();
	const manual = page.getByRole('textbox', { name: 'Copy this link manually' });
	await expect(manual).toBeFocused();
	await expect(manual).toHaveValue(canonical);
	await expect(manual).toHaveJSProperty('selectionStart', 0);
	await expect(manual).toHaveJSProperty('selectionEnd', canonical.length);
	expect(await manual.evaluate((field) => field.scrollWidth <= field.clientWidth)).toBe(true);
});
