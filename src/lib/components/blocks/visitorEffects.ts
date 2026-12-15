import { reelLagMs, type visitorRush } from './visitorCounter';

export const sampleRate = 24_000;

// Render each pull into one short buffer. The impacts stay in time even when
// the browser drops a frame, and a new pull can cancel the whole payout.
function clip(seconds: number) {
	const samples = new Float32Array(Math.round(seconds * sampleRate));
	let seed = 137;
	function random() {
		seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
		return seed / 2 ** 32;
	}

	// A contact excites several short-lived resonances. Zero Hz is the noisy
	// edge of the impact, before the materials ring.
	function hit(at: number, hz: number, duration: number, volume: number) {
		const start = Math.round(at * sampleRate);
		const length = Math.min(samples.length - start, Math.round(duration * sampleRate));
		const decay = 0.002 ** (1 / length);
		const step = (2 * Math.PI * hz) / sampleRate;
		let last = 0;
		for (let i = 0; i < length; i++) {
			const value = hz ? Math.sin(i * step) : random() * 2 - 1;
			samples[start + i] += (value - last) * volume * Math.min(1, i / 16);
			if (!hz) last = value * 0.55;
			volume *= decay;
		}
	}

	function clunk(at: number, weight: number) {
		hit(at, 0, 0.038, 0.19 * weight);
		hit(at, 142, 0.17, 0.24 * weight);
		hit(at, 354, 0.092, 0.14 * weight);
		hit(at + 0.008, 1260, 0.065, 0.1 * weight);
		hit(at + 0.019, 0, 0.048, 0.1 * weight);
	}

	return { samples, random, hit, clunk };
}

export function ratchet(tooth: number) {
	const { samples, clunk, hit } = clip(0.095);
	if (!tooth) {
		clunk(0, 0.57);
	} else {
		// The pawl snaps back harder as the spring loads.
		const tension = 0.72 + 0.06 * tooth;
		hit(0, 0, 0.022, 0.16 * tension);
		hit(0, 612, 0.043, 0.145 * tension);
		hit(0.002, 2214, 0.072, 0.08 * tension);
		hit(0.009, 0, 0.027, 0.1 * tension);
		hit(0.01, 332, 0.058, 0.093 * tension);
	}
	return samples;
}

function roll({ samples, random, hit }: ReturnType<typeof clip>, duration: number, turns: number) {
	// Bearing noise and the changing speed of the teeth share one envelope.
	const length = Math.round(duration * sampleRate);
	let phase = 0;
	let friction = 0;
	let next = 0;
	for (let i = 0; i < length; i++) {
		const t = i / sampleRate;
		const progress = t / duration;
		const speed = Math.min(1, t / 0.13) * (1 - progress) * (1 - 0.65 * progress);
		friction += (random() * 2 - 1 - friction) * (0.12 + 0.32 * speed);
		phase += ((68 + speed * (69 + 9 * turns)) * 2 * Math.PI) / sampleRate;
		samples[i] += speed * (0.13 * friction + 0.024 * Math.sin(phase));

		if (t < next) continue;
		const force = 0.65 + 0.35 * random();
		hit(t, 0, 0.025, 0.128 * force);
		hit(t, 440 + random() * 80, 0.048, 0.13 * force);
		hit(t + 0.008, 1190, 0.028, 0.048 * force);
		hit(t + 0.012 + random() * 0.009, 0, 0.025, 0.068 * force);
		next = t + (0.9 + 0.2 * random()) / (10 + 7 * turns * speed);
	}
}

export function spin(rush: ReturnType<typeof visitorRush>, moving: boolean) {
	const duration = rush.duration / 1000;
	const lag = reelLagMs / 1000;
	const stopped = moving ? duration + 11 * lag : 0;
	const effect = clip(stopped + 0.72);
	const { samples, clunk, hit, random } = effect;
	clunk(0, 1.12);
	if (moving) {
		roll(effect, duration, rush.turns);
		// Each bank of three drums locks with two light catches and a heavy stop.
		for (let drum = 0; drum < 12; drum++) {
			clunk(duration + drum * lag, drum % 3 === 2 ? 1 : 0.34);
		}
	}

	// One mechanical bell for a jackpot. The two close resonances beat against
	// each other as it decays, like a struck brass dome.
	if (rush.turns === 6) {
		const at = stopped + 0.038;
		hit(at, 1145, 0.64, 0.117);
		hit(at, 1151, 0.58, 0.068);
		hit(at, 2764, 0.29, 0.057);
	}

	// Loose coins hit the tray, then bounce once at a fraction of the force.
	const count = rush.turns * 2;
	for (let i = 0; i < count; i++) {
		const at = stopped + 0.078 + (i + 0.55 * random()) * 0.034;
		const edge = 2370 + random() * 860;
		for (const bounce of [false, true]) {
			const t = bounce ? at + 0.038 + 0.046 * random() : at;
			const force = (0.7 + 0.3 * random()) * (bounce ? 0.42 : 1);
			hit(t, 0, 0.034, 0.11 * force);
			hit(t, 718, 0.075, 0.089 * force);
			hit(t, edge, 0.14, 0.095 * force);
			hit(t, edge * 1.64, 0.073, 0.043 * force);
		}
	}
	return samples;
}
