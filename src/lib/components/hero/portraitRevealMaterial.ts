// Restored from ae4f909's Hero3DScene: depth parallax, liquid reveal, ripples and caustics.
import * as THREE from 'three';

export const defaults = {
	depthScale: 0.18,
	revealRadius: 0.3,
	parallaxXY: 0.2,
	parallaxZ: 0.45,
	splatStretch: 1.9,
	splatCompress: 0.45,
	depthBulge: 0.24,
	contourOffset: 0.32,
	blobAmplitude: 0.02,
	noiseAmplitude: 0.028,
	contourInfluence: 0.38,
	edgeSoftness: 0.09,
	saturationBoost: 1.15,
	contrastBoost: 1.05,
	rippleSpeed: 0.65,
	rippleFrequency: 9.5,
	rippleAmplitude: 0.009,
	causticScale: 8.0,
	causticSpeed: 0.35,
	causticIntensity: 0.08,
	waterDistortion: 0.00045,
	mouseDamping: 3.2,
	revealDamping: 2.4,
	mouseRangeX: 2.25,
	mouseRangeY: 1.6,
	depthFocusNear: 0.15,
	depthFocusFar: 0.95,
	depthMixLow: 0.45,
	parallaxXGain: 1.15,
	parallaxYGain: 0.85,
	rippleEdgeInfluence: 0.35,
	edgeRippleStrength: 1.25
};

const vertexShader = `
		uniform sampler2D uDepth1;
		uniform sampler2D uDepth2;
		uniform vec2 uMouse;
		uniform float uProgress;
		uniform float uTime;
		uniform float uDepthScale;
		uniform float uParallaxXY;
		uniform float uParallaxZ;
		uniform float uVScale;
		uniform float uVOffset;
		uniform vec2 uMouseRange;
		uniform vec2 uDepthFocusRange;
		uniform float uDepthMixLow;
		uniform vec2 uParallaxAxisGain;

		varying vec2 vUv;
		varying vec2 vRawUv;
		varying float vDepth;

		void main() {
			vRawUv = uv; // Raw UV for mouse distance calculations

			// Apply UV transformation for "cover" behavior
			// U (horizontal): full width of image
			// V (vertical): only see a portion, offset to show face
			vUv = vec2(uv.x, uv.y * uVScale + uVOffset);

			// Sample depth from both maps using scaled UVs
			float depth1 = texture2D(uDepth1, vUv).r;
			float depth2 = texture2D(uDepth2, vUv).r;

			// Mix depths based on reveal progress
			float depth = mix(depth1, depth2, uProgress * 0.3);
			vDepth = depth;

			// Bias the interaction toward lateral motion so the head feels like it turns
			vec2 mouseOffset = (uMouse - 0.5) * uMouseRange;

			// Lean on the closer depth values so the face turns more than the background
			float depthFocus = smoothstep(uDepthFocusRange.x, uDepthFocusRange.y, depth);
			float parallaxStrength = mix(depth * uDepthMixLow, depth, depthFocus) * uDepthScale;
			vec3 displaced = position;
			displaced.x += mouseOffset.x * parallaxStrength * uParallaxXY * uParallaxAxisGain.x;
			displaced.y += mouseOffset.y * parallaxStrength * uParallaxXY * uParallaxAxisGain.y;
			displaced.z += depthFocus * depth * uDepthScale * uParallaxZ;

			gl_Position = projectionMatrix * modelViewMatrix * vec4(displaced, 1.0);
		}
	`;

