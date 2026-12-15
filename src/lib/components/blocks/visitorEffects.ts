import { reelLagMs, type visitorRush } from './visitorCounter';

export const sampleRate = 24_000;
const radiansPerHz = (2 * Math.PI) / sampleRate;
const banks = 4;
const bankDelay = (3 * reelLagMs) / 1000;

// Each bank stops as its third drum lands. Give the final impact a short
// head start over either payout sound.
function lastStop(rush: ReturnType<typeof visitorRush>) {
	return (rush.duration + (3 * banks - 1) * reelLagMs) / 1000;
}

export function payoutTime(rush: ReturnType<typeof visitorRush>, moving: boolean) {
	return moving ? lastStop(rush) + 0.083 : 0;
}

function clip(seconds: number) {
	const samples = new Float32Array(Math.round(seconds * sampleRate));

	function tone(
		voice: 'punch' | 'ping' | 'credit',
		at: number,
		duration: number,
		gain: number,
		hz: number,
		end = hz
	) {
		const start = Math.round(at * sampleRate);
		const length = Math.round(duration * sampleRate);
		let phase = 0;
		for (let i = 0; i < length; i++) {
			const left = 1 - i / length;
			const fall = left * left;
			phase += radiansPerHz * (end + (hz - end) * fall * fall);
			let wave: number;
			if (voice === 'credit') {
				// Short, gated pulses with enough edge to read on a phone speaker.
				wave = (Math.sin(phase) + 0.29 * Math.sin(2 * phase)) * Math.min(1, 4 * left);
			} else if (voice === 'ping') {
				// The FM attack clears quickly, leaving just the bright ring.
				wave = Math.sin(phase + 1.2 * fall * fall * Math.sin(2.01 * phase)) * fall;
			} else {
				wave = (Math.sin(phase) + 0.37 * Math.sin(2 * phase)) * fall;
			}
			samples[start + i] += gain * wave * Math.min(1, i / 32);
		}
	}

	return { samples, tone };
}

export function ratchet(tooth: number) {
	const { samples, tone } = clip(0.095);
	if (!tooth) {
		tone('punch', 0, 0.088, 0.161, 617, 145);
		tone('ping', 0, 0.035, 0.062, 1740);
	} else {
		// A spring-loaded switch gets firmer as the handle goes down.
		const force = 0.68 + 0.065 * tooth;
		tone('punch', 0, 0.065, 0.155 * force, 960, 332);
		tone('ping', 0.005, 0.047, 0.09 * force, 1320);
	}
	return samples;
}

function whir(samples: Float32Array, firstStop: number, lastStop: number, turns: number) {
	let rotor = 0;
	let flutter = 0;
	let shimmer = 0;
	const length = Math.round(lastStop * sampleRate);
	for (let i = 0; i < length; i++) {
		const t = i / sampleRate;
		const up = Math.min(1, t / 0.185);
		const bank = (t - firstStop) / bankDelay;
		const brake = Math.max(0, bank / (banks - 1));
		const speed = (0.45 + 0.55 * up * (2 - up)) * (1 - (0.14 * t) / firstStop - 0.37 * brake);
		// The high flutter pulses over a lower motor. Accent every fourth tick.
		flutter += radiansPerHz * (17 + 2.1 * turns) * speed;
		const tooth = (1 + Math.sin(flutter)) / 2;
		const accent = Math.cos(flutter / 4);
		rotor += radiansPerHz * (86 + speed * 166);
		shimmer += radiansPerHz * (232 + speed * 432 + 133 * tooth + 49 * accent);
		const motor = Math.sin(rotor + 0.45 * tooth) + 0.4 * Math.sin(2.02 * rotor);
		const roll = Math.sin(shimmer + 0.44 * Math.sin(2 * shimmer));
		const envelope = Math.min(1, t / 0.06) * (1 - (0.23 * t) / firstStop) * (1 - brake);
		// Briefly duck the whir under each impact.
		const distance = Math.abs(bank - Math.max(0, Math.round(bank))) * bankDelay;
		const duck = 0.32 + 0.68 * Math.min(1, distance / 0.034);
		samples[i] +=
			envelope * duck * (0.048 * motor + (0.132 + 0.042 * accent) * roll * tooth * tooth);
	}
}

export function spin(rush: ReturnType<typeof visitorRush>) {
	const firstStop = (rush.duration + 2 * reelLagMs) / 1000;
	const stop = lastStop(rush);
	const { samples, tone } = clip(stop + 0.15);
	tone('punch', 0, 0.135, 0.305, 748, 101);
	tone('ping', 0.02, 0.142, 0.145, 410, 1140);
	whir(samples, firstStop, stop, rush.turns);

	// A low, weighty stop and a bright catch at the end of each bank of three.
	for (let bank = 0; bank < banks; bank++) {
		const at = firstStop + bank * bankDelay;
		tone('punch', at, 0.147, 0.275, 295, 87);
		tone('punch', at, 0.079, 0.174, 1020, 335);
		tone('ping', at + 0.014, 0.122, 0.162, 943, 786);
		tone('punch', at + 0.027, 0.061, 0.105, 423, 175);
	}
	return samples;
}

export function credits(turns: number) {
	// The win meter counts faster than the reels. Bigger pulls earn more pulses.
	const count = 2 * turns - 1;
	const interval = 0.045;
	const paid = count * interval;
	const { samples, tone } = clip(paid + 0.12);
	for (let credit = 0; credit < count; credit++) {
		const at = credit * interval;
		tone('credit', at, 0.025, 0.131, 1175);
		tone('punch', at, 0.033, 0.096, 621, 587);
	}
	tone('ping', paid, 0.12, 0.192, 1175);
	if (turns === 6) tone('ping', paid + 0.025, 0.091, 0.121, 2350);
	return samples;
}
