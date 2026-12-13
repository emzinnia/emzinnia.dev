<script lang="ts">
	import { asset } from '$app/paths';
	import { achievementsStore } from '$lib/stores/achievementsStore.svelte';
	import { onMount } from 'svelte';
	import { party } from '$lib/registry/party';

	type Pokemon = {
		id: number;
		name: string;
	};

	type PokemonDetails = (typeof party)[number];

	type PokemonApiResponse = {
		abilities: { ability: { name: string } }[];
		base_experience: number;
		height: number;
		id: number;
		name: string;
		types: { type: { name: string } }[];
		weight: number;
	};

	type PokemonSpeciesApiResponse = {
		flavor_text_entries: {
			flavor_text: string;
			language: { name: string };
			version: { name: string };
		}[];
		genera: {
			genus: string;
			language: { name: string };
		}[];
	};

	type Props = {
		class?: string;
		team?: Pokemon[];
	};

	const pokeApiBaseUrl = 'https://pokeapi.co/api/v2/pokemon';
	const pokeApiSpeciesBaseUrl = 'https://pokeapi.co/api/v2/pokemon-species';
	const preferredFlavorTextVersions = ['black', 'white', 'black-2', 'white-2'];
	const pokemonCryUrls: Partial<Record<number, string>> = {
		123: asset('/audio/pokemon-cries/123.ogg'),
		193: asset('/audio/pokemon-cries/193.ogg'),
		261: asset('/audio/pokemon-cries/261.ogg'),
		446: asset('/audio/pokemon-cries/446.ogg'),
		453: asset('/audio/pokemon-cries/453.ogg'),
		719: asset('/audio/pokemon-cries/719.ogg')
	};

	let { class: className = '', team = party }: Props = $props();

	const detailsCache = $state<Record<number, PokemonDetails>>(
		Object.fromEntries(party.map((member) => [member.id, member]))
	);
	let activeCry: HTMLAudioElement | null = null;
	let selectedPokemonId = $state<number | null>(null);
	let loadingId = $state<number | null>(null);
	let error = $state<string | null>(null);
	const activePokemonId = $derived(selectedPokemonId ?? team[0]?.id ?? null);

	const selectedPokemon = $derived(
		activePokemonId ? (team.find((pokemon) => pokemon.id === activePokemonId) ?? null) : null
	);

	const selectedDetails = $derived(
		activePokemonId ? (detailsCache[activePokemonId] ?? null) : null
	);

	function getPokemonSpriteUrl(id: number): string {
		return `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${id}.png`;
	}

	function formatPokemonName(name: string): string {
		return name
			.split(/[-\s]+/)
			.filter(Boolean)
			.map((part) => part.charAt(0).toUpperCase() + part.slice(1))
			.join(' ');
	}

	function formatPokemonHeight(heightMeters: number): string {
		return `${heightMeters.toFixed(1)} m`;
	}

	function formatPokemonWeight(weightKilograms: number): string {
		return `${weightKilograms.toFixed(1)} kg`;
	}

	function normalizeFlavorText(text: string): string {
		return text.replace(/\s+/g, ' ').replace(/\f/g, ' ').trim();
	}

	function getFlavorText(data: PokemonSpeciesApiResponse): string {
		const englishEntries = data.flavor_text_entries.filter((entry) => entry.language.name === 'en');
		const preferredEntry = englishEntries.find((entry) =>
			preferredFlavorTextVersions.includes(entry.version.name)
		);

		return normalizeFlavorText(preferredEntry?.flavor_text ?? englishEntries[0]?.flavor_text ?? '');
	}

	function getGenus(data: PokemonSpeciesApiResponse): string {
		return data.genera.find((entry) => entry.language.name === 'en')?.genus ?? 'Pokémon';
	}

	function playPokemonCry(button: HTMLButtonElement) {
		const cry = button.querySelector<HTMLAudioElement>('[data-pokemon-cry]');

		if (!cry) {
			return false;
		}

		activeCry?.pause();
		activeCry = cry;
		cry.currentTime = 0;
		void cry.play().catch(() => {});
		return true;
	}

	function rewardPokemonProfessorSticker() {
		achievementsStore.unlock('pokemon-professor', {
			animateIfPriorUnlocks: true
		});
	}

	async function fetchPokemonDetails(id: number): Promise<PokemonDetails> {
		const [response, speciesResponse] = await Promise.all([
			fetch(`${pokeApiBaseUrl}/${id}`),
			fetch(`${pokeApiSpeciesBaseUrl}/${id}`)
		]);

		if (!response.ok || !speciesResponse.ok) {
			throw new Error('Unable to load Pokédex info.');
		}

		const data: PokemonApiResponse = await response.json();
		const speciesData: PokemonSpeciesApiResponse = await speciesResponse.json();

		return {
			ability: formatPokemonName(data.abilities[0]?.ability.name ?? '—'),
			baseExperience: data.base_experience,
			flavorText: getFlavorText(speciesData),
			genus: getGenus(speciesData),
			heightMeters: data.height / 10,
			id: data.id,
			name: formatPokemonName(data.name),
			types: data.types.map((type) => type.type.name),
			weightKilograms: data.weight / 10
		};
	}

	async function selectPokemon(id: number) {
		selectedPokemonId = id;
		error = null;

		if (detailsCache[id] || loadingId === id) {
			return;
		}

		loadingId = id;

		try {
			detailsCache[id] = await fetchPokemonDetails(id);
		} catch (fetchError) {
			if (selectedPokemonId === id)
				error = fetchError instanceof Error ? fetchError.message : 'Unable to load Pokédex info.';
		} finally {
			if (loadingId === id) loadingId = null;
		}
	}

	function activatePokemon(id: number, button: HTMLButtonElement) {
		void selectPokemon(id);

		if (playPokemonCry(button)) {
			rewardPokemonProfessorSticker();
		}
	}

	onMount(() => {
		if (activePokemonId && !selectedDetails) void selectPokemon(activePokemonId);
		return () => activeCry?.pause();
	});
