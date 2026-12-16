<script lang="ts">
	import { fearAndRespectArticle, showArticleShareFooter } from '$lib/articles';
	import ArticleHead from '$lib/components/article/ArticleHead.svelte';
	import ArticleShare from '$lib/components/article/ArticleShare.svelte';
	import '$lib/components/article/reader.css';
	import Title from './Title.svelte';
</script>

<ArticleHead article={fearAndRespectArticle} />

<article class="article-page fear-binding" aria-labelledby="fear-and-respect-title">
	<div class="article-sheet fear-frame">
		<header class="article-header">
			<h1 id="fear-and-respect-title"><Title /></h1>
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
	.article-page {
		background-color: #431511;
		background-size: auto 100%;
		background-position:
			left max(-12vw, -12rem) center,
			right max(-9vw, -9rem) center;
	}

	.article-sheet {
		--foil-filter: brightness(0.65) saturate(1.65);
		--link-color: #79281c;
		--link-hover: #42110f;
		--frame-size: clamp(2.4rem, 9vw, 6.75rem);
		--frame-inset: clamp(0.45rem, 1.2vw, 1.15rem);
		color: #361b17;
		container-type: inline-size;
		box-shadow: 0 1rem 3rem #25050455;
	}

	.article-sheet::after {
		filter: brightness(0.68) saturate(1.55);
		opacity: 0.66;
	}

	@media (max-width: 42rem) {
		.article-page {
			background-size: 58% auto;
			background-position:
				left top,
				right top;
		}
	}

	h1 {
		font-size: min(15cqw, 6.6rem);
		line-height: 1;
		color: #5e1812;
	}

	header p {
		font: italic 500 clamp(0.85rem, 3.8cqw, 1.24rem)/1.45 var(--font-serif);
		color: var(--link-color);
		text-wrap: balance;
	}

	.article-body > p {
		text-wrap: pretty;
	}

	.article-body > p:first-child::first-letter {
		float: left;
		margin: 0.09em 0.085em 0 0;
		font:
			400 4em/0.77 'DM Serif Text',
			Georgia,
			serif;
		color: var(--link-color);
	}

	.closing {
		padding-inline: 0.3em;
		font: italic 500 1.23em/1.6 var(--font-serif);
		text-align: center;
		text-wrap: balance;
		color: var(--link-color);
	}

	.closing::before {
		content: '';
		display: block;
		width: 0.45em;
		aspect-ratio: 1;
		margin: 0.8em auto 1.25em;
		transform: rotate(45deg);
		background: #a3612c;
		box-shadow:
			-0.52em 0.52em 0 -0.1em currentColor,
			0.52em -0.52em 0 -0.1em currentColor;
	}
</style>
