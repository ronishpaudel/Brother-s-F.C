import * as THREE from 'three';

/**
 * Clean, Compact, Understated Hero Stadium Flare Fumes (Red / Black / White)
 * Smaller, simpler corner smoke wisps that frame the hero edges subtly without overpowering the photo.
 */
export function initHeroAmbientScene(canvas) {
  if (!canvas) return null;

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    premultipliedAlpha: false,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  const uniforms = {
    uTime: { value: 0 },
    uResolution: { value: new THREE.Vector2(1, 1) },
    uPointer: { value: new THREE.Vector2(0.5, 0.5) },
  };

  const vertexShader = /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = vec4(position.xy, 0.0, 1.0);
    }
  `;

  const fragmentShader = /* glsl */ `
    precision highp float;

    varying vec2 vUv;
    uniform float uTime;
    uniform vec2 uResolution;
    uniform vec2 uPointer;

    vec2 hash22(vec2 p) {
      p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
      return -1.0 + 2.0 * fract(sin(p) * 43758.5453123);
    }

    float gnoise(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);

      float a = dot(hash22(i + vec2(0.0, 0.0)), f - vec2(0.0, 0.0));
      float b = dot(hash22(i + vec2(1.0, 0.0)), f - vec2(1.0, 0.0));
      float c = dot(hash22(i + vec2(0.0, 1.0)), f - vec2(0.0, 1.0));
      float d = dot(hash22(i + vec2(1.0, 1.0)), f - vec2(1.0, 1.0));

      return mix(mix(a, b, u.x), mix(c, d, u.x), u.y) * 0.5 + 0.5;
    }

    // Simple 4-octave soft smoke FBM
    float fbm(vec2 p) {
      float sum = 0.0;
      float amp = 0.52;
      mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
      for (int i = 0; i < 4; i++) {
        sum += amp * gnoise(p);
        p = rot * p * 2.05 + vec2(2.1, 4.3);
        amp *= 0.48;
      }
      return sum;
    }

    void main() {
      vec2 aspect = vec2(uResolution.x / max(uResolution.y, 1.0), 1.0);
      vec2 uv = (vUv - 0.5) * aspect;
      vec2 ptr = (uPointer - 0.5) * 0.08;
      float t = uTime * 0.085;

      // Single clean domain warp for simple, silky, uncluttered smoke wisps
      vec2 p = (uv + ptr) * 2.35;
      vec2 warp = vec2(
        fbm(p + vec2(0.0, -t * 1.1)),
        fbm(p + vec2(4.1, 1.6 - t * 0.8))
      );

      float smoke = smoothstep(0.42, 0.82, fbm(p + 1.65 * warp - vec2(0.0, t * 0.5)));
      float fineWisp = smoothstep(0.52, 0.86, fbm(p * 1.8 - 1.2 * warp - vec2(t * 0.25, t * 0.9)));

      // Compact, smaller emitters tucked strictly into the outer corners
      float brCorner = exp(-pow(length((vUv - vec2(0.97, 0.05)) * vec2(2.2, 2.5)), 2.0) * 2.2);
      float blCorner = exp(-pow(length((vUv - vec2(0.04, 0.05)) * vec2(2.3, 2.6)), 2.0) * 2.4);
      float trCorner = exp(-pow(length((vUv - vec2(0.94, 0.92)) * vec2(2.1, 2.4)), 2.0) * 2.4);
      float lowTrim = smoothstep(0.22, 0.0, vUv.y);

      vec3 sootBlack = vec3(0.04, 0.045, 0.055);
      vec3 crimson = vec3(0.82, 0.06, 0.17);
      vec3 whiteMist = vec3(0.95, 0.96, 0.98);

      float redAmt = smoke * (0.72 * brCorner + 0.62 * blCorner + 0.16 * lowTrim);
      float whiteAmt = fineWisp * (0.42 * trCorner + 0.14 * brCorner);
      float darkAmt = smoke * (0.38 * lowTrim);

      vec3 col = sootBlack;
      col = mix(col, crimson, clamp(redAmt * 2.2, 0.0, 1.0));
      col = mix(col, whiteMist, clamp(whiteAmt * 1.5 * (1.0 - redAmt), 0.0, 0.85));

      float alpha = clamp(redAmt * 0.52 + whiteAmt * 0.34 + darkAmt * 0.36, 0.0, 0.42);

      gl_FragColor = vec4(col, alpha);
    }
  `;

  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader,
    fragmentShader,
    transparent: true,
    depthWrite: false,
    depthTest: false,
  });

  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
  scene.add(quad);

  const targetPointer = new THREE.Vector2(0.5, 0.5);

  window.addEventListener(
    'pointermove',
    (e) => {
      targetPointer.set(
        e.clientX / Math.max(window.innerWidth, 1),
        1.0 - e.clientY / Math.max(window.innerHeight, 1)
      );
    },
    { passive: true }
  );

  function resize() {
    const parent = canvas.parentElement;
    if (!parent) return;
    const width = parent.clientWidth || window.innerWidth;
    const height = parent.clientHeight || window.innerHeight;
    renderer.setSize(width, height, false);
    uniforms.uResolution.value.set(width, height);
    renderer.render(scene, camera);
  }

  resize();
  const ro = new ResizeObserver(resize);
  ro.observe(canvas.parentElement);

  let isVisible = true;
  const visObserver = new IntersectionObserver(
    (entries) => {
      isVisible = entries[0]?.isIntersecting ?? true;
    },
    { rootMargin: '200px 0px', threshold: 0.01 }
  );
  visObserver.observe(canvas);

  const clock = new THREE.Clock();

  function animate() {
    requestAnimationFrame(animate);
    if (!isVisible) return;

    if (!prefersReducedMotion) {
      uniforms.uTime.value = clock.getElapsedTime();
    }

    uniforms.uPointer.value.lerp(targetPointer, 0.035);
    renderer.render(scene, camera);
  }

  animate();
}
