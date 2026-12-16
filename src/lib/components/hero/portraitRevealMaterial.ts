import * as THREE from 'three';

export const MAX_PORTRAIT_RIPPLES = 4;
export const PORTRAIT_RIPPLE_LIFETIME = 3.2;

export const defaults = {
	depthScale: 0.5,
	revealRadius: 0.36,
	parallaxXY: 0.28,
	parallaxZ: 0.5,
	mouseDamping: 5,
	revealDamping: 2.4,
	mouseRangeX: 2.25,
	mouseRangeY: 1.6,
	depthFocusNear: 0.12,
	depthFocusFar: 0.78,
	depthMixLow: 0.2,
	parallaxXGain: 1.15,
	parallaxYGain: 0.85,
	surfaceDepthWeight: 2.8,
	edgeSoftness: 0.035,
	noiseAmplitude: 0.008,
	saturationBoost: 1.15,
	contrastBoost: 1.05
};

// Both passes use the same cropped depth surface and displacement as the visible portrait.
const surfaceShader = `
 uniform sampler2D uDepth1;
 uniform sampler2D uDepth2;
 uniform vec2 uMouse;
 uniform float uProgress;
 uniform float uDepthScale;
 uniform float uParallaxXY;
 uniform float uParallaxZ;
 uniform float uVScale;
 uniform float uVOffset;
 uniform float uAspect;
 uniform vec2 uMouseRange;
 uniform vec2 uDepthFocusRange;
 uniform float uDepthMixLow;
 uniform vec2 uParallaxAxisGain;
 uniform float uSurfaceDepthWeight;

 vec2 imageUv(vec2 point) {
  return vec2(point.x, point.y * uVScale + uVOffset);
 }
 float surfaceDepth(vec2 point, float level) {
  vec2 uv = imageUv(point);
  return mix(textureLod(uDepth1, uv, level).r, textureLod(uDepth2, uv, level).r, uProgress * 0.3);
 }
 vec3 surfacePoint(vec2 point, float depth) {
  float focus = smoothstep(uDepthFocusRange.x, uDepthFocusRange.y, depth);
  float relief = mix(depth * uDepthMixLow, focus, 0.85);
  // Taper each axis separately so a horizontal drag can't kink hair at the top or bottom.
  vec2 anchor = smoothstep(vec2(0.0), vec2(0.22, 0.15), min(point, 1.0 - point));
  // Start at the flat photo's crop before easing into the raised, overscanned mesh.
  float activation = smoothstep(0.0, 1.0, uProgress);
  float depthScale = uDepthScale * activation;
  vec3 position = vec3((point - 0.5) * mix(2.0, 2.16, activation), 0.0);
  position.xy += (uMouse - 0.5) * uMouseRange * relief * depthScale * anchor * uParallaxXY * uParallaxAxisGain;
  position.z += (relief - 0.25) * depthScale * uParallaxZ;
  position.x *= uAspect;
  return position;
 }
 float surfaceDistance(vec2 origin, vec2 destination, float level) {
  vec3 previous = surfacePoint(origin, surfaceDepth(origin, level));
  float distance = 0.0;
  for (int i = 1; i <= 8; i++) {
   vec2 sampleUv = mix(origin, destination, float(i) / 8.0);
   vec3 point = surfacePoint(sampleUv, surfaceDepth(sampleUv, level));
   vec3 stepVector = point - previous;
   stepVector.z *= uSurfaceDepthWeight;
   distance += length(stepVector) * 0.5;
   previous = point;
  }
  return distance;
 }
`;

