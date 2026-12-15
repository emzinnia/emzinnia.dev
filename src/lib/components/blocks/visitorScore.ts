import { reelLagMs, type visitorRush } from './visitorCounter';

// Small mono clips, generated only when the machine is played. Keeping the score
// in samples lets the drums and reel stops keep time even on a busy frame.
export const sampleRate = 24_000;
type Voice = 'pulse' | 'triangle' | 'sine' | 'noise';
const hz = (key: number) => 440 * 2 ** ((key - 69) / 12);

function clip(seconds: number, gain = 1) {
	const samples = new Float32Array(Math.ceil(seconds * sampleRate));
	let seed = 137;

	function note(
		voice: Voice,
		time: number,
		duration: number,
		level: number,
		start = 0,
		end = start
	) {
		const offset = Math.round(time * sampleRate);
		const frames = Math.min(samples.length - offset, Math.round(duration * sampleRate));
		const attack = Math.min(0.004 * sampleRate, frames * 0.08);
		const step = end / sampleRate;
		const sweep = (start - end) / sampleRate;
		let phase = 0;
		let last = 0;
		for (let i = 0; i < frames; i++) {
			const remaining = 1 - i / frames;
			const decay = remaining * remaining;
			phase += step + sweep * decay * decay;
			let wave: number;
			if (voice === 'noise') {
				seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
				const value = seed / 2 ** 31 - 1;
				wave = value - 0.8 * last;
				last = value;
			} else if (voice === 'triangle') {
				wave = 1 - 4 * Math.abs((phase % 1) - 0.5);
			} else {
				const angle = 2 * Math.PI * phase;
				wave = Math.sin(angle);
				// A few harmonics give the lead a rounded pulse-wave sound.
				if (voice === 'pulse') {
					wave +=
						0.4 * Math.sin(2 * angle) + 0.22 * Math.sin(3 * angle) - 0.12 * Math.sin(5 * angle);
				}
			}
			const envelope = voice === 'noise' ? remaining * decay : remaining;
			samples[offset + i] += wave * level * gain * Math.min(1, i / attack) * envelope;
		}
	}
	return { samples, note };
}

// Four bars in D major at 150 BPM. Each row covers two beats. The second
// phrase answers the first, leaving the middle open for the payout bells.
export function theme() {
	const { samples, note } = clip(6.55);
	const bars = [
		// bass, offbeat chord, lead in swung sixteenths (zero is a rest)
		[38, 66, 69, [0, 66, 69, 0, 71, 0, 69, 66]],
		[35, 62, 69, [74, 0, 0, 71, 0, 69, 66, 0]],
		[31, 62, 71, [67, 0, 71, 0, 69, 0, 0, 0]],
		[33, 61, 67, [0, 0, 0, 0, 64, 0, 66, 69]],
		[38, 66, 71, [74, 0, 0, 69, 71, 0, 74, 0]],
		[43, 62, 71, [76, 0, 74, 71, 0, 69, 67, 0]],
		[33, 61, 67, [69, 0, 64, 0, 66, 0, 69, 73]],
		[38, 66, 71, [74, 0, 0, 0, 0, 0, 0, 0]]
	] as const;

	bars.forEach(([bass, third, top, melody], bar) => {
		const t = bar * 0.8;
		const last = bar === bars.length - 1;
		note('triangle', t, last ? 0.65 : 0.34, 0.15, hz(bass));
		note('sine', t, 0.14, 0.135, 165, 54);
		for (const key of [third, top]) {
			note('triangle', t + 0.2, last ? 0.46 : 0.14, 0.046, hz(key));
			if (!last) note('triangle', t + 0.6, 0.13, 0.037, hz(key));
		}
		if (!last) {
			note('triangle', t + 0.316, 0.17, 0.096, hz(bass + 12));
			note('triangle', t + 0.51, 0.24, 0.12, hz(bass + 7));
			note('noise', t + 0.4, 0.115, 0.085);
			note('sine', t + 0.4, 0.085, 0.074, 270, 156);
			for (const offbeat of [0.2, 0.6]) note('noise', t + offbeat, 0.048, 0.049);
		}
		melody.forEach((key, step) => {
			if (!key) return;
			const at = t + step * 0.1 + (step % 2) * 0.014;
			const length = last ? 0.66 : melody[step + 1] ? 0.106 : 0.19;
			note('pulse', at, length, step % 2 ? 0.08 : 0.105, hz(key));
			note('triangle', at + 0.3, length, 0.034, hz(key));
		});
	});
	return samples;
}

export function ratchet(tooth: number) {
	const { samples, note } = clip(0.075, 0.65);
	note('noise', 0, 0.027, 0.11);
	note('triangle', 0.002, 0.064, 0.19, 510 + tooth * 54, 175 + tooth * 36);
	note('sine', 0, 0.038, 0.09, 1030 + tooth * 85);
	return samples;
}

export function spin(rush: ReturnType<typeof visitorRush>, moving: boolean) {
	const duration = rush.duration / 1000;
	const lag = reelLagMs / 1000;
	// The short chord stacks all four bells, so leave extra headroom for it.
	const { samples, note } = moving ? clip(duration + lag * 11 + 0.5) : clip(0.68, 0.7);
	// The latch catches, then the escapement ticks more slowly as the reels coast.
	note('sine', 0, 0.165, 0.25, 290, 75);
	note('noise', 0.005, 0.068, 0.13);
	if (moving) {
		note('triangle', 0.042, 0.22, 0.086, hz(45), hz(69));
		const ticks = rush.turns * 5;
		for (let i = 0; i < ticks; i++) {
			const f = i / ticks;
			const t = 0.05 + duration * f * (0.52 + 0.48 * f);
			note('noise', t, 0.021, 0.067);
			note('sine', t, 0.031, i % 3 ? 0.05 : 0.08, 910 - 375 * f, 410);
		}
	}

	// Ring at the last reel of each three-digit group. A static payout gets
	// a compact chord instead of the rolling sound.
	const bells = [74, 78, 81, rush.turns === 6 ? 86 : 83];
	bells.forEach((key, group) => {
		const t = moving ? duration + (3 * group + 2) * lag : group * 0.06;
		note('triangle', t, 0.08, 0.125, 290, 124);
		note('sine', t, 0.43, 0.113, hz(key));
		note('sine', t, 0.15, 0.037, hz(key + 12));
	});
	return samples;
}
