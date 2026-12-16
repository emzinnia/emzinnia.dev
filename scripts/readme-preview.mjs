import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { chromium } from '@playwright/test';
import { preview } from 'vite';

// The aperture stops in the gap below the first article and the Seattle tile.
const viewport = { width: 1200, height: 734 };
const frame = await readFile(new URL('./readme-frame.svg', import.meta.url), 'base64');
const directory = new URL('../docs/images/', import.meta.url);

async function capture(browser, url, colorScheme) {
	const page = await browser.newPage({ viewport, colorScheme, reducedMotion: 'reduce' });
	try {
		const response = await page.goto(url);
		assert.equal(response?.status(), 200);
		await page.getByRole('heading', { level: 1 }).waitFor();
		await page
			.getByRole('button', { name: `Switch to ${colorScheme === 'dark' ? 'light' : 'dark'} mode` })
			.waitFor();
		await page.evaluate(async () => {
			await document.fonts.ready;
			const visible = Array.from(document.images).filter((image) => {
				const rect = image.getBoundingClientRect();
				return rect.width && rect.top < innerHeight && rect.bottom > 0;
			});
			await Promise.all(visible.map((image) => image.decode()));
		});
		return await page.screenshot({ animations: 'disabled', fullPage: false });
	} finally {
		await page.close();
	}
}

// Work in a blank tab so the frame never changes the site's viewport or styles.
async function mount(page, screenshot) {
	const encoded = await page.evaluate(
		async ({ frame, photo }) => {
			const border = new Image();
			const site = new Image();
			border.src = 'data:image/svg+xml;base64,' + frame;
			site.src = 'data:image/png;base64,' + photo;
			await Promise.all([border.decode(), site.decode()]);
			const canvas = document.createElement('canvas');
			canvas.width = border.width;
			canvas.height = border.height;
			const inset = (border.width - site.width) / 2;
			if (inset !== 68 || site.height + inset * 2 !== border.height) {
				throw new Error('The screenshot must fit the frame without scaling.');
			}
			const ctx = canvas.getContext('2d');
			ctx.drawImage(border, 0, 0);
			ctx.drawImage(site, inset, inset);
			return canvas.toDataURL('image/webp', 0.94);
		},
		{ frame, photo: screenshot.toString('base64') }
	);
	assert.match(encoded, /^data:image\/webp;base64,/);
	return Buffer.from(encoded.split(',')[1], 'base64');
}

const server = await preview({ preview: { host: '127.0.0.1', port: 0 } });
try {
	const browser = await chromium.launch();
	try {
		const mountPage = await browser.newPage();
		await mkdir(directory, { recursive: true });
		for (const theme of ['light', 'dark']) {
			const screenshot = await capture(browser, server.resolvedUrls.local[0], theme);
			const image = await mount(mountPage, screenshot);
			const name = `homepage-${theme}.webp`;
			await writeFile(new URL(name, directory), image);
			console.log(`${name} • ${viewport.width} × ${viewport.height} • ${image.length} bytes`);
		}
	} finally {
		await browser.close();
	}
} finally {
	await server.close();
}
