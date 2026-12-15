import { expect, it } from 'vitest';
import { reelLagMs, visitorRush } from './visitorCounter';
import { credits, payoutTime, ratchet, sampleRate, spin } from './visitorEffects';

function peak(samples: Float32Array) {
	return samples.reduce((max, value) => Math.max(max, Math.abs(value)), 0);
}

function level(samples: Float32Array, from: number, duration: number) {
	const start = Math.round(from * sampleRate);
	const window = samples.subarray(start, start + Math.round(duration * sampleRate));
	return Math.sqrt(window.reduce((sum, value) => sum + value * value, 0) / window.length);
}

it('loads the handle progressively and leaves headroom over a reel stop', () => {
	const clicks = Array.from({ length: 7 }, (_, tooth) => peak(ratchet(tooth)));
	expect(clicks[0]).toBeGreaterThan(0.1);
	for (let i = 2; i < clicks.length; i++) expect(clicks[i]).toBeGreaterThan(clicks[i - 1]);
	// At 0.3225 the motor and first stop reach their loudest combined peak.
	for (const strength of [0.1, 0.3225, 0.5, 0.75, 1]) {
		const spinPeak = peak(spin(visitorRush(strength)));
		expect(spinPeak + Math.max(...clicks)).toBeLessThan(0.9);
	}
});

it('keeps the motor running until the first bank stops', () => {
	for (const strength of [0.1, 1]) {
		const rush = visitorRush(strength);
		const sound = spin(rush);
		for (let t = 0.2; t < rush.duration / 1000; t += 0.04) {
			expect(level(sound, t, 0.04)).toBeGreaterThan(0.02);
		}
	}
});

it('lands four distinct impacts on the last reel of each bank', () => {
	for (const strength of [0.1, 0.5, 1]) {
		const rush = visitorRush(strength);
		const sound = spin(rush);
		for (const drum of [2, 5, 8, 11]) {
			const at = (rush.duration + drum * reelLagMs) / 1000;
			const impact = level(sound, at, 0.035);
			expect(impact).toBeGreaterThan(0.12);
			expect(impact).toBeGreaterThan(level(sound, at - 0.035, 0.035) * 3);
		}
	}
});

it('starts either payout after the last brake or immediately with reduced motion', () => {
	for (const strength of [0.1, 0.5, 0.9999, 1]) {
		const rush = visitorRush(strength);
		const stopped = (rush.duration + 11 * reelLagMs) / 1000;
		expect(payoutTime(rush, true)).toBeCloseTo(stopped + 0.083, 5);
		expect(payoutTime(rush, false)).toBe(0);
		const reels = spin(rush);
		expect(reels.length / sampleRate).toBeCloseTo(stopped + 0.15, 5);
		expect(peak(reels.subarray(-0.002 * sampleRate))).toBe(0);
	}
});

it('keeps the credit beeps and final ping for every smaller win, including six turns', () => {
	for (const [strength, count] of [
		[0.1, 3],
		[0.5, 7],
		[0.9999, 11]
	]) {
		const sound = credits(visitorRush(strength).turns);
		for (let i = 0; i < count; i++) {
			const t = i * 0.045;
			expect(level(sound, t, 0.025)).toBeGreaterThan(0.06);
			expect(level(sound, t + 0.035, 0.007)).toBe(0);
		}
		expect(level(sound, count * 0.045, 0.1)).toBeGreaterThan(0.04);
		expect(sound.length / sampleRate).toBeCloseTo(count * 0.045 + 0.12, 5);
	}
});
