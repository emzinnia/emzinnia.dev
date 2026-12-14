import { expect, it } from 'vitest';
import { reelPositions, visitorDigits, visitorTickMs } from './visitorCounter';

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
