import { fileURLToPath } from 'node:url';
import devtoolsJson from 'vite-plugin-devtools-json';
import tailwindcss from '@tailwindcss/vite';
import adapter from '@sveltejs/adapter-vercel';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';
import { defineConfig } from 'vitest/config';
import { sveltekit } from '@sveltejs/kit/vite';
import type { PreviewServer, ViteDevServer } from 'vite';
import vercel from './vercel.json' with { type: 'json' };

// SvelteKit hashes its own bootstrap. The layout's pre-paint theme script needs its own hash.
const themeHash = 'sha256-ibxVQi38cWdYK/yg3iZcX4DaAnoV125lcPRdeDph8kw=';

// Prerendered pages bypass server hooks. Mirror the platform headers before Kit serves them.
function addLocalHeaders({ middlewares }: ViteDevServer | PreviewServer) {
	middlewares.use((_request, response, next) => {
		for (const { key, value } of vercel.headers[0].headers) response.setHeader(key, value);
		next();
	});
}

export default defineConfig({
	plugins: [
		{
			name: 'local-vercel-headers',
			configureServer: addLocalHeaders,
			configurePreviewServer: addLocalHeaders
		},
		tailwindcss(),
		sveltekit({
			adapter: adapter(),
			preprocess: vitePreprocess(),
			inlineStyleThreshold: 10 * 1024,
			csp: {
				directives: {
					'default-src': ['self'],
					'base-uri': ['none'],
					'object-src': ['none'],
					'frame-src': ['none'],
					'frame-ancestors': ['none'],
					'form-action': ['none'],
					'script-src': ['self', themeHash],
					'script-src-attr': ['none'],
					'style-src': ['self'],
					// The drawing palette and sticker positions use per-element CSS variables.
					'style-src-attr': ['unsafe-inline'],
					'font-src': ['self', 'data:'],
					'img-src': [
						'self',
						'data:',
						'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/',
						'https://img.shields.io/badge/github-badge-green'
					]
				}
			}
		}),
		devtoolsJson()
	],
	// Keep the client entry available if a dependency install removes Kit's generated $app/tsconfig.
	resolve: { alias: { $lib: fileURLToPath(new URL('./src/lib', import.meta.url)) } },
	assetsInclude: ['**/*.glb'],
	test: {
		expect: { requireAssertions: true },
		include: ['src/**/*.{test,spec}.{js,ts}']
	}
});
