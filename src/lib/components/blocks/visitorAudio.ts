import { get, writable } from 'svelte/store';
import type { visitorRush } from './visitorCounter';
import { ratchet, sampleRate, spin, theme } from './visitorScore';

const preference = 'emzinnia:visitor-sound';
const enabled = writable(true);
type Layer = 'music' | 'reels' | 'lever';
type Voice = { source: AudioBufferSourceNode; volume: GainNode };
const voices = new Map<Layer, Voice>();

// The editor can show three machines. Only the last one played owns the mixer.
let owner: string | undefined;
let context: AudioContext | undefined;
let idle: number;
let song: Float32Array | undefined;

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

function play(ctx: AudioContext, layer: Layer, samples: Float32Array) {
	const previous = voices.get(layer);
	if (previous) fade(previous);
	const source = ctx.createBufferSource();
	const volume = ctx.createGain();
	// Firefox can snapshot the audio as soon as the buffer is assigned.
	const buffer = ctx.createBuffer(1, samples.length, sampleRate);
	buffer.getChannelData(0).set(samples);
	source.buffer = buffer;
	source.connect(volume).connect(ctx.destination);
	voices.set(layer, { source, volume });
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
		if (ctx) play(ctx, 'lever', ratchet(tooth));
	},
	pull(id: string, rush: ReturnType<typeof visitorRush>, moving: boolean) {
		const ctx = start(id);
		if (!ctx) return;
		play(ctx, 'reels', spin(rush, moving));
		if (!voices.has('music')) play(ctx, 'music', (song ??= theme()));
	},
	stop
};
