import { expect, test, type Page } from '@playwright/test';

function unlocked(page: Page) {
	return page.evaluate((): string[] => {
		const saved = localStorage.getItem('emzinnia:achievements');
		return saved ? JSON.parse(saved).unlocked : [];
	});
}

test('the third disco activation unlocks Boogie All Night Long', async ({ page }) => {
	await page.goto('/');
	const disco = page.getByRole('button', { name: 'Light up the disco ball' });
	await disco.click();
	await disco.click();
	await expect.poll(() => unlocked(page)).toEqual([]);
	await disco.press('Enter');
	await expect.poll(() => unlocked(page)).toEqual(['boogie-all-night-long']);
	await disco.click();
	await expect.poll(() => unlocked(page)).toEqual(['boogie-all-night-long']);
});
