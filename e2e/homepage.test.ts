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

test('the default team works without a PokéAPI connection', async ({ page }) => {
	const requests: string[] = [];
	await page.route('https://pokeapi.co/**', (route) => {
		requests.push(route.request().url());
		return route.abort();
	});
	await page.goto('/');
	const details = page.getByRole('region', { name: 'Selected Pokémon details' });
	await expect(details).toContainText('Toxic Mouth Pokémon');
	await page.getByRole('button', { name: 'Show Yanma details' }).focus();
	await expect(details).toContainText('Clear Wing Pokémon');
	await expect(details).toContainText('Speed Boost');
	expect(requests).toEqual([]);
});

async function beforeScriptsLoad(page: Page, interact: () => Promise<void>) {
	let resume!: () => void;
	const scripts = new Promise<void>((resolve) => {
		resume = resolve;
	});
	await page.route('**/*', async (route) => {
		if (route.request().resourceType() === 'script') await scripts;
		await route.continue();
	});

	try {
		await page.goto('/', { waitUntil: 'commit' });
		await interact();
	} finally {
		resume();
	}
}

test('an early Seattle click opens the map and survives page startup', async ({ page }) => {
	const expand = page.getByRole('button', { name: 'Expand Seattle, WA' });
	const collapse = page.getByRole('button', { name: 'Collapse Seattle, WA' });
	const map = page.getByRole('img', { name: /Map of central Seattle/ });

	await beforeScriptsLoad(page, async () => {
		await expand.click();
		await expect(map).toBeVisible();
		await map.evaluate((image: HTMLImageElement) => image.decode());
	});

	await expect(collapse).toHaveAttribute('aria-expanded', 'true');
	await expect(map).toHaveCSS('opacity', '0.81');
	await page.keyboard.press('Escape');
	await expect(expand).toHaveAttribute('aria-expanded', 'false');
	await expand.click();
	await expect(collapse).toBeVisible();
	await expect(map).toHaveCSS('opacity', '0.81');
});

test('keyboard selection survives a slow JavaScript load', async ({ page }) => {
	const yanma = page.getByRole('button', { name: 'Show Yanma details' });
	await beforeScriptsLoad(page, async () => {
		await yanma.focus();
		await expect(yanma).toBeFocused();
	});

	await expect(yanma).toHaveAttribute('aria-pressed', 'true');
	await expect(yanma).toBeFocused();
	await expect(page.getByRole('region', { name: 'Selected Pokémon details' })).toContainText(
		'Clear Wing Pokémon'
	);
});

test('reduced motion opens the article without a roll', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.goto('/');
	await page.getByRole('link', { name: 'Redesigning This Website, Again Read article' }).click();
	await expect(
		page.getByRole('heading', { name: 'Redesigning This Website, Again' })
	).toBeVisible();
	await expect(page.locator('article canvas')).toHaveCount(0);
	expect(
		await page.evaluate(() =>
			document
				.getAnimations()
				.some(
					(animation) =>
						animation instanceof CSSAnimation && animation.animationName.includes('roll-forward')
				)
		)
	).toBe(false);
});

test('a claimed article achievement persists in the homepage dialog', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.goto('/article/redesigning-article');
	const claim = page.getByRole('button', { name: 'this achievement.' });
	// The prerendered button is clickable before the page hydrates.
	await expect(async () => {
		if (await claim.isEnabled()) await claim.click();
		await expect(claim).toBeDisabled({ timeout: 250 });
	}).toPass();
	await page.reload();
	await expect(claim).toBeDisabled();
	await page.getByRole('link', { name: 'Home', exact: true }).click();
	await page.getByRole('button', { name: 'Claim My Achievement' }).click();
	const dialog = page.getByRole('dialog', { name: 'Achievements' });
	const achievements = dialog.getByRole('listitem');
	const earned = achievements.filter({
		has: page.getByRole('img', { name: 'Unlocked', exact: true })
	});
	const locked = achievements.filter({
		has: page.getByRole('img', { name: 'Locked', exact: true })
	});
	await expect(earned.getByText('Read The First Article', { exact: true })).toBeVisible();
	await expect(locked.getByText('Boogie All Night Long', { exact: true })).toBeVisible();
	await expect(dialog).toContainText(/2 of \d+ unlocked/);
	await page.keyboard.press('Escape');
	await expect(dialog).not.toBeVisible();
	await page.getByRole('button', { name: 'View My Achievements' }).click();
	await expect(dialog).toBeVisible();
	await dialog.getByRole('button', { name: 'Close achievements dialog' }).click();
	await expect(dialog).not.toBeVisible();
});