</script>

<div class={['pokemon-block', className]} role="group" aria-label="Pokémon team block">
	<div class="pokemon-block__title">
		<span class="pokemon-block__ball" aria-hidden="true"></span>
		<p>The Emma Dex</p>
		<div class="pokemon-block__index" aria-hidden="true">
			{#each team as member (member.id)}
				<span class={{ current: member.id === activePokemonId }}></span>
			{/each}
		</div>
	</div>

	{#if selectedPokemon}
		<div class="pokemon-block__screen" aria-live="polite">
			<section class="pokemon-block__portrait-panel" aria-label="Selected Pokémon portrait">
				<div class="pokemon-block__portrait-slot">
					<img
						class="pokemon-block__portrait pokemon-block__portrait--sprite"
						src={getPokemonSpriteUrl(selectedPokemon.id)}
						alt=""
						loading="lazy"
						aria-hidden="true"
					/>
				</div>
			</section>

			<section class="pokemon-block__info-panel" aria-label="Selected Pokémon details">
				<div class="pokemon-block__identity">
					<span>#{String(selectedPokemon.id).padStart(3, '0')}</span>
					<h2>{selectedDetails?.name ?? selectedPokemon.name}</h2>
				</div>

				{#if loadingId === selectedPokemon.id}
					<p class="pokemon-block__status">Loading Pokédex info...</p>
				{:else if error}
					<p class="pokemon-block__status">{error}</p>
				{:else if selectedDetails}
					<p class="pokemon-block__classification">{selectedDetails.genus}</p>

					<div class="pokemon-block__types" role="group" aria-label="Pokémon types">
						{#each selectedDetails.types as type (type)}
							<span data-type={type}>{type}</span>
						{/each}
					</div>

					<dl class="pokemon-block__stats">
						<div>
							<dt>Height</dt>
							<dd>{formatPokemonHeight(selectedDetails.heightMeters)}</dd>
						</div>
						<div>
							<dt>Weight</dt>
							<dd>{formatPokemonWeight(selectedDetails.weightKilograms)}</dd>
						</div>
						<div>
							<dt>Base XP</dt>
							<dd>{selectedDetails.baseExperience}</dd>
						</div>
						<div>
							<dt>Ability</dt>
							<dd>{selectedDetails.ability}</dd>
						</div>
					</dl>
				{:else}
					<p class="pokemon-block__status">Hover, focus, or tap a teammate for details.</p>
				{/if}
			</section>

			<section class="pokemon-block__flavor-panel" aria-label="Pokédex description">
				<p>
					{selectedDetails?.flavorText ||
						'Choose a teammate to open the regional Pokédex registration file.'}
				</p>
			</section>
		</div>
	{/if}

	<div class="pokemon-block__team" role="group" aria-label="Pokémon team">
		{#each team as pokemon (pokemon.id)}
			<!-- Keyboard focus can reach the server-rendered team before handlers attach. -->
			<button
				{@attach (button) => {
					if (button === document.activeElement) void selectPokemon(pokemon.id);
				}}
				type="button"
				class={[
					'pokemon-block__sprite-button',
					activePokemonId === pokemon.id && 'pokemon-block__sprite-button--selected'
				]}
				aria-pressed={activePokemonId === pokemon.id}
				aria-label={`Show ${pokemon.name} details`}
				onclick={(event) => activatePokemon(pokemon.id, event.currentTarget)}
				onfocus={() => selectPokemon(pokemon.id)}
				onpointerenter={() => selectPokemon(pokemon.id)}
			>
				<img
					class="pokemon-block__sprite"
					src={getPokemonSpriteUrl(pokemon.id)}
					alt=""
					loading="lazy"
					aria-hidden="true"
				/>
				<span>{pokemon.name}</span>
				{#if pokemonCryUrls[pokemon.id]}
					<audio data-pokemon-cry src={pokemonCryUrls[pokemon.id]} preload="none" aria-hidden="true"
					></audio>
				{/if}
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
		display: grid;
		grid-template-columns: repeat(6, minmax(0, 1fr));
		gap: 3px;
		background: var(--edge);
		border: 3px solid var(--edge);
		border-radius: 0.45rem 0.45rem 0.9rem 0.9rem;
		overflow: hidden;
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

	.pokemon-block__sprite-button--selected {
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
