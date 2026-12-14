import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { cycleAbilities } from './abilityCycle';

const abilities = ['Anticipation', 'Dry Skin', 'Poison Touch'] as const;

beforeEach(() => {
	vi.useFakeTimers();
});

afterEach(() => {
	vi.useRealTimers();
});

it('holds the name, shuffles alphanumeric characters and reveals each ability in order', () => {
	const show = vi.fn();
	const stop = cycleAbilities(abilities, show, false);
	vi.advanceTimersByTime(2599);
	expect(show.mock.calls).toEqual([['Anticipation']]);
	vi.advanceTimersByTime(1);
	expect(show).toHaveBeenLastCalledWith(expect.stringMatching(/^[A-Za-z0-9]{12}$/));
	vi.advanceTimersByTime(330);
	expect(show).toHaveBeenLastCalledWith(expect.stringMatching(/^Dry [A-Za-z0-9]{4}$/));
	vi.advanceTimersByTime(110);
	expect(show).toHaveBeenLastCalledWith('Dry Skin');
	vi.advanceTimersByTime(3040);
	expect(show).toHaveBeenLastCalledWith('Poison Touch');
	vi.advanceTimersByTime(3040);
	expect(show).toHaveBeenLastCalledWith('Anticipation');
	stop?.();
});

it('cancels a shuffle in progress when the selected Pokémon changes', () => {
	const show = vi.fn();
	const stop = cycleAbilities(abilities, show, false);
	vi.advanceTimersByTime(2700);
	stop?.();
	show.mockClear();
	vi.advanceTimersByTime(10_000);
	expect(show).not.toHaveBeenCalled();
});

it('switches directly between complete names with reduced motion', () => {
	const show = vi.fn();
	const stop = cycleAbilities(abilities, show, true);
	vi.advanceTimersByTime(7800);
	expect(show.mock.calls.flat()).toEqual([...abilities, abilities[0]]);
	stop?.();
});

it('leaves a single ability alone without scheduling any work', () => {
	const show = vi.fn();
	cycleAbilities(['Clear Body'], show, false);
	expect(show.mock.calls).toEqual([['Clear Body']]);
	expect(vi.getTimerCount()).toBe(0);
});
