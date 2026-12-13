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

test('Houston leaves its card before the achievement unlocks', async ({ page }) => {
	await page.goto('/');
	const trigger = page.getByTestId('houston-liftoff-trigger');
	await page.locator('[data-kind="houston"]').scrollIntoViewIfNeeded();
	await trigger.click();
	const countdown = page.getByTestId('houston-liftoff-countdown');
	await expect(countdown).toContainText('Mission control');
	expect(await unlocked(page)).toEqual([]);
	await expect(countdown).toContainText('Liftoff!', { timeout: 10000 });
	await expect(page.locator('canvas:popover-open')).toBeVisible();
	expect(await unlocked(page)).toEqual([]);
	await expect(countdown).toHaveCount(0);
	await expect(page.locator('canvas:popover-open')).toHaveCount(0);
	await expect.poll(() => unlocked(page)).toEqual(['houston-we-have-liftoff']);
});
