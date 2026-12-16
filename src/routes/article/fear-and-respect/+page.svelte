<script lang="ts">
	import { fearAndRespectArticle, showArticleShareFooter } from '$lib/articles';
	import ArticleHead from '$lib/components/article/ArticleHead.svelte';
	import ArticleShare from '$lib/components/article/ArticleShare.svelte';
	import '$lib/components/article/reader.css';
	import Title from './Title.svelte';
</script>

<ArticleHead article={fearAndRespectArticle} />

<article class="article-page fear-binding" aria-labelledby="fear-and-respect-title">
	<div class="article-sheet">
		<header class="article-header">
			<h1 id="fear-and-respect-title"><Title reader /></h1>
			<p>and/or methods of respecting fear</p>
		</header>

		<div class="article-body">
			<p>
				There are two ways, as a leader, to get people to do what you want them to do: fear and
				respect.
			</p>
			<p>
				Fear is self-explanatory. Fear of failure, fear of layoffs, fear of bad reviews. Fear is not
				a universally bad thing (fear is a form of arousal and arousal tends to beckon action) and
				being able to wield it as a leader is important — teams deserve to know the gravity of their
				stakes. The only thing worse than fear in work is a negative outcome that could’ve been
				prevented with a drop of it.
			</p>
			<p>
				Fear is a thing that <em>has to be resolved</em>. It cannot be a permanent feature of highly
				functional teams, and an overdose of fear creates endless infighting and timidity.
			</p>
			<p>
				Some leaders weaponize fear, instilling fear for its own sake. Fearful employees work harder
				and produce good work, but they don’t work great. Fear will homogenize your team. It will
				homogenize the work itself, turning the rote into a necessity, and it will make teams deeply
				ineffective in the long-run.
			</p>
			<p>
				Respect as a leader requires being thoughtful about fear. Fear can motivate the right person
				to do transformative work. We often articulate great leaders as fearless, but I think this a
				fundamental misunderstanding of how fear functions. A lot of poor leaders will conflate fear
				with respect, and well-meaning but just as ineffective leaders believe the absence of
				instilling fear will earn them respect.
			</p>
			<p class="closing">
				It’s ultimately pretty simple: leaders earn respect when they empower others to resolve
				their own fears.
			</p>
			{#if showArticleShareFooter}
				<ArticleShare article={fearAndRespectArticle} />
			{/if}
		</div>
	</div>
</article>

<style>
	.article-sheet {
		--ampersand-filter: brightness(0.65) saturate(1.5);
		--link-color: #743a2e;
		--link-hover: #48231d;
		color: #32221f;
		background: #fcf7ef;
		container-type: inline-size;
		box-shadow: 0 0.5rem 2rem #230e0b29;
	}

	.article-sheet :global(.fear-tail) {
		/* Align the paper edge in the render with the outside of the 1px border. */
		top: min(3vw, 4rem);
		left: -1px;
		width: min(14.5vw, 14rem);
		transform: translateX(-62.5%);
		filter: drop-shadow(0 0.2rem 0.14rem #270c0959);
	}

	.article-sheet :global(.fear-angel) {
		top: min(11vw, 12rem);
		right: max(-11.25vw, -14rem);
		width: min(16.25vw, 18rem);
		transform: rotate(-8deg);
	}

	/* With no side margins, hang the artwork over the top corners of the sheet. */
	@media (max-width: 42rem) {
		.article-page {
			--crest: clamp(5.5rem, 25vw, 7.75rem);
			padding-top: calc(var(--crest) + 0.75rem);
		}

		.article-sheet {
			padding-top: calc(var(--crest) * 0.55 + 1rem);
		}

		.article-sheet :global(.fear-tail) {
			top: -1px;
			width: var(--crest);
			left: 5%;
			transform: translateY(-72%);
		}

		.article-sheet :global(.fear-angel) {
			top: calc(-0.49 * var(--crest));
			width: calc(1.5 * var(--crest));
			right: 2%;
			transform: rotate(6deg);
		}
	}

	h1 {
		font-size: min(11.6cqw, 5rem);
		line-height: 1;
		color: #47251f;
	}

	header p {
		font: italic 400 clamp(0.875rem, 3.7cqw, 1.125rem)/1.5 var(--font-serif);
		color: var(--link-color);
		text-wrap: balance;
	}

	.article-body > p {
		text-wrap: pretty;
	}

	.closing {
		font: italic 400 1.06em/1.7 var(--font-serif);
		color: #572b24;
	}
</style>
