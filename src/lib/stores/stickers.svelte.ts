import { browser } from '$app/environment';
import { achievementsStore } from '$lib/stores/achievementsStore.svelte';
import type { AchievementId } from '$lib/types/achievements';

export type StickerId = string;

export type StickerDefinition = {
	id: StickerId;
	label: string;
	image: string;
	original?: string;
	rotation: number;
	scale: number;
	trayX: number;
	trayY: number;
	trayZIndex: number;
};

export type StickerPlacement = {
	id: StickerId;
	x: number;
	y: number;
	zIndex: number;
	scale: number;
	rotation: number;
};

type StoredStickerPlacement = {
	x: number;
	y: number;
	scale?: number;
	rotation?: number;
	zIndex?: number;
};

type StoredStickerState = {
	version: typeof STORED_STATE_VERSION;
	placements: Partial<Record<StickerId, StoredStickerPlacement>>;
};

type Gesture = { id: StickerId; pointerId: number } & (
	| { kind: 'move'; offsetX: number; offsetY: number; isNew: boolean }
	| {
			kind: 'resize' | 'rotate';
			startX: number;
			startY: number;
			start: StickerPlacement;
			moved: boolean;
	  }
);

const STORAGE_KEY = 'emzinnia:stickers';
const DEFAULT_Z_INDEX = 20;
const STORED_STATE_VERSION = 4;

const LOCKED_STICKER_SOURCES: Partial<Record<string, AchievementId>> = {
	'pokemon-professor': 'pokemon-professor'
};
const STICKER_SCALES = [1, 1.33, 1.66, 2] as const;
export const PLACED_SIZE = 48;
export const STICKER_TOOLS_WIDTH = 304;
export const ROTATION_STEP = 15;
export const MIN_PLACED_SCALE = 0.5;
// Leave room for the toolbar above and half of the 44px resize target on each edge.
const TOOLBAR_SPACE = 62;
const EDGE = 22;

const stickerImageModules = import.meta.glob<string>(
	[
		'../images/optimized/stickers/*.webp',
		'../images/stickers/*.{png,jpg,jpeg,webp,gif,svg}',
		'!../images/stickers/{art-sticker,greek-statue,meeee,pixel-me}.png'
	],
	{
		eager: true,
		import: 'default',
		query: '?url'
	}
);

// Only placed stickers large enough to need the original request it.
const originals = import.meta.glob<string>('../images/stickers/*.png', {
	eager: true,
	import: 'default',
	query: '?url'
});

function getStickerId(path: string) {
	const filename = path.split('/').at(-1) ?? path;
	return filename.replace(/\.[^.]+$/, '');
}

function getStickerLabel(id: string) {
	const label = id
		.replace(/[-_]+/g, ' ')
		.replace(/\s+/g, ' ')
		.trim()
		.replace(/\b\w/g, (letter) => letter.toUpperCase())
		.replace(/\bPokemon\b/g, 'Pokémon');

	return label.endsWith('Sticker') ? label : `${label} sticker`;
}

function getStickerHash(id: string, salt: string) {
	let hash = 0;
	for (const character of `${id}:${salt}`) {
		hash = (hash * 31 + character.charCodeAt(0)) % 100_000;
	}

	return hash / 99_999;
}

function getStickerNumber(id: string, salt: string, min: number, max: number) {
	return min + (max - min) * getStickerHash(id, salt);
}

function getStickerRotation(id: string) {
	return Math.round(getStickerNumber(id, 'rotation', -24, 24));
}

function getStickerSourceId(id: string) {
	return id.replace(/-\d+$/, '');
}

function isStickerSourceUnlocked(sourceId: string) {
	const requiredAchievement = LOCKED_STICKER_SOURCES[sourceId];
	if (!requiredAchievement) return true;

	return achievementsStore.hasUnlocked(requiredAchievement);
}

function createSeededRandom(seed: string) {
	let state = 0;
	for (const character of seed) {
		state = (state * 31 + character.charCodeAt(0)) >>> 0;
	}

	return () => {
		state = (state * 1_664_525 + 1_013_904_223) >>> 0;
		return state / 0x1_0000_0000;
	};
}

