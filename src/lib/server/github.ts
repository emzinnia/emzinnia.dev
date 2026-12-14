import { env } from '$env/dynamic/private';
import { parseCommitMessage } from '$lib/changelog/parseCommitMessage';
import type { ChangelogEntry, ChangelogResponse } from '$lib/types/changelog';

const DEFAULT_REPOSITORY = 'emzinnia/emzinnia.dev';
const CHANGELOG_COMMIT_LIMIT = 24;
const REPOSITORY = /^([a-z\d-]{1,39})\/([a-z\d._-]{1,100})$/i;

interface GitHubCommitResponse {
	commit: {
		author: { date: string };
		message: string;
	};
	sha: string;
}

function normalizeCommit(item: GitHubCommitResponse, repositoryUrl: string): ChangelogEntry {
	const { sha, commit } = item;
	if (
		typeof sha !== 'string' ||
		!/^([a-f\d]{40}|[a-f\d]{64})$/i.test(sha) ||
		typeof commit?.message !== 'string' ||
		typeof commit.author?.date !== 'string' ||
		!Number.isFinite(Date.parse(commit.author.date))
	) {
		throw new Error('Invalid commit data');
	}

	return {
		sha,
		shortSha: sha.slice(0, 7),
		...parseCommitMessage(commit.message),
		date: commit.author.date,
		url: `${repositoryUrl}/commit/${sha}`
	};
}

async function fetchChangelog(slug: string): Promise<ChangelogResponse | null> {
	const match = REPOSITORY.exec(slug);
	if (!match || match[2] === '.' || match[2] === '..') {
		console.error('[github-changelog] GITHUB_REPOSITORY must be in owner/repo format.');
		return null;
	}

	const [, owner, name] = match;
	const repository = { owner, name, url: `https://github.com/${slug}` };
	const url = new URL(`https://api.github.com/repos/${slug}/commits`);
	url.searchParams.set('per_page', String(CHANGELOG_COMMIT_LIMIT));

	// This response is public. Never grant it access to a private repository.
	const response = await fetch(url, {
		headers: {
			accept: 'application/vnd.github+json',
			'x-github-api-version': '2026-03-10'
		},
		credentials: 'omit',
		redirect: 'error',
		signal: AbortSignal.timeout(5_000),
		cache: 'no-store'
	});

	if (!response.ok) {
		console.error('[github-changelog] GitHub returned HTTP', response.status);
		return null;
	}

	const payload: unknown = await response.json();
	if (!Array.isArray(payload) || payload.length > CHANGELOG_COMMIT_LIMIT) return null;

	return {
		repository,
		commits: payload.map((item) => normalizeCommit(item, repository.url)),
		fetchedAt: new Date().toISOString()
	};
}

// Share one public request per instance, even on cache misses with different query strings.
let cached:
	| { slug: string; expires: number; result: Promise<ChangelogResponse | null> }
	| undefined;

export function getGitHubChangelog() {
	const slug = env.GITHUB_REPOSITORY?.trim() || DEFAULT_REPOSITORY;
	if (!cached || cached.slug !== slug || cached.expires <= Date.now()) {
		const result = fetchChangelog(slug).catch(() => {
			// Transport and JSON errors can contain raw upstream data.
			console.error('[github-changelog] Unable to load public commits.');
			return null;
		});
		cached = { slug, expires: Date.now() + 90_000, result };
	}
	return cached.result;
}
