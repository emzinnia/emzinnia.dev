import * as THREE from 'three';

// Removing an object from the scene leaves its GPU resources allocated.
export function disposeObject(object: THREE.Object3D) {
	object.traverse((child) => {
		if (!(child instanceof THREE.Mesh)) return;

		child.geometry.dispose();
		for (const material of [child.material].flat()) {
			for (const value of Object.values(material)) {
				if (value instanceof THREE.Texture) value.dispose();
			}
			material.dispose();
		}
	});
}
