import { defineEnvVars } from '@sveltejs/kit/env';

export const variables = defineEnvVars({
	GITHUB_REPOSITORY: { schema: (value) => value?.trim() }
});
