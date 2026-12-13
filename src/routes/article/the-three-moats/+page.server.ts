import { redirect } from '@sveltejs/kit';
import { resolve } from '$app/paths';
import type { PageServerLoad } from './$types';

// Keep old article links working while the essay is unpublished.
export const load: PageServerLoad = () => {
	redirect(307, resolve('/'));
};
