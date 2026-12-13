import * as THREE from 'three';

export function normalizeColumn(column: THREE.Object3D, targetHeight: number): THREE.Group {
	const normalized = new THREE.Group();
	normalized.add(column);

	const bounds = new THREE.Box3().setFromObject(normalized);
	const center = bounds.getCenter(new THREE.Vector3());
	const height = bounds.getSize(new THREE.Vector3()).y;
	const scale = targetHeight / (height || 1);

	normalized.scale.setScalar(scale);
	// Translation is not affected by an object's own scale, so scale the center too.
	normalized.position.copy(center).multiplyScalar(-scale);

	return normalized;
}
