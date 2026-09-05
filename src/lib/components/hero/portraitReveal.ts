import * as THREE from 'three';
import me from '$lib/images/hero/me.jpeg';
import robot from '$lib/images/hero/me-robot.png';
import depth from '$lib/images/hero/me-depth.png';
import robotDepth from '$lib/images/hero/me-robot-depth.png';
import { createPortraitMaterial, defaults } from './portraitRevealMaterial';

export function createPortraitReveal(canvas: HTMLCanvasElement, onReady: (ready: boolean) => void) {
	const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
	renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
	renderer.toneMapping = THREE.NoToneMapping;
	const scene = new THREE.Scene();
	const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.01, 10);
	camera.position.z = 2;
	let disposed = false;
	let loaded = 0;
	let active = false;
	let visible = true;
	let contextAvailable = true;
	let frame = 0;
	let previousTime = 0;
	const target = new THREE.Vector2(0.5, 0.5);
	const loader = new THREE.TextureLoader();
	function load(url: string) {
		return loader.load(
			url,
			() => {
				loaded += 1;
				if (!disposed && loaded === 4) resize();
			},
			undefined,
			() => onReady(false)
		);
	}
	// Raw image colors preserve the original shader's color treatment.
	const textures = {
		textureMe: load(me),
		textureRobot: load(robot),
		depthMe: load(depth),
		depthRobot: load(robotDepth)
	};
	const material = createPortraitMaterial(textures);
	const geometry = new THREE.PlaneGeometry(2.08, 2.08, 96, 96);
	scene.add(new THREE.Mesh(geometry, material));
	const uniforms = material.uniforms;

	function render(now: number) {
		frame = 0;
		if (disposed || loaded !== 4 || !visible || !contextAvailable || document.hidden) return;
		const delta = Math.min((now - previousTime) / 1000 || 1 / 60, 0.05);
		previousTime = now;
		uniforms.uTime.value += delta;
		uniforms.uMouse.value.lerp(target, 1 - Math.exp(-delta * defaults.mouseDamping));
		const goal = active ? 1 : 0;
		uniforms.uProgress.value +=
			(goal - uniforms.uProgress.value) * (1 - Math.exp(-delta * defaults.revealDamping));
		if (!active && uniforms.uProgress.value < 0.001) uniforms.uProgress.value = 0;
		renderer.render(scene, camera);
		onReady(true);
		if (active || uniforms.uProgress.value > 0 || uniforms.uMouse.value.distanceTo(target) > 0.001)
			wake();
	}
	function wake() {
		if (!frame && !disposed && visible && !document.hidden) frame = requestAnimationFrame(render);
	}
	function resize() {
		const { width, height } = canvas.getBoundingClientRect();
		if (!width || !height || disposed) return;
		renderer.setSize(width, height, false);
		uniforms.uVScale.value = Math.min(1, 0.75 / (width / height));
		uniforms.uVOffset.value = (1 - uniforms.uVScale.value) * 0.62;
		wake();
	}
	const observer = new ResizeObserver(resize);
	observer.observe(canvas);
	const intersection = new IntersectionObserver(([entry]) => {
		visible = entry.isIntersecting;
		wake();
	});
	intersection.observe(canvas);
	document.addEventListener('visibilitychange', wake);
	function contextLost(event: Event) {
		event.preventDefault();
		contextAvailable = false;
		onReady(false);
		cancelAnimationFrame(frame);
		frame = 0;
	}
	function contextRestored() {
		contextAvailable = true;
		resize();
	}
	canvas.addEventListener('webglcontextlost', contextLost);
	canvas.addEventListener('webglcontextrestored', contextRestored);

	return {
		move(x: number, y: number) {
			target.set(x, 1 - y);
			wake();
		},
		setActive(value: boolean) {
			active = value;
			if (!active) target.set(0.5, 0.5);
			wake();
		},
		dispose() {
			disposed = true;
			cancelAnimationFrame(frame);
			observer.disconnect();
			intersection.disconnect();
			document.removeEventListener('visibilitychange', wake);
			canvas.removeEventListener('webglcontextlost', contextLost);
			canvas.removeEventListener('webglcontextrestored', contextRestored);
			geometry.dispose();
			material.dispose();
			Object.values(textures).forEach((texture) => texture.dispose());
			// A later renderer can reuse this canvas after motion preferences change.
			const gl = renderer.getContext();
			gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
			gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
			renderer.dispose();
		}
	};
}
