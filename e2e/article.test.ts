import { expect, test } from '@playwright/test';

const path = '/article/redesigning-article';
const canonical = 'https://www.emzinnia.dev' + path;
const title = 'Redesigning This Website, Again';

test.describe('article previews', () => {
	test.use({ javaScriptEnabled: false, userAgent: 'Twitterbot/1.0' });

	test('the initial HTML describes the article and a loadable large card', async ({ page }) => {
		await page.goto(path + '?utm_source=test');
		await expect(page.getByRole('heading', { name: title, level: 1 })).toBeVisible();
		await expect(page.locator('head link[rel="canonical"]')).toHaveAttribute('href', canonical);
		const meta = (key: string) =>
			page.locator(`head meta[name="${key}"], head meta[property="${key}"]`);
		await expect(meta('og:url')).toHaveAttribute('content', canonical);
		await expect(meta('og:type')).toHaveAttribute('content', 'article');
		await expect(meta('twitter:card')).toHaveAttribute('content', 'summary_large_image');
		const description = (await meta('description').getAttribute('content')) ?? '';
		expect(description).toBeTruthy();
		const image = 'https://www.emzinnia.dev/social/redesigning-article.jpg';
		for (const prefix of ['og', 'twitter']) {
			await expect(meta(prefix + ':title')).toHaveAttribute('content', title);
			await expect(meta(prefix + ':description')).toHaveAttribute('content', description);
			await expect(meta(prefix + ':image')).toHaveAttribute('content', image);
			await expect(meta(prefix + ':image:alt')).toHaveAttribute('content', /marble columns/);
		}

		const response = await page.goto(new URL(image).pathname);
		expect(response?.status()).toBe(200);
		expect(response?.headers()['content-type']).toContain('image/jpeg');
		await expect(page.locator('img')).toHaveJSProperty('naturalWidth', 1200);
		await expect(page.locator('img')).toHaveJSProperty('naturalHeight', 630);
	});
});
