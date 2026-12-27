import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

/**
 * Procedural 2K torso fabric texture:
 * - Crisp Kit White (#F6F6F4) with subtle woven diamond mesh
 * - Clean crimson shoulder yoke strictly confined above the armholes (zero side-seam bleed)
 * - Front chest athletic number + subtle circular BFC crest
 * - Back KHAJURA-4 · BANKE, BROTHERS FC, large squad number, crimson accent bar
 */
let cachedBadgeImg = null;
let badgeImgPromise = null;

function loadClubBadgeImage() {
  if (cachedBadgeImg) return Promise.resolve(cachedBadgeImg);
  if (!badgeImgPromise) {
    badgeImgPromise = new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        cachedBadgeImg = img;
        resolve(img);
      };
      img.onerror = () => resolve(null);
      img.src = '/images/brothers-badge.png';
    });
  }
  return badgeImgPromise;
}

function createTorsoTextures(squadNumber = '19') {
  const width = 2048;
  const height = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  // Crisp Kit White base
  ctx.fillStyle = '#f6f6f4';
  ctx.fillRect(0, 0, width, height);

  // Woven athletic diamond polyester mesh
  ctx.fillStyle = 'rgba(20, 22, 26, 0.042)';
  const step = 16;
  for (let y = 0; y < height; y += step) {
    for (let x = 0; x < width; x += step) {
      const off = (y / step) % 2 === 0 ? 0 : step / 2;
      ctx.beginPath();
      ctx.moveTo(x + off, y - 4);
      ctx.lineTo(x + off + 4, y);
      ctx.lineTo(x + off, y + 4);
      ctx.lineTo(x + off - 4, y);
      ctx.closePath();
      ctx.fill();
    }
  }

  // Subtle side-panel athletic shadow (pure white/cool gray — zero red bleed)
  const drawSeamShadow = (cx, halfSpan) => {
    const g = ctx.createLinearGradient(cx - halfSpan, 0, cx + halfSpan, 0);
    g.addColorStop(0, 'rgba(17, 18, 20, 0)');
    g.addColorStop(0.5, 'rgba(17, 18, 20, 0.065)');
    g.addColorStop(1, 'rgba(17, 18, 20, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(cx - halfSpan, 0, halfSpan * 2, height);
  };
  drawSeamShadow(0, 76);
  drawSeamShadow(width / 2, 76);
  drawSeamShadow(width, 76);

  // Bold Crimson Shoulder Stripes strictly along top shoulder yoke (top ~14% of torso UV)
  // Front spans x in [0..1024] (center 512); Back spans x in [1024..2048] (center 1536)
  const drawShoulderPanels = (offsetX) => {
    ctx.fillStyle = '#c8102e';
    // Left shoulder stripe (from side seam x=offsetX inward toward collar)
    ctx.beginPath();
    ctx.moveTo(offsetX, 0);
    ctx.lineTo(offsetX + 355, 0);
    ctx.lineTo(offsetX + 310, 96);
    ctx.lineTo(offsetX, 152);
    ctx.closePath();
    ctx.fill();

    // Right shoulder stripe (from right seam x=offsetX+1024 inward toward collar)
    ctx.beginPath();
    ctx.moveTo(offsetX + 1024, 0);
    ctx.lineTo(offsetX + 1024 - 355, 0);
    ctx.lineTo(offsetX + 1024 - 310, 96);
    ctx.lineTo(offsetX + 1024, 152);
    ctx.closePath();
    ctx.fill();
  };
  drawShoulderPanels(0);
  drawShoulderPanels(1024);

  // Subtle hem stitch detail along bottom
  ctx.save();
  ctx.strokeStyle = 'rgba(17, 18, 20, 0.14)';
  ctx.lineWidth = 3;
  ctx.setLineDash([9, 6]);
  ctx.beginPath();
  ctx.moveTo(0, height - 24);
  ctx.lineTo(width, height - 24);
  ctx.stroke();
  ctx.restore();

  // FRONT HALF (center x = 512)
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Iconic centered bold black chest squad number (matches reference kit #19)
  ctx.fillStyle = '#121316';
  ctx.font = '800 185px "Barlow Condensed", Impact, sans-serif';
  ctx.fillText(squadNumber, 512, 415);

  // Crisp circular Brothers FC official crest badge on left chest (viewer right x = 696)
  const bx = 696;
  const by = 272;
  const badgeRadius = 38;
  const drawChestBadge = (img) => {
    ctx.save();
    ctx.beginPath();
    ctx.arc(bx, by, badgeRadius, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    if (img) {
      ctx.clip();
      ctx.drawImage(img, bx - badgeRadius, by - badgeRadius, badgeRadius * 2, badgeRadius * 2);
    } else {
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = '#121316';
      ctx.stroke();
      ctx.fillStyle = '#121316';
      ctx.font = '800 18px "Barlow Condensed", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('BFC', bx, by + 1);
    }
    ctx.restore();
  };

  drawChestBadge(cachedBadgeImg);
  ctx.restore();

  // BACK HALF (center x = 1536)
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.fillStyle = '#c8102e';
  ctx.font = '700 22px "DM Sans", sans-serif';
  ctx.fillText('KHAJURA-4 · BANKE', 1536, 152);

  ctx.fillStyle = '#121316';
  ctx.font = '800 66px "Barlow Condensed", Impact, sans-serif';
  ctx.fillText('BROTHERS FC', 1536, 238);

  ctx.font = '800 360px "Barlow Condensed", Impact, sans-serif';
  ctx.fillText(squadNumber, 1536, 515);

  ctx.fillStyle = '#c8102e';
  ctx.fillRect(1458, 725, 156, 9);
  ctx.restore();

  // Woven diamond fabric bump map
  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = 512;
  bumpCanvas.height = 512;
  const bCtx = bumpCanvas.getContext('2d');
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, 512, 512);
  bCtx.fillStyle = '#a6a6a6';
  for (let y = 0; y < 512; y += 8) {
    for (let x = 0; x < 512; x += 8) {
      const off = (y / 8) % 2 === 0 ? 0 : 4;
      bCtx.fillRect(x + off, y, 3, 3);
    }
  }

  const colorMap = new THREE.CanvasTexture(canvas);
  colorMap.colorSpace = THREE.SRGBColorSpace;
  colorMap.anisotropy = 8;

  if (!cachedBadgeImg) {
    loadClubBadgeImage().then((img) => {
      if (!img) return;
      drawChestBadge(img);
      colorMap.needsUpdate = true;
    });
  }

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(4, 4);

  return { colorMap, bumpMap };
}

/**
 * Sleeve texture: bold crimson shoulder fading seamlessly into obsidian black
 * with crisp white & crimson cuff bands.
 */
function createSleeveTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');

  // u runs along the spline length (0 = shoulder inside torso -> 1 = sleeve cuff)
  // Using horizontal gradient along u so it maps cleanly onto spline-lofted sleeve tubes!
  const grad = ctx.createLinearGradient(0, 0, 1024, 0);
  grad.addColorStop(0.0, '#d8132e');
  grad.addColorStop(0.42, '#c8102e');
  grad.addColorStop(0.62, '#1b0a0e');
  grad.addColorStop(0.84, '#0f1014');
  grad.addColorStop(0.92, '#7d0d1f');
  grad.addColorStop(0.96, '#c8102e');
  grad.addColorStop(1.0, '#c8102e');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 1024);

  // Organic crimson-black brush fade along sleeve transition
  for (let i = 0; i < 48; i++) {
    const y = (i / 48) * 1024;
    const len = 160 + Math.sin(i * 1.9) * 58;
    const g = ctx.createLinearGradient(420, y, 420 + len, y);
    g.addColorStop(0, 'rgba(216, 19, 46, 0.42)');
    g.addColorStop(1, 'rgba(15, 16, 20, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(420, y, len, 14);
  }

  // Crisp white cuff accent pinstripe right near cuff end
  ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
  ctx.fillRect(968, 0, 14, 1024);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/**
 * Builds an ultra-smooth contour-fitted athletic torso mesh (zero grid stair-steps!)
 * and returns both the geometry and the exact 3D neckline loop points so the 3D collar
 * seats flush with mathematically zero gap.
 */
function buildLoftedTorsoGeometry() {
  const radialSegs = 80;
  const heightSegs = 56;
  const height = 1.96;

  const positions = [];
  const uvs = [];
  const indices = [];
  const neckRingPoints = [];

  for (let iy = 0; iy <= heightSegs; iy++) {
    const v = iy / heightSegs; // 0 = hem, 1 = neck rim
    const yBase = (v - 0.5) * height;

    let rx;
    let rz;
    if (v < 0.25) {
      const t = v / 0.25;
      rx = 0.625 - 0.03 * Math.sin(t * Math.PI * 0.5);
      rz = 0.345 + 0.025 * t;
    } else if (v < 0.77) {
      const t = (v - 0.25) / 0.52;
      rx = 0.595 + 0.125 * Math.pow(t, 1.05);
      rz = 0.37 + 0.045 * Math.sin(t * Math.PI * 0.85);
    } else {
      // Smooth continuous curved shoulder taper right into the circular neck rim
      const t = (v - 0.77) / 0.23;
      const smooth = t * t * (3 - 2 * t);
      rx = 0.72 * (1 - 0.6 * smooth);
      rz = 0.39 * (1 - 0.44 * smooth);
    }

    for (let ix = 0; ix <= radialSegs; ix++) {
      const u = ix / radialSegs;
      // Front (+Z): u in [0, 0.5] left-to-right; Back (-Z): u in [0.5, 1.0] left-to-right
      const angle = Math.PI - u * Math.PI * 2;
      const cosA = Math.cos(angle);
      const sinA = Math.sin(angle);

      const isFront = Math.max(0, sinA);
      const chestContour = 0.035 * isFront * Math.sin(Math.min(1, v * 1.12) * Math.PI);

      // Gentle vertical fabric drape ripples near waist & hem
      const drape =
        (1 - v) * 0.011 * Math.sin(angle * 6 + v * 3.2) +
        (1 - v) * 0.006 * Math.cos(angle * 4 - v * 2.4);

    // Natural gentle shoulder slope along the upper yoke
      const shoulderSlope =
        v > 0.77 ? -0.078 * ((v - 0.77) / 0.23) * Math.pow(Math.abs(cosA), 1.35) : 0;

      // Natural crew-neck downward U-dip in front (+Z) and raised tailored back collar (-Z)
      let neckDip = 0;
      if (v > 0.78) {
        const nt = (v - 0.78) / 0.22;
        const ntSmooth = nt * nt;
        if (sinA > 0) {
          neckDip = -0.225 * ntSmooth * Math.pow(sinA, 1.38);
        } else {
          neckDip = -0.055 * ntSmooth * Math.pow(-sinA, 1.85);
        }
      }

      const x = cosA * (rx + drape);
      const z = sinA * (rz + drape) + chestContour;
      const y = yBase + shoulderSlope + neckDip;

      positions.push(x, y, z);
      uvs.push(u, v);

      if (iy === heightSegs && ix < radialSegs) {
        neckRingPoints.push(new THREE.Vector3(x, y, z));
      }
    }
  }

  const stride = radialSegs + 1;
  for (let iy = 0; iy < heightSegs; iy++) {
    for (let ix = 0; ix < radialSegs; ix++) {
      const a = iy * stride + ix;
      const b = a + 1;
      const c = a + stride;
      const d = c + 1;
      indices.push(a, b, d);
      indices.push(a, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  return { geo, neckRingPoints };
}

/**
 * Builds a smooth 3D anatomical spline-lofted sleeve tube that starts tucked seamlessly
 * inside the upper shoulder, flows smoothly down the shoulder curve (ZERO bulge!),
 * and maintains full round 3D tubular depth out to the angled cuff.
 */
function buildSplineSleeveGeometry(side = 1) {
  // Continuous ~22-degree downward raglan shoulder-to-bicep trajectory (zero upward shoulder-pad bulge!)
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(side * 0.44, 0.49, -0.01),
    new THREE.Vector3(side * 0.65, 0.42, 0.0),
    new THREE.Vector3(side * 0.85, 0.26, 0.02),
    new THREE.Vector3(side * 1.01, 0.08, 0.035),
  ]);

  const lengthSegs = 32;
  const radialSegs = 44;
  const frames = curve.computeFrenetFrames(lengthSegs, false);

  const positions = [];
  const uvs = [];
  const indices = [];

  for (let i = 0; i <= lengthSegs; i++) {
    const u = i / lengthSegs; // 0 = shoulder root inside torso, 1 = outer cuff
    const center = curve.getPointAt(u);
    const N = frames.normals[i];
    const B = frames.binormals[i];

    // Sleek tailored athletic sleeve radius (sits tangent & flush under the shoulder slope!)
    let r;
    if (u < 0.24) {
      r = 0.195 + 0.035 * (u / 0.24);
    } else {
      const t = (u - 0.24) / 0.76;
      r = 0.23 - 0.048 * Math.pow(t, 0.9);
    }

    for (let j = 0; j <= radialSegs; j++) {
      const v = j / radialSegs;
      const theta = v * Math.PI * 2;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);

      // Round athletic tubular cross-section
      const px = center.x + (N.x * cosT + B.x * sinT) * r;
      const py = center.y + (N.y * cosT + B.y * sinT) * r;
      const pz = center.z + (N.z * cosT + B.z * sinT) * r;

      positions.push(px, py, pz);
      uvs.push(u, v);
    }
  }

  const stride = radialSegs + 1;
  for (let i = 0; i < lengthSegs; i++) {
    for (let j = 0; j < radialSegs; j++) {
      const a = i * stride + j;
      const b = a + 1;
      const c = a + stride;
      const d = c + 1;
      indices.push(a, c, d);
      indices.push(a, d, b);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  // Compute cuff end position & tangent for placing recessed dark interior cuff cap
  const cuffCenter = curve.getPointAt(0.92);
  const cuffTangent = curve.getTangentAt(0.92).normalize();

  return { geo, cuffCenter, cuffTangent };
}

export function initJerseyScene(canvas, controlsApi = {}) {
  if (!canvas) return null;

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;

  const scene = new THREE.Scene();

  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.5;

  const camera = new THREE.PerspectiveCamera(31, 1, 0.1, 40);
  camera.position.set(0.28, 0.36, 4.72);

  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.065;
  controls.enablePan = false;
  controls.enableZoom = false;
  controls.minPolarAngle = Math.PI * 0.34;
  controls.maxPolarAngle = Math.PI * 0.64;
  controls.rotateSpeed = 0.8;
  controls.autoRotate = true;
  controls.autoRotateSpeed = 1.05;

  // Studio Three-Point Lighting
  const keyLight = new THREE.DirectionalLight(0xffffff, 1.55);
  keyLight.position.set(3.2, 3.8, 4.4);
  scene.add(keyLight);

  const fillLight = new THREE.DirectionalLight(0xf2f4fa, 0.85);
  fillLight.position.set(-3.5, 1.4, 2.8);
  scene.add(fillLight);

  const rimLight = new THREE.DirectionalLight(0xffccd4, 0.8);
  rimLight.position.set(-1.5, 2.3, -3.8);
  scene.add(rimLight);

  const ambient = new THREE.AmbientLight(0xffffff, 0.38);
  scene.add(ambient);

  const jerseyGroup = new THREE.Group();
  jerseyGroup.position.y = 0.02;
  scene.add(jerseyGroup);

  // 1. Ultra-Smooth Contour-Lofted Athletic Torso
  const { colorMap, bumpMap } = createTorsoTextures('19');
  const torsoMat = new THREE.MeshStandardMaterial({
    map: colorMap,
    bumpMap,
    bumpScale: 0.007,
    roughness: 0.74,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });

  const { geo: torsoGeo, neckRingPoints } = buildLoftedTorsoGeometry();
  const torsoMesh = new THREE.Mesh(torsoGeo, torsoMat);
  jerseyGroup.add(torsoMesh);

  // 2. Seamless 3D Ribbed Crimson Collar Swept Along the EXACT Neckline Curve (Zero Gap!)
  const neckCurve = new THREE.CatmullRomCurve3(neckRingPoints, true);
  const collarMat = new THREE.MeshStandardMaterial({
    color: 0xc8102e,
    roughness: 0.58,
    metalness: 0.04,
  });
  const collarMesh = new THREE.Mesh(
    new THREE.TubeGeometry(neckCurve, 72, 0.036, 16, true),
    collarMat
  );
  jerseyGroup.add(collarMesh);

  // Crisp inner white collar piping seated slightly inside the crimson rim
  const innerNeckPts = neckRingPoints.map((pt) => new THREE.Vector3(pt.x * 0.92, pt.y - 0.014, pt.z * 0.92));
  const innerNeckCurve = new THREE.CatmullRomCurve3(innerNeckPts, true);
  const innerWhiteCollar = new THREE.Mesh(
    new THREE.TubeGeometry(innerNeckCurve, 64, 0.02, 12, true),
    new THREE.MeshStandardMaterial({ color: 0xf7f7f5, roughness: 0.72 })
  );
  jerseyGroup.add(innerWhiteCollar);

  // Dark inner neck cavity lining sitting neatly inside the crew-neck opening
  const darkLiningMat = new THREE.MeshStandardMaterial({
    color: 0x16181e,
    roughness: 0.92,
    side: THREE.DoubleSide,
  });
  const neckPlug = new THREE.Mesh(
    new THREE.CylinderGeometry(0.245, 0.28, 0.26, 36, 1, false),
    darkLiningMat
  );
  neckPlug.position.set(0, 0.73, -0.02);
  neckPlug.scale.set(1.02, 1, 0.68);
  jerseyGroup.add(neckPlug);

  // 3. Full Round Anatomical Spline-Lofted Sleeves (Left & Right)
  const sleeveTex = createSleeveTexture();
  const sleeveMat = new THREE.MeshStandardMaterial({
    map: sleeveTex,
    bumpMap,
    bumpScale: 0.006,
    roughness: 0.68,
    metalness: 0.05,
    side: THREE.DoubleSide,
  });

  [-1, 1].forEach((side) => {
    const { geo: sGeo, cuffCenter, cuffTangent } = buildSplineSleeveGeometry(side);
    const sleeveMesh = new THREE.Mesh(sGeo, sleeveMat);
    jerseyGroup.add(sleeveMesh);

    // Recessed dark inner cuff depth plug oriented perpendicular to the sleeve axis
    const cuffPlug = new THREE.Mesh(new THREE.CylinderGeometry(0.178, 0.178, 0.08, 32), darkLiningMat);
    cuffPlug.position.copy(cuffCenter);
    cuffPlug.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), cuffTangent);
    jerseyGroup.add(cuffPlug);
  });

  // Soft studio contact shadow & crimson floor ring
  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = 256;
  shadowCanvas.height = 256;
  const sCtx = shadowCanvas.getContext('2d');
  const sGrad = sCtx.createRadialGradient(128, 128, 12, 128, 128, 120);
  sGrad.addColorStop(0, 'rgba(14, 15, 18, 0.24)');
  sGrad.addColorStop(0.55, 'rgba(14, 15, 18, 0.07)');
  sGrad.addColorStop(1, 'rgba(14, 15, 18, 0)');
  sCtx.fillStyle = sGrad;
  sCtx.fillRect(0, 0, 256, 256);

  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(2.4, 2.4),
    new THREE.MeshBasicMaterial({
      map: new THREE.CanvasTexture(shadowCanvas),
      transparent: true,
      depthWrite: false,
    })
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = -1.24;
  scene.add(shadowPlane);

  const floorRing = new THREE.Mesh(
    new THREE.RingGeometry(0.82, 0.84, 64),
    new THREE.MeshBasicMaterial({
      color: 0xc8102e,
      transparent: true,
      opacity: 0.34,
      side: THREE.DoubleSide,
    })
  );
  floorRing.rotation.x = -Math.PI / 2;
  floorRing.position.y = -1.235;
  scene.add(floorRing);

  controls.addEventListener('start', () => {
    controls.autoRotate = false;
    controlsApi.onAutoRotateChange?.(false);
  });

  let targetAzimuth = null;

  function resize() {
    const parent = canvas.parentElement;
    if (!parent) return;
    const width = parent.clientWidth || 500;
    const height = parent.clientHeight || 500;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
  }

  resize();
  const ro = new ResizeObserver(resize);
  ro.observe(canvas.parentElement);

  const clock = new THREE.Clock();
  let isVisible = true;
  const visObserver = new IntersectionObserver(
    (entries) => {
      isVisible = entries[0]?.isIntersecting ?? true;
    },
    { rootMargin: '280px 0px', threshold: 0.01 }
  );
  visObserver.observe(canvas);

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (prefersReducedMotion) controls.autoRotate = false;

  function animate() {
    requestAnimationFrame(animate);
    if (!isVisible) return;

    const elapsed = clock.getElapsedTime();
    if (!prefersReducedMotion) {
      jerseyGroup.position.y = 0.02 + Math.sin(elapsed * 1.4) * 0.035;
    }

    if (targetAzimuth !== null) {
      const current = controls.getAzimuthalAngle();
      let delta = targetAzimuth - current;
      while (delta > Math.PI) delta -= Math.PI * 2;
      while (delta < -Math.PI) delta += Math.PI * 2;

      if (Math.abs(delta) < 0.015) {
        targetAzimuth = null;
      } else {
        const radius = camera.position.length();
        const nextAngle = current + delta * 0.13;
        const polar = controls.getPolarAngle();
        camera.position.set(
          radius * Math.sin(polar) * Math.sin(nextAngle),
          radius * Math.cos(polar),
          radius * Math.sin(polar) * Math.cos(nextAngle)
        );
      }
    }

    controls.update();
    renderer.render(scene, camera);
  }

  animate();

  return {
    setView(view) {
      controls.autoRotate = false;
      controlsApi.onAutoRotateChange?.(false);
      if (view === 'front') targetAzimuth = 0;
      if (view === 'back') targetAzimuth = Math.PI;
    },
    toggleAutoRotate() {
      const next = !controls.autoRotate;
      controls.autoRotate = next;
      targetAzimuth = null;
      controlsApi.onAutoRotateChange?.(next);
      return next;
    },
    setNumber(num) {
      const { colorMap: nextMap } = createTorsoTextures(String(num));
      if (torsoMat.map) torsoMat.map.dispose();
      torsoMat.map = nextMap;
      torsoMat.needsUpdate = true;
    },
  };
}
