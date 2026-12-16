<script lang="ts">
	import { redesigningArticle, showArticleShareFooter } from '$lib/articles';
	import ArticleHead from '$lib/components/article/ArticleHead.svelte';
	import ArticleShare from '$lib/components/article/ArticleShare.svelte';
	import '$lib/components/article/reader.css';
	import RedesigningArticle from './RedesigningArticle.svelte';
</script>

<ArticleHead article={redesigningArticle} />
<RedesigningArticle mode="page">
	{#if showArticleShareFooter}
		<ArticleShare article={redesigningArticle} />
	{/if}
</RedesigningArticle>