const vertexShader = `
 ${surfaceShader}
 varying vec2 vSurfaceUv;
 varying vec2 vBrushUv;
 varying float vRipple;
 uniform vec4 uRipples[${MAX_PORTRAIT_RIPPLES}];
 uniform float uTime;

 // Use the broad shape of the two depth maps (6x8 and 8x12 at mip 7) for motion.
 // Four bilinear reads form a quadratic B-spline with continuous slopes across
 // texels. A sharp hair/wall depth step would flip triangles on a large drag.
 const int motionLevel = 7;
 float filteredDepth(sampler2D depthMap, vec2 uv) {
  vec2 size = vec2(textureSize(depthMap, motionLevel));
  vec2 center = floor(uv * size) + 0.5;
  vec2 f = fract(uv * size);
  vec2 lo = (center - (1.0 - f) * (1.0 - f)) / size;
  vec2 hi = (center + f * f) / size;
  return 0.25 * (
   textureLod(depthMap, lo, float(motionLevel)).r +
   textureLod(depthMap, hi, float(motionLevel)).r +
   textureLod(depthMap, vec2(lo.x, hi.y), float(motionLevel)).r +
   textureLod(depthMap, vec2(hi.x, lo.y), float(motionLevel)).r
  );
 }
 float smoothDepth(vec2 point) {
  vec2 uv = imageUv(point);
  return mix(filteredDepth(uDepth1, uv), filteredDepth(uDepth2, uv), uProgress * 0.3);
 }

 float rippleAt(vec2 point) {
  float wave = 0.0;
  float weight = 0.0;
  for (int i = 0; i < ${MAX_PORTRAIT_RIPPLES}; i++) {
   float age = uTime - uRipples[i].z;
   if (age < 0.0 || age >= ${PORTRAIT_RIPPLE_LIFETIME}) continue;
   float distance = surfaceDistance(uRipples[i].xy, point, float(motionLevel));
   float arrival = age - distance / 0.75;
   if (arrival < 0.0) continue;
   // A damped wave train follows the first front, producing softer reverberations.
   float envelope = smoothstep(0.0, 0.07, arrival) * exp(-arrival * 2.0 - distance * 1.1)
    * (1.0 - smoothstep(2.5, ${PORTRAIT_RIPPLE_LIFETIME}, age));
   weight += envelope * uRipples[i].w;
   wave += sin(arrival * 34.0) * envelope * uRipples[i].w;
  }
  // Normalize overlapping waves without clipping the crests or steepening the slopes.
  return wave / max(1.0, weight);
 }

 void main() {
  vSurfaceUv = uv;
  // Invert the deformed surface projection: the brush sticks to the actual point
  // under the pointer instead of sliding across a flat screen-space circle.
  vec2 brush = clamp(uMouse, 0.0, 1.0);
  for (int i = 0; i < 5; i++) {
   vec3 point = surfacePoint(brush, smoothDepth(brush));
   vec4 clip = projectionMatrix * modelViewMatrix * vec4(point, 1.0);
   vec2 projected = clip.xy / clip.w * 0.5 + 0.5;
   brush = clamp(brush + (uMouse - projected) * 0.8, 0.0, 1.0);
  }
  vBrushUv = brush;
  vec3 point = surfacePoint(uv, smoothDepth(uv));
  vRipple = rippleAt(uv);
  if (abs(vRipple) > 0.0001) {
   // Lift along the local face normal and ease back toward the frame.
   vec2 dx = vec2(0.004, 0.0);
   vec2 dy = vec2(0.0, 0.004);
   vec3 tangentX = surfacePoint(uv + dx, smoothDepth(uv + dx)) - point;
   vec3 tangentY = surfacePoint(uv + dy, smoothDepth(uv + dy)) - point;
   vec3 normal = normalize(cross(tangentX, tangentY));
   normal = normalize(mix(vec3(0.0, 0.0, 1.0), normal, 0.3));
   float edgeFade = 1.0 - smoothstep(0.06, 0.5, length(uv - 0.5));
   point += normal * vRipple * 0.03 * edgeFade;
  }
  gl_Position = projectionMatrix * modelViewMatrix * vec4(point, 1.0);
 }
`;

