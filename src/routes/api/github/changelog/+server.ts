import { getGitHubChangelog } from '$lib/server/github';

export const prerender = false;

export const GET = async () => {
	const changelog = await getGitHubChangelog();
	if (!changelog) {
		return Response.json(
			{ error: 'Failed to fetch GitHub changelog' },
			{ status: 500, headers: { 'cache-control': 'no-store' } }
		);
	}

	return Response.json(changelog, {
		headers: { 'cache-control': 'public, max-age=300, s-maxage=300, stale-while-revalidate=600' }
	});
};
