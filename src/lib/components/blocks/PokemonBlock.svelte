<script lang="ts">
	import { asset } from '$app/paths';
	import { achievementsStore } from '$lib/stores/achievementsStore.svelte';
	import { onDestroy } from 'svelte';
	import type { Attachment } from 'svelte/attachments';
	import { prefersReducedMotion } from 'svelte/motion';
	import { party } from '$lib/registry/party';
	import { cycleAbilities } from './abilityCycle';

	type Member = (typeof party)[number];
	let { class: className = '' }: { class?: string } = $props();
	let selected = $state.raw<Member>(party[0]);
	let ability = $derived<string>(selected.abilities[0]);
	let activeCry: HTMLAudioElement | undefined;

	const watchAbility: Attachment<HTMLElement> = (element) => {
		const { abilities } = selected;
		if (abilities.length === 1) return;
		const reducedMotion = prefersReducedMotion.current;
		let stop: (() => void) | undefined;
		let visible = false;
		function sync() {
			stop?.();
			if (visible && !document.hidden) {
				stop = cycleAbilities(abilities, (text) => (ability = text), reducedMotion);
			}
		}

		const observer = new IntersectionObserver(([entry]) => {
			visible = entry.isIntersecting;
			sync();
		});
		observer.observe(element);
		document.addEventListener('visibilitychange', sync);
		return () => {
			stop?.();
			observer.disconnect();
			document.removeEventListener('visibilitychange', sync);
		};
	};

	function spriteUrl(id: number) {
		return `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${id}.png`;
	}

	function activate(pokemon: Member, button: HTMLButtonElement) {
		selected = pokemon;
		const cry = button.querySelector('audio');
		if (!cry) return;

		activeCry?.pause();
		activeCry = cry;
		cry.currentTime = 0;
		void cry.play().catch(() => {});
		achievementsStore.unlock('pokemon-professor');
	}

	onDestroy(() => activeCry?.pause());
</script>

