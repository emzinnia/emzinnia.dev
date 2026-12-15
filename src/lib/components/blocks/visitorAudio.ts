import { get, writable } from 'svelte/store';
import type { visitorRush } from './visitorCounter';
import { ratchet, sampleRate, spin } from './visitorEffects';

const preference = 'emzinnia:visitor-sound';
const enabled = writable(true);
type Layer = 'reels' | 'lever';
type Voice = { cue: string; source: AudioBufferSourceNode; volume: GainNode };
const voices = new Map<Layer, Voice>();

// The editor can show three machines. Only the last one played owns the mixer.
let owner: string | undefined;
let context: AudioContext | undefined;
let idle: number;

function fade({ source, volume }: Voice) {
	const now = source.context.currentTime;
	volume.gain.setTargetAtTime(0, now, 0.003);
	source.stop(now + 0.018);
}

function closeWhenIdle(delay: number) {
	window.clearTimeout(idle);
	idle = window.setTimeout(() => {
		if (!voices.size && context) {
			void context.close().catch(() => {});
			context = undefined;
			owner = undefined;
		}
	}, delay);
}

function stop(id?: string) {
	if (!context || (id && owner !== id)) return;
	for (const voice of voices.values()) fade(voice);
	voices.clear();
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

function play(ctx: AudioContext, layer: Layer, cue: string, render: () => Float32Array) {
	const previous = voices.get(layer);
	// A rapid repeat can replay the active buffer. The source itself is single-use.
	const active = previous?.cue === cue ? previous.source.buffer : null;
	const source = ctx.createBufferSource();
	const volume = ctx.createGain();
	source.buffer = active ?? makeBuffer(ctx, render());
	if (previous) fade(previous);
	source.connect(volume).connect(ctx.destination);
	voices.set(layer, { cue, source, volume });
	source.onended = () => {
		if (voices.get(layer)?.source !== source) return;
		voices.delete(layer);
		if (!voices.size) closeWhenIdle(600);
	};
	source.start();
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
		if (ctx) play(ctx, 'lever', String(tooth), () => ratchet(tooth));
	},
	pull(id: string, rush: ReturnType<typeof visitorRush>, moving: boolean) {
		const ctx = start(id);
		if (!ctx) return;
		const cue = `${rush.turns}/${moving ? rush.duration : 0}`;
		play(ctx, 'reels', cue, () => spin(rush, moving));
	},
	stop
};
