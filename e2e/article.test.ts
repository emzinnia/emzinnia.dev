import { expect, test, type Page } from '@playwright/test';
import { showArticleShareFooter, showFearAndRespect } from '../src/lib/articles';

const articles = [
	{
		slug: 'redesigning-article',
		title: 'Redesigning This Website, Again',
		anchor: 'redesigning-title',
		alt: /marble columns/,
		published: '2026-12-13T11:20:01Z'
	},
	{
		slug: 'fear-and-respect',
		title: 'Fear & Respect',
		anchor: 'fear-and-respect-title',
		alt: /copper ampersand.*devil’s tail.*wings.*gold halo/,
		published: '2026-12-16T10:07:24Z'
	}
].filter(({ slug }) => showFearAndRespect || slug !== 'fear-and-respect');

for (const { slug, title, anchor, alt } of articles) {
	const path = '/article/' + slug;
	const canonical = 'https://www.emzinnia.dev' + path;
	const image = 'https://www.emzinnia.dev/social/' + slug + '.jpg';

	test.describe(`${title} previews`, () => {
		test.use({ javaScriptEnabled: false, userAgent: 'Twitterbot/1.0' });

		test('the initial HTML describes the article and its large card', async ({ page }) => {
			await page.goto(path + '?utm_source=test');
			await expect(page.getByRole('heading', { name: title, level: 1 })).toBeVisible();
			if (showArticleShareFooter) {
				await expect(page.getByRole('button', { name: 'Copy link' })).toBeDisabled();
			} else {
				await expect(page.locator('.article-body footer')).toHaveCount(0);
			}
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
				await expect(meta(prefix + ':image:alt')).toHaveAttribute('content', alt);
			}
		});
	});

	test(`${title} has a 1200 × 630 social card`, async ({ page }) => {
		const response = await page.goto(new URL(image).pathname);
		expect(response?.status()).toBe(200);
		expect(response?.headers()['content-type']).toContain('image/jpeg');
		await expect(page.locator('img')).toHaveJSProperty('naturalWidth', 1200);
		await expect(page.locator('img')).toHaveJSProperty('naturalHeight', 630);
	});

	if (!showArticleShareFooter) {
		test(`${title} ends with its closing paragraph and no sharing controls`, async ({ page }) => {
			await page.goto(path);
			await expect(page.locator('.article-body > p:last-child')).toBeVisible();
			await expect(page.getByRole('group', { name: 'Article sharing' })).toHaveCount(0);
		});
		continue;
	}

	test(`sharing ${title} uses the public permalink without tracking or fragment data`, async ({
		page
	}) => {
		// Capture the clipboard write without changing the system clipboard.
		await page.addInitScript(() => {
			Object.defineProperty(navigator, 'clipboard', {
				value: { writeText: async (text: string) => sessionStorage.setItem('copied', text) }
			});
		});
		await page.goto(path + '?utm_source=reader#' + anchor);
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

	test(`${title} leaves a selected link on narrow screens when copying is blocked`, async ({
		page
	}) => {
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
}

test('readers can discover a valid RSS feed of published articles', async ({ page }) => {
	const feed = 'https://www.emzinnia.dev/rss.xml';
	for (const url of ['/', ...articles.map(({ slug }) => '/article/' + slug)]) {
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
		return {
			error: doc.querySelector('parsererror')?.textContent,
			self: channel
				?.getElementsByTagNameNS('http://www.w3.org/2005/Atom', 'link')[0]
				?.getAttribute('href'),
			items: Array.from(doc.querySelectorAll('item'), (item) => ({
				title: item.querySelector('title')?.textContent,
				link: item.querySelector('link')?.textContent,
				guid: item.querySelector('guid')?.textContent,
				date: item.querySelector('pubDate')?.textContent,
				image: item
					.getElementsByTagNameNS('http://search.yahoo.com/mrss/', 'content')[0]
					?.getAttribute('url')
			}))
		};
	}, xml);
	expect(parsed.error).toBeUndefined();
	expect(parsed.self).toBe(feed);
	for (const { slug, title, published } of articles) {
		const item = parsed.items.find((entry) => entry.title === title);
		const url = 'https://www.emzinnia.dev/article/' + slug;
		expect(item?.link).toBe(url);
		expect(item?.guid).toBe(url);
		expect(Date.parse(item?.date ?? '')).toBe(Date.parse(published));
		expect(item?.image).toBe('https://www.emzinnia.dev/social/' + slug + '.jpg');
	}
	const dates = parsed.items.map((item) => Date.parse(item.date ?? ''));
	expect(dates).toEqual([...dates].sort((a, b) => b - a));
});

test('hidden Fear & Respect stays off the homepage and RSS and redirects home', async ({
	page
}) => {
	test.skip(showFearAndRespect, 'Fear & Respect is published');
	await page.goto('/article/fear-and-respect');
	await expect(page).toHaveURL('/');
	await expect(page.locator('[data-kind="visitor-counter"]')).toBeVisible();
	await expect(page.locator('[data-kind="fear-and-respect"]')).toHaveCount(0);
	const feed = await page.request.get('/rss.xml');
	expect(await feed.text()).not.toContain('fear-and-respect');
});

test('Fear & Respect spans one column and two rows beside the counter and stacks on phones', async ({
	page
}) => {
	test.skip(!showFearAndRespect, 'Fear & Respect is hidden');
	await page.goto('/');
	const card = page.getByRole('link', { name: 'Fear & Respect Read article' });
	const counter = page.locator('[data-kind="visitor-counter"]');
	await expect(card).toHaveJSProperty('pathname', '/article/fear-and-respect');
	await page.evaluate(() => document.fonts.ready);

	for (const width of [1440, 992, 991, 768, 576, 575, 390, 320]) {
		await page.setViewportSize({ width, height: 800 });
		const cover = await card.boundingBox();
		const visitors = await counter.boundingBox();
		const button = await card.getByText('Read article').boundingBox();
		if (!cover || !visitors || !button) throw new Error('Missing final row content');

		expect(button.width).toBeCloseTo(cover.width, 0);
		expect(button.height).toBeCloseTo(cover.height / 4, 0);
		expect(button.y + button.height).toBeCloseTo(cover.y + cover.height, 0);
		const tail = await card.locator('.fear-tail').boundingBox();
		const wings = await card.locator('.fear-wings').boundingBox();
		const halo = await card.locator('.fear-halo').boundingBox();
		const fear = await card.locator('.fear').boundingBox();
		if (!tail || !wings || !halo || !fear) throw new Error('Missing cover artwork');
		// Rotating each cutout leaves transparent corners around its silhouette.
		const middle = cover.x + cover.width / 2;
		expect(tail.x + tail.width / 2).toBeLessThan(middle);
		expect(wings.x + wings.width / 2).toBeGreaterThan(middle);
		expect(halo.y).toBeGreaterThan(fear.y + fear.height);
		expect(halo.y).toBeLessThan(wings.y);
		expect(tail.x).toBeGreaterThanOrEqual(cover.x);
		expect(wings.x + wings.width).toBeLessThanOrEqual(cover.x + cover.width);
		expect(cover.height).toBeGreaterThan(cover.width);
		if (width >= 576) {
			expect(cover.y).toBe(visitors.y);
			expect(cover.height).toBe(visitors.height);
			const gap = visitors.x - (cover.x + cover.width);
			expect(gap).toBeGreaterThan(0);
			const columns = width >= 992 ? 3 : 1;
			expect(visitors.width + gap).toBeCloseTo(columns * (cover.width + gap), 0);
			await expect(page.locator('[data-kind="fear-and-respect"]')).toHaveCSS(
				'grid-row-start',
				'span 2'
			);
		} else {
			expect(cover.width).toBeCloseTo(visitors.width, 0);
			expect(cover.x).toBe(visitors.x);
			expect(cover.y + cover.height).toBeLessThan(visitors.y);
		}
		expect(
			await card.evaluate(
				(link) => link.scrollWidth <= link.clientWidth && link.scrollHeight <= link.clientHeight
			)
		).toBe(true);
	}
});

test('the Fear & Respect tail wraps the sheet without covering the text', async ({ page }) => {
	test.skip(!showFearAndRespect, 'Fear & Respect is hidden');
	await page.goto('/article/fear-and-respect');
	await page.evaluate(async () => {
		await document.fonts.ready;
		await Promise.all(
			Array.from(document.querySelectorAll<HTMLImageElement>('.fear-binding img'), (img) =>
				img.decode()
			)
		);
	});
	for (const width of [1920, 1440, 992, 800, 673, 672, 390, 320]) {
		await page.setViewportSize({ width, height: 800 });
		const sheet = await page.locator('.article-sheet').boundingBox();
		const image = page.locator('.fear-tail');
		const desktop = width > 672;
		await expect(image).toHaveJSProperty('naturalHeight', desktop ? 1044 : 800);
		const tail = await image.boundingBox();
		const wings = await page.locator('.fear-wings').boundingBox();
		const halo = await page.locator('.fear-halo').boundingBox();
		const title = await page.locator('.fear-title').boundingBox();
		const body = await page.locator('.article-body').boundingBox();
		if (!sheet || !tail || !wings || !halo || !title || !body)
			throw new Error('Missing article content');
		expect(tail.x).toBeGreaterThanOrEqual(0);
		expect(wings.x + wings.width).toBeLessThanOrEqual(width);
		expect(halo.y).toBeLessThan(wings.y);
		// The back of each loop disappears at the edge of the paper in the render.
		if (desktop) {
			expect(tail.x + tail.width * 0.625).toBeCloseTo(sheet.x, 0);
			expect(tail.x + tail.width).toBeLessThan(body.x);
			expect(wings.x).toBeGreaterThan(body.x + body.width);
		} else {
			expect(tail.y + tail.height * 0.72).toBeCloseTo(sheet.y, 0);
			expect(tail.y + tail.height).toBeLessThan(title.y);
			expect(wings.y + wings.height).toBeLessThan(title.y);
		}
	}
});

async function watchPaperMotion(page: Page) {
	// The cover works before hydration, but only client-side navigation runs the transition.
	await expect(page.getByRole('button', { name: 'Light up the disco ball' })).toBeEnabled();
	await page.evaluate(() => {
		document.addEventListener('animationstart', (event) => {
			if (event.animationName === 'fear-land' || event.animationName === 'fear-unwind')
				sessionStorage.setItem(event.animationName, location.pathname);
			if (event.animationName !== 'fear-lift') return;
			const cover = document.querySelector('.fear-binding');
			const binding = cover && getComputedStyle(cover).viewTransitionName;
			const artwork = Array.from(
				document.querySelectorAll('.fear-binding img'),
				(image) => getComputedStyle(image).viewTransitionName
			);
			sessionStorage.setItem(
				'paper-motion',
				JSON.stringify({ path: location.pathname, binding, artwork })
			);
		});
	});
	return () => page.evaluate(() => JSON.parse(sessionStorage.getItem('paper-motion') ?? 'null'));
}

test('the Fear & Respect cover opens from the keyboard without motion when reduced', async ({
	page
}) => {
	test.skip(!showFearAndRespect, 'Fear & Respect is hidden');
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.goto('/');
	const motion = await watchPaperMotion(page);
	await page.getByRole('link', { name: 'Fear & Respect Read article' }).press('Enter');
	await expect(page).toHaveURL(/\/article\/fear-and-respect$/);
	const article = page.getByRole('article', { name: 'Fear & Respect' });
	await expect(article.getByRole('heading', { level: 1 })).toHaveText('Fear & Respect');
	await expect(article.getByText('and/or methods of respecting fear')).toBeVisible();
	await expect(article.locator('.article-body > p')).toHaveCount(6);
	await expect(article.locator('em')).toHaveText('has to be resolved');
	await expect(article).toContainText(
		'leaders earn respect when they empower others to resolve their own fears.'
	);
	await expect(article.getByRole('group', { name: 'Article sharing' })).toHaveCount(
		showArticleShareFooter ? 1 : 0
	);
	await page.goBack();
	await expect(page.getByRole('link', { name: 'Fear & Respect Read article' })).toBeInViewport();
	expect(await motion()).toBeNull();
});

for (const [exit, from, width] of [
	['Back', 'heading', 1280],
	['Home', 'heading', 390],
	['Back', 'end', 390],
	['Home', 'end', 1280]
] as const) {
	test(`Fear & Respect returns to its cover via ${exit} from the ${from}`, async ({ page }) => {
		test.skip(!showFearAndRespect, 'Fear & Respect is hidden');
		await page.emulateMedia({ reducedMotion: 'no-preference' });
		await page.setViewportSize({ width, height: 800 });
		await page.goto('/');
		test.skip(
			!(await page.evaluate(() => 'startViewTransition' in document)),
			'Browser does not support view transitions'
		);
		const motion = await watchPaperMotion(page);
		const binding = 'fear-binding';
		const artwork = ['fear-tail', 'fear-wings', 'fear-halo'];
		const active = /fear-(transition|transfer|return|unwind)/;
		const card = page.getByRole('link', { name: 'Fear & Respect Read article' });
		await card.getByText('Read article').scrollIntoViewIfNeeded();
		const scroll = await page.evaluate(() => window.scrollY);
		await card.getByText('Read article').click();
		await expect.poll(motion).toEqual({ path: '/article/fear-and-respect', binding, artwork });
		await expect(page.locator('html')).not.toHaveClass(active);
		if (from === 'end') await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
		if (exit === 'Back') await page.goBack();
		else await page.getByRole('link', { name: 'Home', exact: true }).click();
		await expect.poll(motion).toEqual({ path: '/', binding, artwork });
		await expect(page.locator('html')).not.toHaveClass(active);
		await expect(card.locator('.fear-wings')).toBeInViewport();
		const [landed, unwound] = await page.evaluate(() =>
			['fear-land', 'fear-unwind'].map((key) => sessionStorage.getItem(key) === '/')
		);
		expect(landed).toBe(from === 'end');
		expect(unwound).toBe(width > 672 && from === 'heading');
		if (exit === 'Back') expect(await page.evaluate(() => window.scrollY)).toBe(scroll);
	});
}
