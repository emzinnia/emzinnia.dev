import { defineConfig, devices } from '@playwright/test';

// Set E2E_PORT when another project's server already holds the default port.
const devPort = Number(process.env.E2E_PORT ?? 5174);
const devHost = 'localhost';
const baseURL = `http://${devHost}:${devPort}`;

export default defineConfig({
	testDir: 'e2e',
	workers: process.env.CI ? 2 : undefined,
	use: {
		baseURL,
		...devices['Desktop Chrome']
	},
	webServer: {
		command: `npm run dev -- --host ${devHost} --port ${devPort} --strictPort`,
		url: baseURL,
		reuseExistingServer: !process.env.CI,
		timeout: 120_000
	}
});
