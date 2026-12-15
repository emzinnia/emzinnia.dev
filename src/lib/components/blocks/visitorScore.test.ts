import { expect, it } from 'vitest';
import { reelLagMs, visitorRush } from './visitorCounter';
import { ratchet, sampleRate, spin, theme } from './visitorScore';

function peak(samples: Float32Array) {
	return samples.reduce((max, value) => Math.max(max, Math.abs(value)), 0);
}

function level(samples: Float32Array, from: number, duration: number) {
	const start = Math.round(from * sampleRate);
	const window = samples.subarray(start, start + Math.round(duration * sampleRate));
	return Math.sqrt(window.reduce((sum, value) => sum + value * value, 0) / window.length);
}

it('plays four bars and resolves to silence', () => {
	const music = theme();
	for (let bar = 0; bar < 4; bar++) {
		expect(level(music, bar * 1.6, 1.6)).toBeGreaterThan(0.03);
	}
	expect(level(music, music.length / sampleRate - 0.01, 0.01)).toBeLessThan(0.001);
});

it('rings as the last drum in each group lands, even for a short pull', () => {
	for (const strength of [0.1, 0.5, 1]) {
		const rush = visitorRush(strength);
		const sound = spin(rush, true);
		for (const drum of [2, 5, 8, 11]) {
			const at = (rush.duration + drum * reelLagMs) / 1000;
			expect(level(sound, at, 0.035)).toBeGreaterThan(level(sound, at - 0.035, 0.035) + 0.03);
		}
	}
});

it('gives a stationary counter a short chord without a long reel sound', () => {
	const chord = spin(visitorRush(1), false);
	expect(chord.length / sampleRate).toBeLessThan(0.75);
	expect(level(chord, 0.15, 0.1)).toBeGreaterThan(0.025);
	expect(peak(chord.subarray(-0.05 * sampleRate))).toBe(0);
});

it('leaves headroom when the handle, music and payout overlap at their loudest', () => {
	const clicks = Array.from({ length: 7 }, (_, tooth) => ratchet(tooth));
	expect(clicks.every((click) => peak(click) > 0.1)).toBe(true);
	expect(clicks[0]).not.toEqual(clicks[6]);
	const rush = visitorRush(1);
	const payout = Math.max(peak(spin(rush, true)), peak(spin(rush, false)));
	expect(peak(theme()) + payout + Math.max(...clicks.map(peak))).toBeLessThan(1);
});
