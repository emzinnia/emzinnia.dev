<script lang="ts">
	import { redesigningArticle } from '$lib/articles';
	import ArticleHead from '$lib/components/article/ArticleHead.svelte';
	import RedesigningArticle from './RedesigningArticle.svelte';
</script>

<ArticleHead article={redesigningArticle} />
<RedesigningArticle mode="page" />