function shuffleWithSeed<T>(items: T[], seed: string) {
	const shuffled = [...items];
	const random = createSeededRandom(seed);

	for (let index = shuffled.length - 1; index > 0; index -= 1) {
		const swapIndex = Math.floor(random() * (index + 1));
		[shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
	}

	return shuffled;
}

function buildTraySlots(count: number) {
	const columns = Math.ceil(Math.sqrt(count));
	const rows = Math.ceil(count / columns);
	const slots: Array<{ x: number; y: number }> = [];

	for (let row = 0; row < rows; row += 1) {
		for (let column = 0; column < columns; column += 1) {
			if (slots.length >= count) break;

			const slotIndex = slots.length;
			const random = createSeededRandom(`tray-slot-${slotIndex}`);
			const cellWidth = 100 / columns;
			const cellHeight = 100 / rows;
			const jitterX = (random() - 0.5) * cellWidth * 0.42;
			const jitterY = (random() - 0.5) * cellHeight * 0.42;

			slots.push({
				x: (column + 0.5) * cellWidth + jitterX,
				y: (row + 0.5) * cellHeight + jitterY
			});
		}
	}

	return slots;
}

function assignTrayLayout<T extends { id: string; rotation: number }>(stickers: T[]) {
	const shuffledSlots = shuffleWithSeed(buildTraySlots(stickers.length), 'emzinnia-tray-shuffle');

	return stickers.map((sticker, index) => ({
		...sticker,
		trayX: shuffledSlots[index].x,
		trayY: shuffledSlots[index].y,
		trayZIndex: index + 1
	}));
}

const baseStickerDefinitions = Object.entries(stickerImageModules)
	.flatMap(([path, image]) => {
		const sourceId = getStickerId(path);
		return STICKER_SCALES.map((scale, index) => {
			const id = `${sourceId}-${index + 1}`;
			return {
				id,
				label: getStickerLabel(sourceId),
				image,
				original: originals['../images/stickers/' + sourceId + '.png'],
				rotation: getStickerRotation(id),
				scale
			};
		});
	})
	// Interleave the sources, one size at a time, before shuffling tray positions.
	.sort((a, b) => a.scale - b.scale || a.id.localeCompare(b.id));

const stickerDefinitions: StickerDefinition[] = assignTrayLayout(baseStickerDefinitions);

function isStickerId(value: string): value is StickerId {
	return stickerDefinitions.some((sticker) => sticker.id === value);
}

function isStoredPlacement(value: unknown): value is StoredStickerPlacement {
	if (!value || typeof value !== 'object') return false;

	const candidate = value as Record<string, unknown>;
	return (
		typeof candidate.x === 'number' &&
		Number.isFinite(candidate.x) &&
		typeof candidate.y === 'number' &&
		Number.isFinite(candidate.y) &&
		(candidate.rotation === undefined || Number.isFinite(candidate.rotation)) &&
		(candidate.scale === undefined ||
			(typeof candidate.scale === 'number' && Number.isFinite(candidate.scale))) &&
		(candidate.zIndex === undefined ||
			(typeof candidate.zIndex === 'number' && Number.isFinite(candidate.zIndex)))
	);
}

function clamp(value: number, min: number, max: number) {
	return Math.min(Math.max(min, value), Math.max(min, max));
}

function degrees(angle: number) {
	return ((Math.round(angle) % 360) + 360) % 360;
}

class StickerBoard {
	stickers = stickerDefinitions;
	placements = $state<Partial<Record<StickerId, StickerPlacement>>>({});
	selectedId = $state<StickerId | null>(null);
	zoomAnchor = $state<{ x: number; y: number } | null>(null);
	gesture = $state<Gesture | null>(null);
	maxScale = $state(1);
	nextZIndex = $state(DEFAULT_Z_INDEX);
	initialized = false;

	getSticker(id: StickerId) {
		return this.stickers.find((sticker) => sticker.id === id) ?? null;
	}

	init() {
		if (!browser || this.initialized) return;

		this.initialized = true;
		this.fitViewport();

		try {
			const raw = localStorage.getItem(STORAGE_KEY);
			if (!raw) return;

			const parsed = JSON.parse(raw) as Partial<StoredStickerState>;
			if (parsed.version !== STORED_STATE_VERSION || !parsed.placements) return;

			for (const [id, placement] of Object.entries(parsed.placements)) {
				if (!isStickerId(id) || !isStoredPlacement(placement)) continue;

				const sticker = this.getSticker(id)!;
				const zIndex = placement.zIndex ?? DEFAULT_Z_INDEX;
				this.placements[id] = {
					id,
					x: placement.x,
					y: placement.y,
					zIndex,
					scale: placement.scale ?? sticker.scale,
					rotation: degrees(placement.rotation ?? sticker.rotation)
				};
				this.fit(this.placements[id]);
				this.nextZIndex = Math.max(this.nextZIndex, zIndex + 1);
			}
		} catch {
			// Ignore stale sticker data from earlier experiments.
		}
	}

	getPlacement(id: StickerId) {
		return this.placements[id] ?? null;
	}

	getPlacedStickers() {
		return this.stickers
			.map((sticker) => {
				const placement = this.placements[sticker.id];
				return placement ? { sticker, placement } : null;
			})
			.filter((item) => item !== null);
	}

	getTrayStickers() {
		return this.stickers.filter(
			(sticker) =>
				!this.placements[sticker.id] && isStickerSourceUnlocked(getStickerSourceId(sticker.id))
		);
	}

	fitViewport() {
		if (!browser) return;
		this.zoomAnchor = null;
		this.maxScale = Math.max(
			MIN_PLACED_SCALE,
			Math.min(window.innerWidth - EDGE * 2, window.innerHeight - TOOLBAR_SPACE - EDGE) /
				PLACED_SIZE
		);
		for (const placement of Object.values(this.placements)) {
			if (placement) this.fit(placement);
		}
	}

	private fit(placement: StickerPlacement) {
		placement.scale = clamp(placement.scale, MIN_PLACED_SCALE, this.maxScale);
		const size = placement.scale * PLACED_SIZE;
		placement.x = clamp(placement.x, EDGE, window.innerWidth - size - EDGE);
		placement.y = clamp(placement.y, TOOLBAR_SPACE, window.innerHeight - size - EDGE);
	}

	select(id: StickerId) {
		const placement = this.placements[id];
		if (!placement || this.selectedId === id) return;
		this.zoomAnchor = null;
		this.selectedId = id;
		placement.zIndex = this.nextZIndex++;
	}

	remove(id: StickerId) {
		if (this.gesture?.id === id) this.gesture = null;
		if (this.selectedId === id) this.selectedId = null;
		delete this.placements[id];
		this.persist();
	}

	clearPlacedStickers() {
		this.placements = {};
		this.selectedId = null;
		this.gesture = null;
		this.persist();
	}

	private place(sticker: StickerDefinition, x: number, y: number) {
		const size = sticker.scale * PLACED_SIZE;
		this.placements[sticker.id] = {
			id: sticker.id,
			x: x - size / 2,
			y: y - size / 2,
			zIndex: this.nextZIndex++,
			scale: sticker.scale,
			rotation: degrees(sticker.rotation)
		};
		const placement = this.placements[sticker.id]!;
		this.zoomAnchor = null;
		this.selectedId = sticker.id;
		this.fit(placement);
		return placement;
	}

	placeFromKeyboard(sticker: StickerDefinition) {
		this.place(sticker, window.innerWidth / 2, window.innerHeight / 2);
		achievementsStore.unlock('sticky-icky', { animateIfPriorUnlocks: true });
		this.persist();
	}

	startDrag(sticker: StickerDefinition, event: PointerEvent, trayRect?: DOMRect) {
		const { id } = sticker;
		const placement = trayRect
			? this.place(sticker, trayRect.left + trayRect.width / 2, trayRect.top + trayRect.height / 2)
			: this.placements[id];
		if (!placement) return;
		this.select(id);
		this.zoomAnchor = null;
		this.gesture = {
			kind: 'move',
			id,
			pointerId: event.pointerId,
			isNew: !!trayRect,
			offsetX: event.clientX - placement.x,
			offsetY: event.clientY - placement.y
		};
	}

	startTransform(id: StickerId, event: PointerEvent, kind: 'resize' | 'rotate') {
		const placement = this.placements[id];
		if (!placement) return;
		this.select(id);
		if (kind === 'resize') this.zoomAnchor = null;
		this.gesture = {
			kind,
			moved: false,
			id,
			pointerId: event.pointerId,
			startX: event.clientX,
			startY: event.clientY,
			start: { ...placement }
		};
	}

	movePointer(event: PointerEvent) {
		const gesture = this.gesture;
		if (!gesture || gesture.pointerId !== event.pointerId) return;
		const placement = this.placements[gesture.id];
		if (!placement) return;

		if (gesture.kind === 'move') {
			placement.x = event.clientX - gesture.offsetX;
			placement.y = event.clientY - gesture.offsetY;
		} else {
			const dx = event.clientX - gesture.startX;
			const dy = event.clientY - gesture.startY;
			if (gesture.kind === 'rotate') {
				if (!gesture.moved && Math.hypot(dx, dy) < 4) return;
				gesture.moved = true;
				const half = (gesture.start.scale * PLACED_SIZE) / 2;
				const x = gesture.startX - gesture.start.x - half;
				const y = gesture.startY - gesture.start.y - half;
				const turn = Math.atan2(y + dy, x + dx) - Math.atan2(y, x);
				const angle = gesture.start.rotation + (turn * 180) / Math.PI;
				const step = event.shiftKey ? ROTATION_STEP : 1;
				placement.rotation = degrees(Math.round(angle / step) * step);
				return;
			}
			// Keep the opposite corner fixed until the sticker reaches a screen edge.
			const delta = Math.max(dx, dy, 0) + Math.min(dx, dy, 0);
			placement.x = gesture.start.x;
			placement.y = gesture.start.y;
			placement.scale = gesture.start.scale + delta / PLACED_SIZE;
		}
		this.fit(placement);
	}

	endGesture(event?: PointerEvent) {
		const gesture = this.gesture;
		if (!gesture || (event && gesture.pointerId !== event.pointerId)) return;
		this.gesture = null;
		if (gesture.kind === 'rotate' && !gesture.moved && event?.type === 'pointerup') {
			this.rotate(gesture.id, event.shiftKey ? -ROTATION_STEP : ROTATION_STEP);
			return;
		}
		if (gesture.kind === 'move' && gesture.isNew) {
			achievementsStore.unlock('sticky-icky', { animateIfPriorUnlocks: true });
		}
		this.persist();
	}

	rotate(id: StickerId, delta: number) {
		const placement = this.placements[id];
		if (!placement) return;
		this.select(id);
		placement.rotation = degrees(placement.rotation + delta);
		this.persist();
	}

	nudge(id: StickerId, dx: number, dy: number) {
		const placement = this.placements[id];
		if (!placement) return;
		this.zoomAnchor = null;
		placement.x += dx;
		placement.y += dy;
		this.fit(placement);
		this.persist();
	}

	zoom(id: StickerId, direction: 1 | -1) {
		const placement = this.placements[id];
		if (!placement) return;
		this.select(id);
		// Keep the buttons under the pointer during repeated taps, even at a side edge.
		this.zoomAnchor ??= { x: placement.x + (placement.scale * PLACED_SIZE) / 2, y: placement.y };
		placement.scale = clamp(placement.scale * 1.4 ** direction, MIN_PLACED_SCALE, this.maxScale);
		placement.x = this.zoomAnchor.x - (placement.scale * PLACED_SIZE) / 2;
		placement.y = this.zoomAnchor.y;
		this.fit(placement);
		this.persist();
	}

	persist() {
		if (!browser) return;

		const placements: StoredStickerState['placements'] = {};
		for (const [id, placement] of Object.entries(this.placements)) {
			if (!isStickerId(id) || !placement) continue;

			placements[id] = {
				x: Math.round(placement.x),
				y: Math.round(placement.y),
				scale: Number(placement.scale.toFixed(3)),
				rotation: placement.rotation,
				zIndex: placement.zIndex
			};
		}

		localStorage.setItem(
			STORAGE_KEY,
			JSON.stringify({
				version: STORED_STATE_VERSION,
				placements
			} satisfies StoredStickerState)
		);
	}
}

export const stickerBoard = new StickerBoard();
