export const visitorTickMs = 200;
export const reelLagMs = 65;

// A very popular imaginary website. Every clock tick adds 1,123 visitors, with
// extra rushes every fifth and thirteenth tick. Only the last 12 digits fit.
export function visitorDigits(now: number, bonus = 0) {
	const tick = Math.floor(now / visitorTickMs);
	const rushes = Math.floor(tick / 5) + Math.floor(tick / 13);
	const count = 314_159_265_358 + tick * 1_123 + rushes * 1_111 + bonus;
	return String(count).slice(-12);
}

// Pull and velocity are measured in handle strokes and strokes per second.
// A quick downward flick can add up to a quarter of a stroke.
export function pullStrength(depth: number, velocity: number) {
	if (depth < 0.1) return 0;
	return Math.min(1, depth + Math.min(0.25, Math.max(0, velocity) * 0.035));
}

export function visitorRush(strength: number) {
	return {
		visitors: Math.round(7_777_777_777 * strength ** 2),
		jackpot: strength === 1,
		turns: 2 + Math.round(4 * strength),
		duration: 950 + Math.round(800 * strength)
	};
}

// Keep the number of turns so a change from 9 to 0 rolls forward one face.
export function reelPositions(digits: string, previous: number[] = []) {
	return Array.from(digits, (digit, index) => {
		const from = previous[index] ?? 0;
		return from + ((Number(digit) - (from % 10) + 10) % 10);
	});
}
