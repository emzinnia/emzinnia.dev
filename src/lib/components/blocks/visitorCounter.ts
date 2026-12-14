export const visitorTickMs = 200;

// A very popular imaginary website. Every clock tick adds 1,123 visitors, with
// extra rushes every fifth and thirteenth tick. Only the last 12 digits fit.
export function visitorDigits(now: number) {
	const tick = Math.floor(now / visitorTickMs);
	const rushes = Math.floor(tick / 5) + Math.floor(tick / 13);
	const count = 314_159_265_358 + tick * 1_123 + rushes * 1_111;
	return String(count).slice(-12);
}

// Keep the number of turns so a change from 9 to 0 rolls forward one face.
export function reelPositions(digits: string, previous: number[] = []) {
	return Array.from(digits, (digit, index) => {
		const from = previous[index] ?? 0;
		return from + ((Number(digit) - (from % 10) + 10) % 10);
	});
}
