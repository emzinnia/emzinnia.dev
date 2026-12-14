import { afterEach, beforeEach, expect, it, vi } from 'vitest';

const repository = 'emzinnia/emzinnia.dev';
const sha = 'a'.repeat(40);
const date = '2026-06-01T12:00:00Z';
const commit = {
	sha,
	html_url: 'https://other.example/',
	commit: { author: { date, email: 'private@example.org' }, message: 'fix: first line\n\nBody' }
};

const upstream = vi.fn<typeof fetch>();
const log = vi.fn();
const env = vi.hoisted(() => ({ GITHUB_REPOSITORY: '', GITHUB_ACCESS_TOKEN: 'must-not-be-used' }));
vi.mock('$env/dynamic/private', () => ({ env }));

beforeEach(() => {
	vi.resetModules();
	vi.useFakeTimers();
	vi.stubGlobal('fetch', upstream);
	vi.spyOn(console, 'error').mockImplementation(log);
});

afterEach(() => {
	vi.restoreAllMocks();
	vi.resetAllMocks();
	vi.unstubAllGlobals();
	vi.useRealTimers();
});

async function handler(slug = '') {
	env.GITHUB_REPOSITORY = slug;
	return (await import('./+server')).GET;
}

it('only fetches public commits and constructs links on GitHub', async () => {
	const get = await handler();
	upstream.mockResolvedValue(Response.json([commit]));
	const response = await get();
	const [url, options] = upstream.mock.calls[0];
	expect(String(url)).toBe(`https://api.github.com/repos/${repository}/commits?per_page=24`);
	expect(options).toMatchObject({
		credentials: 'omit',
		redirect: 'error',
		signal: expect.any(AbortSignal)
	});
	expect(new Headers(options?.headers).has('authorization')).toBe(false);
	expect(response.headers.get('cache-control')).toContain('public');
	expect(await response.json()).toEqual({
		repository: {
			owner: 'emzinnia',
			name: 'emzinnia.dev',
			url: `https://github.com/${repository}`
		},
		commits: [
			{
				sha,
				shortSha: 'aaaaaaa',
				date,
				type: 'fix',
				message: 'first line',
				url: `https://github.com/${repository}/commit/${sha}`
			}
		],
		fetchedAt: expect.any(String)
	});
});

it.each(['owner/repo/extra', 'owner/..', 'owner/.', 'org/%2e', 'org/repo?q', 'org/repo#ref'])(
	'rejects invalid repository %s before requesting it',
	async (slug) => {
		const get = await handler(slug);
		expect((await get()).status).toBe(500);
		expect(upstream).not.toHaveBeenCalled();
	}
);

it('shares concurrent calls and retries after a bounded cooldown', async () => {
	const get = await handler('some-org/other_repo');
	upstream.mockResolvedValueOnce(new Response('private details', { status: 404 }));
	upstream.mockResolvedValueOnce(Response.json([]));
	const responses = await Promise.all([get(), get()]);
	for (const response of responses) {
		expect(response.status).toBe(500);
		expect(response.headers.get('cache-control')).toBe('no-store');
		expect(await response.json()).toEqual({ error: 'Failed to fetch GitHub changelog' });
	}
	expect(log.mock.calls.flat().join(' ')).not.toContain('private details');
	expect((await get()).status).toBe(500);
	expect(upstream).toHaveBeenCalledOnce();
	vi.advanceTimersByTime(90_000);
	const response = await get();
	expect((await response.json()).repository.url).toBe('https://github.com/some-org/other_repo');
	expect(upstream).toHaveBeenCalledTimes(2);
});

it.each([
	{ ...commit, sha: 'invalid' },
	{ ...commit, commit: { message: 'test', author: { date: 'invalid' } } },
	{ ...commit, commit: null }
])('fails closed on malformed commits', async (entry) => {
	const get = await handler();
	upstream.mockResolvedValue(Response.json([entry]));
	expect((await get()).status).toBe(500);
});

it('does not log or return raw transport errors', async () => {
	const get = await handler();
	upstream.mockRejectedValue(new Error('private details'));
	const response = await get();
	expect(response.status).toBe(500);
	expect(await response.text()).not.toContain('private details');
	expect(log.mock.calls.flat().join(' ')).not.toContain('private details');
});
