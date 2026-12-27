<script lang="ts">
	import { redesigningArticle, showArticleShareFooter } from '$lib/articles';
	import ArticleHead from '$lib/components/article/ArticleHead.svelte';
	import ArticleShare from '$lib/components/article/ArticleShare.svelte';
	import '$lib/components/article/reader.css';
	import ArticleBody from './ArticleBody.svelte';
	import RedesigningArticle from './RedesigningArticle.svelte';
</script>

<ArticleHead article={redesigningArticle} />
<RedesigningArticle mode="page">
	<ArticleBody>
		{#if showArticleShareFooter}
			<ArticleShare article={redesigningArticle} />
		{/if}
	</ArticleBody>
</RedesigningArticle>
