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

it('loads the handle progressively and leaves headroom over a reel stop', () => {
	const clicks = Array.from({ length: 7 }, (_, tooth) => peak(ratchet(tooth)));
	expect(clicks[0]).toBeGreaterThan(0.1);
	for (let i = 2; i < clicks.length; i++) expect(clicks[i]).toBeGreaterThan(clicks[i - 1]);
	// At 0.3225 the motor and first stop reach their loudest combined peak.
	for (const strength of [0.1, 0.3225, 0.5, 0.75, 1]) {
		const spinPeak = peak(spin(visitorRush(strength), true));
		expect(spinPeak + Math.max(...clicks)).toBeLessThan(0.9);
	}
});

it('keeps the motor running until the first bank stops', () => {
	for (const strength of [0.1, 1]) {
		const rush = visitorRush(strength);
		const sound = spin(rush, true);
		for (let t = 0.2; t < rush.duration / 1000; t += 0.04) {
			expect(level(sound, t, 0.04)).toBeGreaterThan(0.02);
		}
	}
});

it('lands four distinct impacts on the last reel of each bank', () => {
	for (const strength of [0.1, 0.5, 1]) {
		const rush = visitorRush(strength);
		const sound = spin(rush, true);
		for (const drum of [2, 5, 8, 11]) {
			const at = (rush.duration + drum * reelLagMs) / 1000;
			const impact = level(sound, at, 0.035);
			expect(impact).toBeGreaterThan(0.12);
			expect(impact).toBeGreaterThan(level(sound, at - 0.035, 0.035) * 3);
		}
	}
});

it('counts up more credits for a harder pull and skips straight to them with reduced motion', () => {
	for (const [strength, count] of [
		[0.1, 3],
		[0.5, 7],
		[1, 11]
	]) {
		const rush = visitorRush(strength);
		const reduced = spin(rush, false);
		const full = spin(rush, true);
		const firstCredit = (rush.duration + 11 * reelLagMs + 83) / 1000;
		for (let i = 0; i < count; i++) {
			const t = i * 0.045;
			expect(level(reduced, t, 0.025)).toBeGreaterThan(0.06);
			expect(level(full, firstCredit + t, 0.025)).toBeGreaterThan(0.06);
			expect(level(reduced, t + 0.035, 0.007)).toBe(0);
		}
		expect(level(reduced, count * 0.045, 0.1)).toBeGreaterThan(0.04);
		expect(peak(reduced.subarray(Math.round((count * 0.045 + 0.12) * sampleRate)))).toBe(0);
	}
});

it('falls silent right after the payout even on a full pull', () => {
	const rush = visitorRush(1);
	const stopped = (rush.duration + 11 * reelLagMs) / 1000;
	const sound = spin(rush, true);
	expect(sound.length / sampleRate).toBeLessThan(stopped + 0.75);
	expect(peak(sound.subarray(-0.02 * sampleRate))).toBe(0);
});