const fragmentShader = `
 ${surfaceShader}
 uniform sampler2D uTexture1;
 uniform sampler2D uTexture2;
 uniform float uTime;
 uniform float uRevealRadius;
 uniform float uEdgeSoftness;
 uniform float uNoiseAmplitude;
 uniform float uSaturationBoost;
 uniform float uContrastBoost;
 varying vec2 vSurfaceUv;
 varying vec2 vBrushUv;
 varying float vRipple;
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

			vec2 cornerStep = (corner0Offset.x > corner0Offset.y)
				? vec2(1.0, 0.0)
				: vec2(0.0, 1.0);
			vec4 cornerOffsets = corner0Offset.xyxy + simplexConstants.xxzz;
			cornerOffsets.xy -= cornerStep;

			simplexCell = mod289(simplexCell);
			vec3 gradientHash = permute(permute(simplexCell.y + vec3(0.0, cornerStep.y, 1.0))
				+ simplexCell.x + vec3(0.0, cornerStep.x, 1.0));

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
  vec2 uv = imageUv(vSurfaceUv);
  // The reveal keeps finer depth detail around the nose and jaw.
  const float revealLevel = 4.0;
  float distanceAlongSurface = surfaceDistance(vBrushUv, vSurfaceUv, revealLevel);

  float flow = snoise(uv * 9.0 + vec2(uTime * 0.035, -uTime * 0.025));
  float detail = snoise(uv * 22.0 - vec2(uTime * 0.025, 0.0));
  float distanceToEdge = distanceAlongSurface + (flow + detail * 0.3) * uNoiseAmplitude * uProgress
   + vRipple * 0.018;
  float radius = uRevealRadius * uProgress;
  float feather = max(uEdgeSoftness, fwidth(distanceToEdge) * 1.5);
  float mask = (1.0 - smoothstep(radius - feather, radius + feather, distanceToEdge)) * uProgress;

  // The hairlines differ slightly. Keep the original strands wherever either portrait meets the wall.
  float foreground = min(textureLod(uDepth1, uv, revealLevel).r, textureLod(uDepth2, uv, revealLevel).r);
  mask *= smoothstep(0.32, 0.48, foreground);

  vec3 rgb = mix(texture2D(uTexture1, uv).rgb, texture2D(uTexture2, uv).rgb, mask);
  rgb += vRipple * vec3(0.16, 0.20, 0.23);
  float luminance = dot(rgb, vec3(0.299, 0.587, 0.114));
  vec3 enhanced = mix(vec3(luminance), rgb, uSaturationBoost);
  enhanced = (enhanced - 0.5) * uContrastBoost + 0.5;
  rgb = mix(rgb, enhanced, smoothstep(0.0, 1.0, uProgress));
  // Let the native photo show through at rest. The canvas uses premultiplied alpha.
  gl_FragColor = vec4(clamp(rgb, 0.0, 1.0), 1.0) * smoothstep(0.0, 0.1, uProgress);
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
			uRipples: {
				value: Array.from(
					{ length: MAX_PORTRAIT_RIPPLES },
					() => new THREE.Vector4(0.5, 0.5, -100, 0)
				)
			},
			uAspect: { value: 1 },
			uVScale: { value: 1 },
			uVOffset: { value: 0 },
			uMouseRange: { value: new THREE.Vector2(defaults.mouseRangeX, defaults.mouseRangeY) },
			uDepthFocusRange: {
				value: new THREE.Vector2(defaults.depthFocusNear, defaults.depthFocusFar)
			},
			uParallaxAxisGain: {
				value: new THREE.Vector2(defaults.parallaxXGain, defaults.parallaxYGain)
			},
			...Object.fromEntries(
				Object.entries(defaults).map(([key, value]) => [
					`u${key[0].toUpperCase()}${key.slice(1)}`,
					{ value }
				])
			)
		},
		vertexShader,
		fragmentShader,
		side: THREE.DoubleSide
	});
}
