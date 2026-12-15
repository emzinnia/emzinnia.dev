import { get, writable } from 'svelte/store';
import jackpotUrl from '$lib/assets/visitor/jackpot.wav';
import type { visitorRush } from './visitorCounter';
import { credits, payoutTime, ratchet, sampleRate, spin } from './visitorEffects';

const preference = 'emzinnia:visitor-sound';
const enabled = writable(true);
type Layer = 'reels' | 'lever' | 'payout';
type Voice = { cue: string; source: AudioBufferSourceNode; volume: GainNode };
const voices = new Map<Layer, Voice>();

// The editor can show three machines. Only the last one played owns the mixer.
let owner: string | undefined;
let context: AudioContext | undefined;
let idle: number;
let jackpot: Promise<AudioBuffer | undefined> | undefined;
let pending: number | undefined;

async function loadJackpot(ctx: AudioContext) {
	try {
		const response = await fetch(jackpotUrl);
		if (!response.ok) throw new Error('Jackpot sound unavailable');
		return await ctx.decodeAudioData(await response.arrayBuffer());
	} catch {
		// Let the next full pull retry after an offline or failed download.
		jackpot = undefined;
	}
}

function cancelPending() {
	window.clearTimeout(pending);
	pending = undefined;
}

function fade(layer: Layer) {
	const voice = voices.get(layer);
	if (!voice) return;
	voices.delete(layer);
	const { source, volume } = voice;
	const now = source.context.currentTime;
	volume.gain.setTargetAtTime(0, now, 0.003);
	source.stop(now + 0.018);
}

function closeWhenIdle(delay: number) {
	window.clearTimeout(idle);
	idle = window.setTimeout(() => {
		if (!voices.size && pending === undefined && context) {
			void context.close().catch(() => {});
			context = undefined;
			owner = undefined;
		}
	}, delay);
}

function stop(id?: string) {
	if (!context || (id && owner !== id)) return;
	cancelPending();
	for (const layer of voices.keys()) fade(layer);
	closeWhenIdle(30);
}

function start(id: string) {
	if (!get(enabled) || document.hidden || typeof AudioContext === 'undefined') return;
	if (owner !== id) stop();
	try {
		context ??= new AudioContext({ latencyHint: 'interactive' });
	} catch {
		// A browser can deny audio output. The mechanical handle still works.
		return;
	}
	owner = id;
	window.clearTimeout(idle);
	// Touch browsers may grant playback on release rather than on pointer down.
	if (context.state !== 'running') void context.resume().catch(() => {});
	return context;
}

function makeBuffer(ctx: AudioContext, samples: Float32Array) {
	// Firefox can snapshot the audio as soon as the buffer is assigned.
	const buffer = ctx.createBuffer(1, samples.length, sampleRate);
	buffer.getChannelData(0).set(samples);
	return buffer;
}

function play(
	ctx: AudioContext,
	layer: Layer,
	cue: string,
	render: () => AudioBuffer,
	when?: number
) {
	const previous = voices.get(layer);
	// A rapid repeat can replay the active buffer. The source itself is single-use.
	const active = previous?.cue === cue ? previous.source.buffer : null;
	const source = ctx.createBufferSource();
	const volume = ctx.createGain();
	source.buffer = active ?? render();
	if (previous) fade(layer);
	source.connect(volume).connect(ctx.destination);
	voices.set(layer, { cue, source, volume });
	source.onended = () => {
		if (voices.get(layer)?.source !== source) return;
		voices.delete(layer);
		if (!voices.size) closeWhenIdle(600);
	};
	const startTime = when ?? ctx.currentTime;
	source.start(startTime);
	return startTime;
}

function payout(ctx: AudioContext, rush: ReturnType<typeof visitorRush>, when: number) {
	cancelPending();
	function countUp() {
		play(ctx, 'payout', 'credits:' + rush.turns, () => makeBuffer(ctx, credits(rush.turns)), when);
	}
	if (!rush.jackpot) return countUp();

	fade('payout');
	// Schedule on the audio clock. If the file misses its cue, count up once
	// instead. Allow a short load window when reduced motion skips the spin.
	const timeout = window.setTimeout(
		() => {
			pending = undefined;
			countUp();
		},
		Math.max(300, (when - ctx.currentTime) * 1000 - 30)
	);
	pending = timeout;
	jackpot ??= loadJackpot(ctx);
	void jackpot.then((buffer) => {
		// Another pull or mute can supersede this payout while we wait.
		if (pending !== timeout) return;
		cancelPending();
		if (buffer) play(ctx, 'payout', 'jackpot', () => buffer, when);
		else countUp();
	});
}

export const visitorSound = {
	subscribe: enabled.subscribe,
	init() {
		try {
			enabled.set(localStorage.getItem(preference) !== 'off');
		} catch {
			// The switch works for this page even if storage is unavailable.
		}
	},
	toggle(id: string) {
		const next = !get(enabled);
		enabled.set(next);
		if (next) visitorSound.click(id, 4);
		else stop();
		try {
			localStorage.setItem(preference, next ? 'on' : 'off');
		} catch {
			// Keep the in-memory setting.
		}
	},
	click(id: string, tooth: number) {
		const ctx = start(id);
		if (ctx) play(ctx, 'lever', String(tooth), () => makeBuffer(ctx, ratchet(tooth)));
	},
	pull(id: string, rush: ReturnType<typeof visitorRush>, moving: boolean) {
		const ctx = start(id);
		if (!ctx) return;
		let startTime = ctx.currentTime;
		if (moving) {
			const cue = `${rush.turns}/${rush.duration}`;
			startTime = play(ctx, 'reels', cue, () => makeBuffer(ctx, spin(rush)));
		} else {
			fade('reels');
		}
		payout(ctx, rush, startTime + payoutTime(rush, moving));
	},
	stop
};
