<script lang="ts">
	import { redesigningArticle } from '$lib/articles';
	import ArticleHead from '$lib/components/article/ArticleHead.svelte';
	import ArticleShare from '$lib/components/article/ArticleShare.svelte';
	import RedesigningArticle from './RedesigningArticle.svelte';
</script>

<ArticleHead article={redesigningArticle} />
<RedesigningArticle mode="page">
	<ArticleShare article={redesigningArticle} />
</RedesigningArticle>
