import { afterEach, expect, it, vi } from 'vitest';
import { visitorRush } from './visitorCounter';

async function mixer() {
	vi.resetModules();
	vi.useFakeTimers();
	vi.stubGlobal('window', globalThis);
	vi.stubGlobal('document', { hidden: false });
	const request = vi.fn(async () => new Response('sample'));
	vi.stubGlobal('fetch', request);

	// Record Web Audio's clock and the identity of the decoded sample.
	const starts = vi.fn();
	const jackpot = { duration: 2.66 };
	class AudioContext {
		currentTime = 10;
		state = 'running';
		close = async () => {};
		decodeAudioData = async () => jackpot;
		createBuffer = (_: number, length: number, rate: number) => ({
			duration: length / rate,
			getChannelData: () => new Float32Array(length)
		});
		createGain = () => ({ gain: { setTargetAtTime() {} }, connect() {} });
		createBufferSource = () => ({
			context: this,
			buffer: null,
			connect: (volume: GainNode) => volume,
			start(when: number) {
				starts(this.buffer, when);
			},
			stop() {}
		});
	}
	vi.stubGlobal('AudioContext', AudioContext);
	const { visitorSound } = await import('./visitorAudio');
	return { visitorSound, request, starts, jackpot };
}

afterEach(() => {
	vi.useRealTimers();
	vi.unstubAllGlobals();
});

it('pays an almost-full pull in beeps and schedules only the full jackpot after the brakes', async () => {
	const { visitorSound, request, starts, jackpot } = await mixer();
	visitorSound.pull('home', visitorRush(0.9999), true);
	expect(request).not.toHaveBeenCalled();
	expect(starts).toHaveBeenLastCalledWith(expect.objectContaining({ duration: 0.615 }), 12.548);

	visitorSound.pull('home', visitorRush(1), true);
	await vi.advanceTimersByTimeAsync(3000);
	expect(starts).toHaveBeenCalledTimes(4);
	expect(starts.mock.calls[3][0]).toBe(jackpot);
	expect(starts.mock.calls[3][1]).toBe(12.548);

	visitorSound.pull('home', visitorRush(1), false);
	await vi.advanceTimersByTimeAsync(400);
	expect(starts).toHaveBeenCalledTimes(5);
	expect(starts).toHaveBeenLastCalledWith(jackpot, 10);
	expect(request).toHaveBeenCalledTimes(1);
});

it('ignores a pending jackpot once a new pull takes over', async () => {
	const { visitorSound, starts } = await mixer();
	visitorSound.pull('home', visitorRush(1), false);
	visitorSound.pull('home', visitorRush(0.5), false);
	await vi.advanceTimersByTimeAsync(1000);
	expect(starts).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ duration: 0.435 }), 10);
});

it('cancels both the pending jackpot and its fallback when the counter leaves view', async () => {
	const { visitorSound, starts } = await mixer();
	visitorSound.pull('home', visitorRush(1), false);
	visitorSound.stop('home');
	await vi.advanceTimersByTimeAsync(1000);
	expect(starts).not.toHaveBeenCalled();
});

it('falls back to the credit meter once if the sample misses its cue', async () => {
	const { visitorSound, request, starts } = await mixer();
	const loading = Promise.withResolvers<Response>();
	request.mockReturnValueOnce(loading.promise);
	visitorSound.pull('home', visitorRush(1), true);
	await vi.advanceTimersByTimeAsync(2600);
	expect(starts).toHaveBeenLastCalledWith(expect.objectContaining({ duration: 0.615 }), 12.548);
	loading.resolve(new Response('late'));
	await vi.advanceTimersByTimeAsync(1000);
	expect(starts).toHaveBeenCalledTimes(2);
});
