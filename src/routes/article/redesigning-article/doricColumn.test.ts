import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { normalizeColumn } from './doricColumn';

function createColumn() {
	const scene = new THREE.Group();
	const exportRoot = new THREE.Group();
	const modelRoot = new THREE.Group();
	const mesh = new THREE.Mesh(new THREE.BoxGeometry(4.730874, 18.387977, 4.730874));

	// The GLB has nested export transforms and geometry whose origin is at its foot.
	exportRoot.rotation.x = -Math.PI / 2;
	modelRoot.rotation.x = Math.PI / 2;
	mesh.position.y = 9.194596;
	modelRoot.add(mesh);
	exportRoot.add(modelRoot);
	scene.add(exportRoot);

	return scene;
}

describe('normalizeColumn', () => {
	it('centers the off-origin nested column at its rendered size', () => {
		const normalized = normalizeColumn(createColumn(), 3.28);
		const bounds = new THREE.Box3().setFromObject(normalized);
		const center = bounds.getCenter(new THREE.Vector3());

		expect(center.x).toBeCloseTo(0);
		expect(center.y).toBeCloseTo(0);
		expect(center.z).toBeCloseTo(0);
		expect(bounds.getSize(new THREE.Vector3()).y).toBeCloseTo(3.28);
	});

	it('preserves source transforms while centering and scaling the wrapper', () => {
		const column = createColumn();
		column.position.set(4, -2, 1);
		column.rotation.y = 0.3;
		column.scale.set(1.2, 2, 0.8);
		const originalPosition = column.position.clone();
		const originalRotation = column.quaternion.clone();
		const originalScale = column.scale.clone();

		const normalized = normalizeColumn(column, 2.9);
		const bounds = new THREE.Box3().setFromObject(normalized);

		expect(bounds.getCenter(new THREE.Vector3()).length()).toBeCloseTo(0);
		expect(bounds.getSize(new THREE.Vector3()).y).toBeCloseTo(2.9);
		expect(column.position.toArray()).toEqual(originalPosition.toArray());
		expect(column.quaternion.toArray()).toEqual(originalRotation.toArray());
		expect(column.scale.toArray()).toEqual(originalScale.toArray());
	});
});
