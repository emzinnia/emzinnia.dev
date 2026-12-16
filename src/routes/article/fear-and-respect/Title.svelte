<script lang="ts">
	import { onNavigate } from '$app/navigation';
	import { prefersReducedMotion } from 'svelte/motion';
	import { fearAndRespectArticle } from '$lib/articles';
	import '$lib/assets/fear-and-respect/cover.css';

	// The title is mounted on both the cover and the reading page.
	onNavigate(({ from, to, complete }) => {
		const path = fearAndRespectArticle.path;
		const opening = from?.route.id === '/' && to?.route.id === path;
		const closing = from?.route.id === path && to?.route.id === '/';
		if ((!opening && !closing) || !document.startViewTransition || prefersReducedMotion.current)
			return;

		return new Promise<void>((resume) => {
			const classes = document.documentElement.classList;
			classes.add('fear-transition');
			const transition = document.startViewTransition(async () => {
				resume();
				await complete;
			});
			const cleanup = () => classes.remove('fear-transition');
			void transition.finished.then(cleanup, cleanup);
		});
	});
</script>

<span class="fear-title">
	<span class="fear">Fear</span> <span class="ampersand">&amp;</span>
	<span class="respect">Respect</span>
</span>
