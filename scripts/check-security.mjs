import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { preview } from 'vite';
import { publishedArticles } from '../src/lib/articles.ts';
import vercel from '../vercel.json' with { type: 'json' };

// Exercise both prerendered HTML (CSP meta tag) and server-rendered errors (CSP header).
function checkPage(html, headers, path) {
	const meta = html.match(/<meta http-equiv="content-security-policy" content="([^"]+)"/i);
	const policy = path.startsWith('/editor') ? headers.get('content-security-policy') : meta?.[1];
	assert.ok(policy, `Missing CSP on ${path}`);
	const directives = policy.split(/;\s*/);
	assert.ok(directives.includes("default-src 'self'"));
	for (const name of ['base-uri', 'object-src', 'frame-src', 'form-action', 'script-src-attr']) {
		assert.ok(directives.includes(`${name} 'none'`), `Missing ${name} restriction on ${path}`);
	}
	if (path.startsWith('/editor')) assert.ok(directives.includes("frame-ancestors 'none'"));

	const scripts = directives.find((rule) => rule.startsWith('script-src '));
	assert.ok(scripts, `Missing script policy on ${path}`);
	assert.match(scripts, /^script-src 'self'(?: '(?:sha256|nonce)-[A-Za-z0-9+/=]+')+$/);
	assert.doesNotMatch(policy, /\bscript-src-elem\b/);

	const tags = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)];
	assert.ok(tags.length, `Missing scripts on ${path}`);
	for (const [, attributes, script] of tags) {
		const nonce = attributes.match(/\bnonce="([^"]+)"/)?.[1];
		if (nonce && scripts.includes(`'nonce-${nonce}'`)) continue;
		const hash = 'sha256-' + createHash('sha256').update(script).digest('base64');
		assert.ok(scripts.includes(`'${hash}'`), `CSP on ${path} does not authorize ${hash}`);
	}
}

assert.equal(vercel.headers[0].source, '/(.*)');
const server = await preview({ preview: { host: '127.0.0.1', port: 0 } });
try {
	for (const path of [
		'/',
		...publishedArticles.map(({ path }) => path),
		'/editor',
		'/editor/visitor-counter',
		'/rss.xml',
		'/favicon.png'
	]) {
		const response = await fetch(new URL(path, server.resolvedUrls.local[0]), {
			headers: { accept: 'text/html' },
			redirect: 'error'
		});
		assert.equal(response.status, path.startsWith('/editor') ? 404 : 200, path);
		const { headers } = response;
		assert.equal(headers.get('x-frame-options'), 'DENY', path);
		assert.equal(headers.get('x-content-type-options'), 'nosniff', path);
		assert.equal(headers.get('referrer-policy'), 'same-origin', path);
		assert.equal(
			headers.get('permissions-policy'),
			'camera=(), microphone=(), geolocation=()',
			path
		);
		if (path === '/rss.xml') {
			assert.match(headers.get('content-type') ?? '', /^application\/rss\+xml\b/);
			await response.text();
		} else if (path === '/favicon.png') await response.arrayBuffer();
		else checkPage(await response.text(), headers, path);
		console.log(`Verified ${path} (${response.status})`);
	}
} finally {
	await server.close();
}