test('achievements still unlock when the browser refuses to save them', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.addInitScript(() => {
		Storage.prototype.setItem = () => {
			throw new DOMException('Storage is full', 'QuotaExceededError');
		};
	});
	await page.goto('/');
	// This button is only enabled once the page can respond to clicks.
	await expect(page.getByRole('button', { name: 'Light up the disco ball' })).toBeEnabled();
	await page.getByRole('button', { name: 'Claim My Achievement' }).click();
	await expect(page.getByRole('dialog', { name: 'Achievements' })).toContainText(
		/1 of \d+ unlocked/
	);
});

test('an unknown saved achievement does not discard the others', async ({ page }) => {
	await page.addInitScript(() => {
		localStorage.setItem(
			'emzinnia:achievements',
			JSON.stringify({ version: 1, unlocked: ['achievement-unlocker', 'retired-achievement'] })
		);
	});
	await page.goto('/');
	await page.getByRole('button', { name: 'View My Achievements' }).click();
	await expect(page.getByRole('dialog', { name: 'Achievements' })).toContainText(
		/1 of \d+ unlocked/
	);
});

test('the dev editor remembers hidden blocks and restores them', async ({ page }) => {
	await page.goto('/editor');
	const disco = page.getByRole('listitem').filter({ hasText: 'Disco' }).getByRole('checkbox');
	await disco.uncheck();
	await expect(disco).not.toBeChecked();
	await page.getByRole('link', { name: 'Home', exact: true }).click();
	await expect(page.getByRole('region', { name: 'Homepage highlights' })).toBeVisible();
	await expect(page.getByRole('button', { name: 'Light up the disco ball' })).toHaveCount(0);
	await page.goto('/editor');
	await expect(disco).not.toBeChecked();
	await disco.check();
	await page.getByRole('link', { name: 'Home', exact: true }).click();
	await expect(page.getByRole('button', { name: 'Light up the disco ball' })).toBeVisible();
});

test('a sticker survives a reload and returns to the tray when cleared', async ({ page }) => {
	await page.goto('/');
	await page.locator('[data-kind="sticker"]').scrollIntoViewIfNeeded();
	const tray = page.getByRole('group', { name: 'Sticker tray' });
	const sticker = tray.getByRole('button', { name: 'Place The Hurricane sticker 1x' });
	await sticker.press('Enter');
	const placed = page.getByRole('button', { name: 'Move The Hurricane sticker', exact: true });
	await expect(placed).toBeVisible();
	await expect(sticker).toHaveCount(0);
	await page.reload();
	await expect(placed).toBeVisible();
	await page.getByRole('button', { name: 'Clear stickers' }).click();
	await expect(placed).toHaveCount(0);
	await expect(sticker).toBeVisible();
});

test('the theme follows the system until the reader chooses a preference', async ({ page }) => {
	await page.emulateMedia({ colorScheme: 'light' });
	await page.goto('/');
	const toDark = page.getByRole('button', { name: 'Switch to dark mode' });
	const toLight = page.getByRole('button', { name: 'Switch to light mode' });
	await expect(toDark).toBeVisible();
	await page.emulateMedia({ colorScheme: 'dark' });
	await expect(toLight).toBeVisible();
	await toLight.click();
	await page.emulateMedia({ colorScheme: 'light' });
	await page.emulateMedia({ colorScheme: 'dark' });
	await expect(toDark).toBeVisible();
	await page.reload();
	await expect(page.locator('html')).not.toHaveClass(/dark/);
	await expect(toDark).toBeVisible();
});
