import * as THREE from 'three';
import depth from '$lib/images/hero/me-depth.png';
import robotDepth from '$lib/images/hero/me-robot-depth.png';
import {
	createPortraitMaterial,
	defaults,
	MAX_PORTRAIT_RIPPLES,
	PORTRAIT_RIPPLE_LIFETIME
} from './portraitRevealMaterial';

export function createPortraitReveal(
	canvas: HTMLCanvasElement,
	portraitImage: HTMLImageElement,
	robotImage: HTMLImageElement,
	onReady: (ready: boolean) => void
) {
	const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
	renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
	renderer.toneMapping = THREE.NoToneMapping;
	const scene = new THREE.Scene();
	const camera = new THREE.PerspectiveCamera(45, 1, 0.01, 10);
	// A two-unit-tall view at the wall plane, with real perspective for the raised face.
	camera.position.z = 1 / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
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
				if (!disposed && loaded === 2) resize();
			},
			undefined,
			() => onReady(false)
		);
	}
	// Reuse the two decoded portraits in the DOM. Only the depth maps need a loader.
	function portraitTexture(image: HTMLImageElement) {
		const texture = new THREE.Texture(image);
		texture.needsUpdate = true;
		return texture;
	}
	const textures = {
		textureMe: portraitTexture(portraitImage),
		textureRobot: portraitTexture(robotImage),
		depthMe: load(depth),
		depthRobot: load(robotDepth)
	};
	const material = createPortraitMaterial(textures);
	const planeSize = 2 * (1 + defaults.hoverZoom);
	const geometry = new THREE.PlaneGeometry(planeSize, planeSize, 160, 160);
	const portrait = new THREE.Mesh(geometry, material);
	scene.add(portrait);
	const uniforms = material.uniforms;
	let nextRipple = 0;
	let rippleEndsAt = -1;
	// Pick the actual rendered UV once per click, including perspective and active waves.
	// Storing that UV keeps the origin attached to the face when the cursor moves away.
	const pickTarget = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: true });
	const pickPixel = new Uint8Array(4);
	const pickMaterial = new THREE.ShaderMaterial({
		uniforms,
		vertexShader: material.vertexShader,
		fragmentShader: `
			varying vec2 vSurfaceUv;
			void main() {
				vec2 encoded = clamp(vSurfaceUv, 0.0, 1.0) * 255.0;
				gl_FragColor = vec4(floor(encoded) / 255.0, fract(encoded));
			}
		`,
		side: THREE.DoubleSide
	});

	function render(now: number) {
		frame = 0;
		if (disposed || loaded !== 2 || !visible || !contextAvailable || document.hidden) return;
		const delta = previousTime ? Math.min((now - previousTime) / 1000, 0.05) : 0;
		previousTime = now;
		uniforms.uTime.value += delta;
		uniforms.uMouse.value.lerp(target, 1 - Math.exp(-delta * defaults.mouseDamping));
		const goal = active ? 1 : 0;
		uniforms.uProgress.value +=
			(goal - uniforms.uProgress.value) * (1 - Math.exp(-delta * defaults.revealDamping));
		if (!active && uniforms.uProgress.value < 0.001) uniforms.uProgress.value = 0;
		renderer.render(scene, camera);
		onReady(true);
		if (
			active ||
			uniforms.uProgress.value > 0 ||
			uniforms.uMouse.value.distanceTo(target) > 0.001 ||
			uniforms.uTime.value < rippleEndsAt
		) {
			wake();
		} else {
			previousTime = 0;
		}
	}
	function wake() {
		if (!frame && !disposed && visible && !document.hidden) frame = requestAnimationFrame(render);
	}
	function resize() {
		const { width, height } = canvas.getBoundingClientRect();
		if (!width || !height || disposed) return;
		renderer.setSize(width, height, false);
		camera.aspect = width / height;
		camera.updateProjectionMatrix();
		uniforms.uAspect.value = camera.aspect;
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
		ripple(x: number, y: number) {
			if (disposed || loaded !== 2 || !contextAvailable) return;
			const previousTarget = renderer.getRenderTarget();
			const aspect = camera.aspect;
			try {
				camera.setViewOffset(
					canvas.width,
					canvas.height,
					Math.min(canvas.width - 1, Math.max(0, Math.floor(x * canvas.width))),
					Math.min(canvas.height - 1, Math.max(0, Math.floor(y * canvas.height))),
					1,
					1
				);
				portrait.material = pickMaterial;
				renderer.setRenderTarget(pickTarget);
				renderer.render(scene, camera);
				renderer.readRenderTargetPixels(pickTarget, 0, 0, 1, 1, pickPixel);
			} finally {
				portrait.material = material;
				camera.clearViewOffset();
				camera.aspect = aspect;
				camera.updateProjectionMatrix();
				renderer.setRenderTarget(previousTarget);
			}
			const u = pickPixel[0] / 255 + pickPixel[2] / 65025;
			const v = pickPixel[1] / 255 + pickPixel[3] / 65025;
			uniforms.uRipples.value[nextRipple].set(u, v, uniforms.uTime.value, 1);
			nextRipple = (nextRipple + 1) % MAX_PORTRAIT_RIPPLES;
			rippleEndsAt = uniforms.uTime.value + PORTRAIT_RIPPLE_LIFETIME;
			wake();
		},
		move(x: number, y: number) {
			// Captured touch and pen drags can continue outside the portrait.
			target.set(x, 1 - y).clampScalar(0, 1);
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
			pickMaterial.dispose();
			pickTarget.dispose();
			Object.values(textures).forEach((texture) => texture.dispose());
			// A later renderer can reuse this canvas after motion preferences change.
			const gl = renderer.getContext();
			gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
			gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
			renderer.dispose();
		}
	};
}
