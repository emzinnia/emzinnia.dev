import { readFile } from 'node:fs/promises';
import { Box3 } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { expect, it } from 'vitest';

it('the Houston rocket has no gaps at either end of the hull or above the flame', async () => {
	const model = await readFile('static/simple_rocket.glb');
	const { scene } = await new GLTFLoader().parseAsync(Uint8Array.from(model).buffer, '');
	function bounds(name: string) {
		const part = scene.getObjectByName(name);
		if (!part) throw new Error(`Missing rocket part ${name}`);
		return new Box3().setFromObject(part, true);
	}
	const body = bounds('body');
	const nozzle = bounds('engine_nozzle');
	expect(bounds('nose_cone').min.y).toBeCloseTo(body.max.y, 4);
	expect(nozzle.max.y).toBeCloseTo(body.min.y, 4);
	expect(bounds('flame').max.y).toBeCloseTo(nozzle.min.y, 1);
});