const fragmentShader = `
		uniform sampler2D uTexture1;
		uniform sampler2D uTexture2;
		uniform sampler2D uDepth1;
		uniform sampler2D uDepth2;
		uniform vec2 uMouse;
		uniform float uProgress;
		uniform float uTime;
		uniform float uRevealRadius;
		uniform float uSplatStretch;
		uniform float uSplatCompress;
		uniform float uDepthBulge;
		uniform float uContourOffset;
		uniform float uBlobAmplitude;
		uniform float uNoiseAmplitude;
		uniform float uContourInfluence;
		uniform float uEdgeSoftness;
		uniform float uSaturationBoost;
		uniform float uContrastBoost;
		// Water effect uniforms
		uniform float uRippleSpeed;
		uniform float uRippleFrequency;
		uniform float uRippleAmplitude;
		uniform float uCausticScale;
		uniform float uCausticSpeed;
		uniform float uCausticIntensity;
		uniform float uWaterDistortion;
		uniform float uRippleEdgeInfluence;
		uniform float uEdgeRippleStrength;

		varying vec2 vUv;
		varying vec2 vRawUv;
		varying float vDepth;

		// Simplex noise for organic blob shape
		vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
		vec2 mod289(vec2 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
		vec3 permute(vec3 x) { return mod289(((x*34.0)+1.0)*x); }

		float snoise(vec2 v) {
			// Standard 2D simplex-noise constants for skewing the grid and
			// mapping hashed lattice values into pseudo-random gradients.
			const vec4 simplexConstants = vec4(0.211324865405187, 0.366025403784439,
				-0.577350269189626, 0.024390243902439);
			vec2 simplexCell = floor(v + dot(v, simplexConstants.yy));
			vec2 corner0Offset = v - simplexCell + dot(simplexCell, simplexConstants.xx);

			// Choose which neighboring corner comes second inside this simplex triangle.
			vec2 cornerStep = (corner0Offset.x > corner0Offset.y)
				? vec2(1.0, 0.0)
				: vec2(0.0, 1.0);
			vec4 cornerOffsets = corner0Offset.xyxy + simplexConstants.xxzz;
			cornerOffsets.xy -= cornerStep;

			// Hash the three corners so each one gets a stable gradient direction.
			simplexCell = mod289(simplexCell);
			vec3 gradientHash = permute(permute(simplexCell.y + vec3(0.0, cornerStep.y, 1.0))
				+ simplexCell.x + vec3(0.0, cornerStep.x, 1.0));

			// Weight each corner contribution based on its distance from the sample point.
			vec3 cornerFalloff = max(0.5 - vec3(
				dot(corner0Offset, corner0Offset),
				dot(cornerOffsets.xy, cornerOffsets.xy),
				dot(cornerOffsets.zw, cornerOffsets.zw)
			), 0.0);
			cornerFalloff = cornerFalloff * cornerFalloff;
			cornerFalloff = cornerFalloff * cornerFalloff;

			vec3 gradientX = 2.0 * fract(gradientHash * simplexConstants.www) - 1.0;
			vec3 gradientY = abs(gradientX) - 0.5;
			vec3 gradientSnap = floor(gradientX + 0.5);
			vec3 gradientBase = gradientX - gradientSnap;
			cornerFalloff *= 1.79284291400159
				- 0.85373472095314 * (gradientBase * gradientBase + gradientY * gradientY);

			vec3 cornerContribution;
			cornerContribution.x = gradientBase.x * corner0Offset.x + gradientY.x * corner0Offset.y;
			cornerContribution.yz =
				gradientBase.yz * cornerOffsets.xz + gradientY.yz * cornerOffsets.yw;
			return 130.0 * dot(cornerFalloff, cornerContribution);
		}

		void main() {
			// ===== UNDERWATER UV DISTORTION =====
			// Create flowing water distortion before sampling textures
			vec2 waterOffset = vec2(
				snoise(vUv * 3.0 + vec2(uTime * 0.2, 0.0)),
				snoise(vUv * 3.0 + vec2(100.0, uTime * 0.15))
			) * uWaterDistortion * uProgress;

			// Apply distortion to UVs
			vec2 distortedUv = vUv + waterOffset;

			// Sample both textures using distorted UVs
			vec4 color1 = texture2D(uTexture1, distortedUv);
			vec4 color2 = texture2D(uTexture2, distortedUv);

			// Sample depth at this fragment (closer objects = higher value = lighter in depth map)
			float depth = texture2D(uDepth1, distortedUv).r;

			// Calculate depth gradient for edge warping
			// Sample neighboring depth values to get the surface normal direction
			float texelSize = 0.005;
			float depthLeft = texture2D(uDepth1, distortedUv - vec2(texelSize, 0.0)).r;
			float depthRight = texture2D(uDepth1, distortedUv + vec2(texelSize, 0.0)).r;
			float depthUp = texture2D(uDepth1, distortedUv + vec2(0.0, texelSize)).r;
			float depthDown = texture2D(uDepth1, distortedUv - vec2(0.0, texelSize)).r;

			// Depth gradient (surface normal in screen space)
			vec2 depthGradient = vec2(depthRight - depthLeft, depthUp - depthDown);
			float gradientStrength = length(depthGradient);
			vec2 gradientDir = gradientStrength > 0.001 ? normalize(depthGradient) : vec2(1.0, 0.0);

			// Calculate distance from mouse (using raw UVs for consistent mouse tracking)
			vec2 toMouse = vRawUv - uMouse;
			float baseDist = length(toMouse);
			float baseAngle = atan(toMouse.y, toMouse.x);

			// ===== 3D SPLAT EFFECT - BLOB WARPS ONTO SURFACE =====

			// The blob "splats" onto the 3D surface like paint
			// It stretches along the surface slope and compresses where facing camera

			// 1. Calculate surface orientation from depth gradient
			// gradientDir points "downhill" on the depth surface
			vec2 perpDir = vec2(-gradientDir.y, gradientDir.x); // Along contour lines

			// 2. Project toMouse vector onto surface orientation
			// Split into component along gradient (into/out of surface) and along contour
			float alongGradient = dot(toMouse, gradientDir);
			float alongContour = dot(toMouse, perpDir);

			// 3. SPLAT DISTORTION: stretch along contours, compress along gradient
			// This simulates the blob being "painted" onto the angled surface
			float splatStretchVal = 1.0 + gradientStrength * uSplatStretch * uProgress;
			float splatCompressVal = 1.0 - gradientStrength * uSplatCompress * uProgress;

			// Reconstruct with splat distortion
			vec2 splatCoords = perpDir * alongContour * splatStretchVal
			                 + gradientDir * alongGradient * splatCompressVal;

			// 4. Depth-based bulging - closer areas expand outward
			float depthBulgeVal = (depth - 0.5) * uDepthBulge * uProgress;
			splatCoords *= (1.0 - depthBulgeVal);

			// 5. Gentle offset along depth contours
			splatCoords += depthGradient * uContourOffset * uProgress;

			float dist = length(splatCoords);
			float angle = atan(splatCoords.y, splatCoords.x);

			// ===== RIPPLE WAVES =====
			// Concentric waves emanating outward from mouse position
			float ripplePhase = baseDist * uRippleFrequency - uTime * uRippleSpeed;
			float ripple = sin(ripplePhase) * uRippleAmplitude * uProgress;
			// Secondary ripple for more complex water surface
			float ripple2 = sin(ripplePhase * 1.7 + 1.0) * uRippleAmplitude * 0.5 * uProgress;
			float totalRipple = ripple + ripple2;

			// ===== FLUID EDGE - ENHANCED WATERY BLOB SHAPE =====

			// Multiple layers of flowing noise for liquid edge
			float blob = 0.0;

			// Primary flowing wave - slow undulation
			blob += sin(angle * 1.0 + uTime * 0.25) * uBlobAmplitude;
			blob += sin(angle * 2.0 - uTime * 0.18 + depth * 1.5) * (uBlobAmplitude * 0.67);

			// Layered noise for fluid turbulence
			blob += snoise(vec2(angle * 0.8 + uTime * 0.15, dist * 1.5)) * uNoiseAmplitude;
			blob += snoise(vec2(angle * 1.5 - uTime * 0.2, dist * 2.5 + uTime * 0.1)) * uNoiseAmplitude * 0.6;
			blob += snoise(vec2(angle * 2.5 + uTime * 0.3, dist * 4.0)) * uNoiseAmplitude * 0.3;

			// Depth-aware contouring - blob edge follows 3D form
			float contourInfluenceVal = gradientStrength * uContourInfluence;
			blob += contourInfluenceVal * sin(angle * 1.5 + depth * 3.0 + uTime * 0.25);

			// Add ripple influence to blob edge for watery feel
			blob += totalRipple * uRippleEdgeInfluence;

			// Blob-distorted distance with ripple influence
			float blobDist = dist + blob * uProgress + totalRipple;

			// Create blob mask - soft edge with ripple modulation
			float revealSize = uRevealRadius * uProgress;
			float edgeSoftnessModulated = uEdgeSoftness + abs(totalRipple) * uEdgeRippleStrength;
			float mask = (1.0 - smoothstep(revealSize - edgeSoftnessModulated, revealSize + edgeSoftnessModulated, blobDist)) * uProgress;

			// Mix textures with depth-warped blob mask
			vec4 finalColor = mix(color1, color2, mask);

			// ===== CAUSTIC LIGHT PATTERNS =====
			// Shimmering light like sunlight through water
			float caustic1 = snoise(distortedUv * uCausticScale + vec2(uTime * uCausticSpeed, 0.0));
			float caustic2 = snoise(distortedUv * uCausticScale * 1.3 + vec2(0.0, uTime * uCausticSpeed * 0.8));
			float caustic3 = snoise(distortedUv * uCausticScale * 0.7 - vec2(uTime * uCausticSpeed * 0.5, uTime * uCausticSpeed * 0.3));

			// Combine caustics with sharp bright spots
			float causticPattern = caustic1 * caustic2 + caustic2 * caustic3;
			causticPattern = pow(abs(causticPattern), 1.5) * uCausticIntensity;

			// Apply caustics mainly to revealed area (robot texture)
			vec3 rgb = finalColor.rgb;
			rgb += causticPattern * mask * uProgress * vec3(0.9, 0.95, 1.0);

			// Color correction for accurate reproduction
			// Boost saturation to match source vibrancy
			float luminance = dot(rgb, vec3(0.299, 0.587, 0.114));
			rgb = mix(vec3(luminance), rgb, uSaturationBoost);

			// Contrast adjustment
			rgb = (rgb - 0.5) * uContrastBoost + 0.5;

			// Ensure colors stay in valid range
			rgb = clamp(rgb, 0.0, 1.0);

			gl_FragColor = vec4(rgb, finalColor.a);
		}
	`;

