const glyphs = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
const holdMs = 2600;
const frames = 8;
const frameMs = 55;

function scramble(from: string, to: string, frame: number) {
	// Change length in the first half, then lock the new name in from the left.
	const progress = frame / frames;
	const length = Math.round(from.length + (to.length - from.length) * Math.min(1, 2 * progress));
	let text = to.slice(0, Math.floor(to.length * Math.max(0, 2 * progress - 1)));
	while (text.length < length) text += glyphs[Math.floor(Math.random() * glyphs.length)];
	return text;
}

export function cycleAbilities(
	abilities: readonly [string, ...string[]],
	show: (text: string) => void,
	reducedMotion: boolean
) {
	let index = 0;
	show(abilities[index]);
	if (abilities.length < 2) return;

	let timer = setTimeout(change, holdMs);
	function change() {
		const from = abilities[index];
		index = (index + 1) % abilities.length;
		const to = abilities[index];
		let frame = 0;

		function step() {
			if (reducedMotion || frame === frames) {
				show(to);
				timer = setTimeout(change, holdMs);
			} else {
				show(scramble(from, to, frame++));
				timer = setTimeout(step, frameMs);
			}
		}
		step();
	}

	return () => clearTimeout(timer);
}