<div class={['pokemon-block', className]} role="group" aria-label="Pokémon team block">
	<div class="pokemon-block__title">
		<span class="pokemon-block__ball" aria-hidden="true"></span>
		<p>The Emma Dex</p>
		<div class="pokemon-block__index" aria-hidden="true">
			{#each party as member (member.id)}
				<span class={{ current: member.id === selected.id }}></span>
			{/each}
		</div>
	</div>

	<div class="pokemon-block__screen" aria-live="polite">
		<section class="pokemon-block__portrait-panel" aria-label="Selected Pokémon portrait">
			<div class="pokemon-block__portrait-slot">
				<img
					class="pokemon-block__portrait"
					src={spriteUrl(selected.id)}
					alt=""
					loading="lazy"
					aria-hidden="true"
				/>
			</div>
		</section>

		<section class="pokemon-block__info-panel" aria-label="Selected Pokémon details">
			<div class="pokemon-block__identity">
				<span>#{String(selected.id).padStart(3, '0')}</span>
				<h2>{selected.name}</h2>
			</div>

			<p class="pokemon-block__classification">{selected.genus}</p>

			<div class="pokemon-block__types" role="group" aria-label="Pokémon types">
				{#each selected.types as type (type)}
					<span data-type={type}>{type}</span>
				{/each}
			</div>

			<dl class="pokemon-block__stats">
				<div>
					<dt>Height</dt>
					<dd>{selected.heightMeters.toFixed(1)} m</dd>
				</div>
				<div>
					<dt>Weight</dt>
					<dd>{selected.weightKilograms.toFixed(1)} kg</dd>
				</div>
				<div>
					<dt>Base XP</dt>
					<dd>{selected.baseExperience}</dd>
				</div>
				<div>
					<dt>Ability</dt>
					<dd {@attach watchAbility}>
						<span aria-hidden="true">{ability}</span>
						<span class="sr-only">{selected.abilities.join(', ')}</span>
					</dd>
				</div>
			</dl>
		</section>

		<section class="pokemon-block__flavor-panel" aria-label="Pokédex description">
			<p>{selected.flavorText}</p>
		</section>
	</div>

	<div class="pokemon-block__team" role="group" aria-label="Pokémon team">
		{#each party as pokemon (pokemon.id)}
			<!-- Keyboard focus can reach the server-rendered team before handlers attach. -->
			<button
				{@attach (button) => {
					if (button === document.activeElement) selected = pokemon;
				}}
				type="button"
				class="pokemon-block__sprite-button"
				aria-pressed={selected.id === pokemon.id}
				aria-label={`Show ${pokemon.name} details`}
				onclick={(event) => activate(pokemon, event.currentTarget)}
				onfocus={() => (selected = pokemon)}
				onpointerenter={() => (selected = pokemon)}
			>
				<img
					class="pokemon-block__sprite"
					src={spriteUrl(pokemon.id)}
					alt=""
					loading="lazy"
					aria-hidden="true"
				/>
				<span>{pokemon.name}</span>
				<audio
					src={asset(`audio/pokemon-cries/${pokemon.id}.ogg`)}
					preload="none"
					aria-hidden="true"
				></audio>
			</button>
		{/each}
	</div>
</div>

<style>
	/* Pokémon DPPt by aztecwarrior28, CC BY-SA 3.0. See /fonts/license_pokemon-dppt.txt. */
	@font-face {
		font-family: 'Pokémon DPPt';
		src: url('/fonts/pokemon-dppt.woff2') format('woff2');
		font-display: swap;
	}

	/* Match the compact pixel type so the details don't wrap and enlarge the grid on first paint. */
	@font-face {
		font-family: 'Pokémon DPPt Fallback';
		font-display: swap;
		src: local('Arial'), local('Liberation Sans');
		size-adjust: 64%;
		ascent-override: 126.95%;
		descent-override: 29.3%;
		line-gap-override: 0%;
	}

	.pokemon-block {
		--case: #e94047;
		--rim: #862535;
		--edge: #24313e;
		--ink: #1b3140;
		--caption: #3c5662;
		--line: #9db4ba;
		--panel: #f7fcfc;
		--well: #dce8ea;
		--display: #a1e5e2;
		--grid: #50b6b87a;
		--target: #f4ffff75;
		--selection: #fff4c3;
		container-type: inline-size;
		isolation: isolate;
		display: grid;
		grid-template-rows: auto 1fr auto;
		min-width: 0;
		min-height: 27rem;
		gap: 0.5rem;
		overflow: hidden;
		border: 3px solid var(--edge);
		border-radius: 1.5rem;
		padding: 0 0.55rem 0.6rem;
		background-color: var(--case);
		box-shadow:
			inset 0 3px #ffffff50,
			inset 0 -4px var(--rim);
		color: var(--ink);
		font:
			1.5rem/1 'Pokémon DPPt',
			'Pokémon DPPt Fallback',
			var(--font-sans);
		font-synthesis: none;
	}

	:global(.dark) .pokemon-block {
		--case: #2a303e;
		--rim: #131620;
		--edge: #0c1220;
		--ink: #f0f9ff;
		--caption: #a9c8d8;
		--line: #40586a;
		--panel: #1b2534;
		--well: #334259;
		--display: #0d3845;
		--grid: #2cb6bd5e;
		--target: #59e4e938;
		--selection: #645331;
	}

	.pokemon-block__title {
		display: flex;
		align-items: center;
		gap: 0.65rem;
		padding: 0.58rem 0.4rem 0.14rem;
		color: white;
		text-shadow: 2px 2px var(--rim);
		font-size: 1.875rem;
	}

	.pokemon-block__ball {
		display: grid;
		place-items: center;
		width: 1.5rem;
		aspect-ratio: 1;
		background: linear-gradient(#ff5b55 42%, var(--edge) 42% 58%, #fff 58%);
		border: 2px solid var(--edge);
		border-radius: 50%;
	}

	.pokemon-block__ball::after {
		content: '';
		width: 0.65rem;
		aspect-ratio: 1;
		background: white;
		border: 2px solid var(--edge);
		border-radius: 50%;
	}

	.pokemon-block__index {
		display: flex;
		gap: 4px;
		margin-left: auto;
		padding: 5px 9px;
		border-radius: 3px;
		background: var(--edge);
		transform: skewX(-20deg);
	}

	.pokemon-block__index span {
		width: clamp(5px, 1.8cqw, 10px);
		height: 0.6rem;
		background: #617183;
	}

	.pokemon-block__index .current {
		background: #ffdc54;
	}

	.pokemon-block__screen {
		display: grid;
		grid-template-columns: minmax(0, 47fr) minmax(0, 53fr);
		grid-template-rows: 1fr auto;
		border: 3px solid var(--edge);
		border-radius: 0.45rem;
		overflow: hidden;
		background: var(--panel);
	}

	.pokemon-block__portrait-panel {
		position: relative;
		display: grid;
		place-items: center;
		overflow: hidden;
		background: var(--display);
		border-right: 2px solid var(--edge);
	}

	.pokemon-block__portrait-panel::before {
		content: '';
		position: absolute;
		inset: -24px;
		background-image:
			linear-gradient(to right, var(--grid) 1px, transparent 1px),
			linear-gradient(var(--grid) 1px, transparent 1px);
		background-size: 24px 24px;
		animation: dex-grid 10s linear infinite;
	}

	@keyframes dex-grid {
		to {
			transform: translate(24px, 24px);
		}
	}

	.pokemon-block__portrait-slot {
		position: relative;
		display: grid;
		place-items: center;
		width: min(98%, 14rem);
		aspect-ratio: 1;
	}

	.pokemon-block__portrait-slot::before,
	.pokemon-block__portrait-slot::after {
		content: '';
		position: absolute;
		width: 86%;
		aspect-ratio: 1;
		border: clamp(4px, 1.6cqw, 9px) solid var(--target);
		border-radius: 50%;
	}

	.pokemon-block__portrait-slot::after {
		width: 36%;
		box-shadow:
			-22cqw 0 0 -7cqw var(--target),
			22cqw 0 0 -7cqw var(--target);
	}

	.pokemon-block__portrait,
	.pokemon-block__sprite {
		position: relative;
		z-index: 1;
		image-rendering: pixelated;
		width: 100%;
		aspect-ratio: 1;
		object-fit: contain;
	}

	.pokemon-block__portrait {
		filter: drop-shadow(3px 5px 0 #14314045);
	}

	.pokemon-block__info-panel {
		display: grid;
		align-content: center;
		gap: 0.4rem;
		padding: 0.65rem clamp(0.4rem, 2.8cqw, 0.95rem);
		font-size: clamp(1.15rem, 5cqw, 1.5rem);
	}

	.pokemon-block__identity {
		display: flex;
		align-items: baseline;
		flex-wrap: wrap;
		gap: 0 0.55rem;
	}

	.pokemon-block__identity span,
	.pokemon-block__classification,
	.pokemon-block__stats dt {
		color: var(--caption);
	}

	.pokemon-block h2 {
		font: inherit;
		font-size: clamp(1.5rem, 7cqw, 2.25rem);
		text-shadow: 1px 2px var(--well);
	}

	.pokemon-block__types {
		display: flex;
		gap: 0.35rem;
		margin-block: 0.12rem 0.28rem;
	}

	.pokemon-block__types span {
		min-width: min(38%, 4.6rem);
		background: #66747e;
		box-shadow:
			inset 0 2px #ffffff60,
			inset 0 -2px #0004;
		border-radius: 4px;
		color: white;
		font-size: 0.91em;
		line-height: 1;
		padding: 0.1rem 0.3rem 0.2rem;
		text-align: center;
		text-transform: uppercase;
		text-shadow: 1px 1px #0009;
	}

	.pokemon-block__types [data-type='poison'] {
		background: #9b4aa5;
	}
	.pokemon-block__types [data-type='fighting'] {
		background: #be5037;
	}
	.pokemon-block__types [data-type='dark'] {
		background: #67544d;
	}
	.pokemon-block__types [data-type='bug'] {
		background: #708628;
	}
	.pokemon-block__types [data-type='flying'] {
		background: #697dbc;
	}
	.pokemon-block__types [data-type='rock'] {
		background: #94732a;
	}
	.pokemon-block__types [data-type='fairy'] {
		background: #c64c85;
	}

	.pokemon-block__stats div {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		flex-wrap: wrap;
		gap: 0 0.2rem;
		padding-block: 0.21rem;
		border-top: 1px dashed var(--line);
	}
	.pokemon-block__stats dd {
		margin-left: auto;
	}

	.pokemon-block__flavor-panel {
		grid-column: 1 / -1;
		display: grid;
		align-items: center;
		min-height: 4.1em;
		border-top: 2px solid var(--edge);
		background: var(--well);
		padding: 0.4rem 0.8rem;
		font-size: clamp(1.3rem, 5.15cqw, 1.55rem);
		line-height: 1.06;
	}

	.pokemon-block__team {
		--frame: 3px;
		--top-radius: 0.45rem;
		--bottom-radius: 0.9rem;
		--inner-top: calc(var(--top-radius) - var(--frame));
		--inner-bottom: calc(var(--bottom-radius) - var(--frame));
		display: grid;
		grid-template-columns: repeat(6, minmax(0, 1fr));
		gap: var(--frame);
		background: var(--edge);
		padding: var(--frame);
		border-radius: var(--top-radius) var(--top-radius) var(--bottom-radius) var(--bottom-radius);
	}

	.pokemon-block__sprite-button {
		display: grid;
		place-items: center;
		padding: 0.2rem 0 0.32rem;
		min-height: 44px;
		background: var(--well);
		cursor:
			url('/cursors/audio-speaker.svg') 16 16,
			pointer;
		font: inherit;
		font-size: clamp(1rem, 3.9cqw, 1.25rem);
	}

	.pokemon-block__sprite {
		width: min(100%, 3.25rem);
	}

	.pokemon-block__sprite-button:first-child {
		border-radius: var(--inner-top) 0 0 var(--inner-bottom);
	}

	.pokemon-block__sprite-button:last-child {
		border-radius: 0 var(--inner-top) var(--inner-bottom) 0;
	}

	.pokemon-block__sprite-button[aria-pressed='true'] {
		background: var(--selection);
		box-shadow: inset 0 0 0 3px #ffae2e;
	}

	.pokemon-block__sprite-button:focus-visible {
		outline: 3px solid var(--ink);
		outline-offset: -5px;
	}

	@container (max-width: 27rem) {
		.pokemon-block__sprite-button span {
			display: none;
		}
		.pokemon-block__sprite-button {
			padding: 0;
		}
		.pokemon-block__screen {
			grid-template-columns: 41% 59%;
		}
		.pokemon-block__portrait-slot {
			width: 112%;
			max-width: none;
		}
		.pokemon-block__flavor-panel {
			min-height: 5em;
		}
	}

	@container (max-width: 20rem) {
		.pokemon-block__team {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}
		.pokemon-block__sprite-button:first-child {
			border-bottom-left-radius: 0;
		}
		.pokemon-block__sprite-button:last-child {
			border-top-right-radius: 0;
		}
		.pokemon-block__sprite-button:nth-child(3) {
			border-top-right-radius: var(--inner-top);
		}
		.pokemon-block__sprite-button:nth-last-child(3) {
			border-bottom-left-radius: var(--inner-bottom);
		}
		.pokemon-block__sprite-button {
			display: flex;
			justify-content: center;
		}
		.pokemon-block__sprite {
			width: 2.6rem;
		}
		.pokemon-block__types {
			flex-wrap: wrap;
		}
		.pokemon-block__title {
			font-size: 1.5rem;
		}
		.pokemon-block__index {
			gap: 2px;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.pokemon-block__portrait-panel::before {
			animation: none;
		}
	}
</style>