export function createPortraitMaterial(textures: {
	textureMe: THREE.Texture;
	textureRobot: THREE.Texture;
	depthMe: THREE.Texture;
	depthRobot: THREE.Texture;
}) {
	return new THREE.ShaderMaterial({
		uniforms: {
			uTexture1: { value: textures.textureMe },
			uTexture2: { value: textures.textureRobot },
			uDepth1: { value: textures.depthMe },
			uDepth2: { value: textures.depthRobot },
			uMouse: { value: new THREE.Vector2(0.5, 0.5) },
			uProgress: { value: 0 },
			uTime: { value: 0 },
			// Tweakable parameters
			uDepthScale: { value: defaults.depthScale },
			uRevealRadius: { value: defaults.revealRadius },
			uParallaxXY: { value: defaults.parallaxXY },
			uParallaxZ: { value: defaults.parallaxZ },
			uSplatStretch: { value: defaults.splatStretch },
			uSplatCompress: { value: defaults.splatCompress },
			uDepthBulge: { value: defaults.depthBulge },
			uContourOffset: { value: defaults.contourOffset },
			uBlobAmplitude: { value: defaults.blobAmplitude },
			uNoiseAmplitude: { value: defaults.noiseAmplitude },
			uContourInfluence: { value: defaults.contourInfluence },
			uEdgeSoftness: { value: defaults.edgeSoftness },
			uSaturationBoost: { value: defaults.saturationBoost },
			uContrastBoost: { value: defaults.contrastBoost },
			// UV scale/offset for "cover" behavior
			uVScale: { value: 1 },
			uVOffset: { value: 0 },
			// Water effect uniforms
			uRippleSpeed: { value: defaults.rippleSpeed },
			uRippleFrequency: { value: defaults.rippleFrequency },
			uRippleAmplitude: { value: defaults.rippleAmplitude },
			uCausticScale: { value: defaults.causticScale },
			uCausticSpeed: { value: defaults.causticSpeed },
			uCausticIntensity: { value: defaults.causticIntensity },
			uWaterDistortion: { value: defaults.waterDistortion },
			uMouseRange: { value: new THREE.Vector2(defaults.mouseRangeX, defaults.mouseRangeY) },
			uDepthFocusRange: {
				value: new THREE.Vector2(defaults.depthFocusNear, defaults.depthFocusFar)
			},
			uDepthMixLow: { value: defaults.depthMixLow },
			uParallaxAxisGain: {
				value: new THREE.Vector2(defaults.parallaxXGain, defaults.parallaxYGain)
			},
			uRippleEdgeInfluence: { value: defaults.rippleEdgeInfluence },
			uEdgeRippleStrength: { value: defaults.edgeRippleStrength }
		},
		vertexShader,
		fragmentShader,
		transparent: true,
		side: THREE.DoubleSide
	});
}
