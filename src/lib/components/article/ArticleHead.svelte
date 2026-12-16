<script lang="ts">
	import { publicUrl, type Article } from '$lib/articles';

	let { article }: { article: Article } = $props();
	const url = $derived(publicUrl(article.path));
	const image = $derived(publicUrl(article.image));
</script>

<svelte:head>
	<title>{article.title} | EMZINNIA</title>
	<meta name="description" content={article.description} />
	<link rel="canonical" href={url} />

	<meta property="og:type" content="article" />
	<meta property="og:site_name" content="EMZINNIA" />
	<meta property="og:url" content={url} />
	<meta property="og:title" content={article.title} />
	<meta property="og:description" content={article.description} />
	<meta property="article:published_time" content={article.published} />
	<meta property="og:image" content={image} />
	<meta property="og:image:width" content="1200" />
	<meta property="og:image:height" content="630" />
	<meta property="og:image:alt" content={article.imageAlt} />

	<meta name="twitter:card" content="summary_large_image" />
	<meta name="twitter:title" content={article.title} />
	<meta name="twitter:description" content={article.description} />
	<meta name="twitter:image" content={image} />
	<meta name="twitter:image:alt" content={article.imageAlt} />
</svelte:head>
