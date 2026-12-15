import { expect, it } from 'vitest';
import { reelLagMs, visitorRush } from './visitorCounter';
import { ratchet, sampleRate, spin } from './visitorEffects';

function peak(samples: Float32Array) {
	return samples.reduce((max, value) => Math.max(max, Math.abs(value)), 0);
}

function level(samples: Float32Array, from: number, duration: number) {
	const start = Math.round(from * sampleRate);
	const window = samples.subarray(start, start + Math.round(duration * sampleRate));
	return Math.sqrt(window.reduce((sum, value) => sum + value * value, 0) / window.length);
}

it('loads the ratchet progressively and leaves headroom for a simultaneous pull', () => {
	const clicks = Array.from({ length: 7 }, (_, tooth) => peak(ratchet(tooth)));
	expect(clicks[0]).toBeGreaterThan(0.1);
	for (let i = 2; i < clicks.length; i++) expect(clicks[i]).toBeGreaterThan(clicks[i - 1]);
	for (const moving of [true, false]) {
		expect(peak(spin(visitorRush(1), moving)) + Math.max(...clicks)).toBeLessThan(1);
	}
});

it('spins down and locks each bank of three drums in time with the reel animation', () => {
	for (const strength of [0.1, 0.5, 1]) {
		const rush = visitorRush(strength);
		const sound = spin(rush, true);
		const duration = rush.duration / 1000;
		expect(level(sound, 0.14, 0.25)).toBeGreaterThan(level(sound, duration - 0.25, 0.25));
		for (const drum of [2, 5, 8, 11]) {
			const at = duration + (drum * reelLagMs) / 1000;
			const previous = level(sound, at - reelLagMs / 1000, 0.035);
			expect(previous).toBeGreaterThan(0.01);
			expect(level(sound, at, 0.035)).toBeGreaterThan(previous * 2);
		}
	}
});

it('drops more coins on a jackpot and plays only the payout with reduced motion', () => {
	const small = spin(visitorRush(0.1), false);
	const full = spin(visitorRush(1), false);
	expect(full.length / sampleRate).toBeLessThan(0.75);
	expect(level(small, 0.38, 0.1)).toBeLessThan(0.001);
	expect(level(full, 0.38, 0.1)).toBeGreaterThan(0.01);
});

it('falls silent right after the payout even on a full pull', () => {
	const rush = visitorRush(1);
	const stopped = (rush.duration + 11 * reelLagMs) / 1000;
	const sound = spin(rush, true);
	expect(sound.length / sampleRate).toBeLessThan(stopped + 0.75);
	expect(peak(sound.subarray(-0.02 * sampleRate))).toBe(0);
});
