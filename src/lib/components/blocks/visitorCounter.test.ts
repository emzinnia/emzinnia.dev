import { expect, it } from 'vitest';
import {
	pullStrength,
	reelPositions,
	visitorDigits,
	visitorRush,
	visitorTickMs
} from './visitorCounter';

it('reproduces the same reading within a clock tick, even after skipping ahead', () => {
	const time = Date.UTC(2026, 11, 14, 20, 30);
	const reading = visitorDigits(time);
	expect(reading).toBe('170657544823');
	expect(visitorDigits(time + 60_000)).not.toBe(reading);
	expect(visitorDigits(time + visitorTickMs - 1)).toBe(reading);
});

it('adds thousands of visitors with periodic and overlapping rushes', () => {
	function increase(tick: number) {
		return (
			Number(visitorDigits(tick * visitorTickMs)) -
			Number(visitorDigits((tick - 1) * visitorTickMs))
		);
	}
	expect(increase(1)).toBe(1_123);
	expect(increase(5)).toBe(2_234);
	expect(increase(13)).toBe(2_234);
	expect(increase(65)).toBe(3_345);
});

it('keeps all twelve places when the counter rolls past a trillion', () => {
	const rollover = 95_877_427_000;
	expect(visitorDigits(rollover - 1)).toBe('999999998689');
	expect(visitorDigits(rollover)).toBe('000000000923');
});

it('rolls each drum forward through zero without spinning unchanged digits', () => {
	const start = reelPositions('2998');
	const next = reelPositions('3001', start);
	expect(next).toEqual([3, 10, 10, 11]);
	expect(reelPositions('3010', next)).toEqual([3, 10, 11, 20]);
});

it('ignores hand jitter, rewards a flick and caps a pull at the stop', () => {
	expect(pullStrength(0.04, 20)).toBe(0);
	expect(pullStrength(0.4, -2)).toBe(0.4);
	expect(pullStrength(0.4, 10)).toBe(0.65);
	expect(pullStrength(1.3, 3)).toBe(1);
});

it('reserves the jackpot for full pulls even when a smaller win has the same spin', () => {
	const near = visitorRush(0.9999);
	const full = visitorRush(1);
	expect(near.turns).toBe(full.turns);
	expect(near.duration).toBe(full.duration);
	expect(near.jackpot).toBe(false);
	expect(full.jackpot).toBe(true);
});

it('gives a stronger pull more spins and keeps the bonus as the clock advances', () => {
	const half = visitorRush(0.5);
	const full = visitorRush(1);
	expect(half.turns).toBeLessThan(full.turns);
	expect(half.visitors).toBeLessThan(full.visitors);
	expect(full.visitors).toBe(7_777_777_777);
	const bonus = half.visitors + full.visitors;
	for (const now of [0, visitorTickMs, 60_000]) {
		expect(Number(visitorDigits(now, bonus))).toBe(Number(visitorDigits(now)) + bonus);
	}
});
