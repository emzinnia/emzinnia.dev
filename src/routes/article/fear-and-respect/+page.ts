import { redirect } from '@sveltejs/kit';
import { resolve } from '$app/paths';
import { showFearAndRespect } from '$lib/articles';
import type { PageLoad } from './$types';

export const prerender = true;

// Keep shared links working while the article is hidden.
export const load: PageLoad = () => {
	if (!showFearAndRespect) redirect(307, resolve('/'));
};
