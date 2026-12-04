import * as THREE from 'three';
import { buildStages } from './shapes';

const VERT = /* glsl */ `
  uniform float uTime;
  uniform float uStage;
  uniform float uPx;
  uniform float uSize;
  uniform float uStill;
  uniform vec2 uPointer;
  uniform float uPointerOn;
  uniform vec4 uSlash;   // origin.xy, direction.xy
  uniform float uSlashT; // 1 → 0 after a strike
  uniform vec4 uStageA;  // brightness of each stage (dense shapes need less)
  attribute vec3 p0; attribute vec3 p1; attribute vec3 p2; attribute vec3 p3;
  attribute vec3 c0; attribute vec3 c1; attribute vec3 c2; attribute vec3 c3;
  attribute vec4 aRnd;
  varying vec3 vCol;
  varying float vFade;

  vec3 pickP(float i) { return i < 0.5 ? p0 : i < 1.5 ? p1 : i < 2.5 ? p2 : p3; }
  vec3 pickC(float i) { return i < 0.5 ? c0 : i < 1.5 ? c1 : i < 2.5 ? c2 : c3; }
  float pickA(float i) { return i < 0.5 ? uStageA.x : i < 1.5 ? uStageA.y : i < 2.5 ? uStageA.z : uStageA.w; }

  void main() {
    float s = clamp(uStage, 0.0, 3.0);
    float i0 = floor(s);
    float i1 = min(i0 + 1.0, 3.0);
    float f = s - i0;

    // each particle leaves at its own moment, so shapes dissolve and re-form
    float t = clamp((f - aRnd.x * 0.45) / 0.55, 0.0, 1.0);
    t = t * t * (3.0 - 2.0 * t);

    vec3 pos = mix(pickP(i0), pickP(i1), t);
    vCol = mix(pickC(i0), pickC(i1), t);

    float move = 1.0 - uStill;
    // arc out while travelling between shapes
    float fly = sin(t * 3.14159);
    pos += fly * move * 0.9 * vec3(
      sin(aRnd.y * 40.0 + uTime * 0.6),
      cos(aRnd.z * 40.0 + uTime * 0.5),
      sin(aRnd.w * 40.0 + uTime * 0.4));

    // embers drift; formed shapes only shimmer
    float ember = (i0 < 0.5) ? 1.0 - t : 0.0;
    pos += ember * move * vec3(
      sin(uTime * 0.25 + aRnd.y * 30.0) * 0.4,
      cos(uTime * 0.2 + aRnd.z * 30.0) * 0.3 + mod(uTime * 0.12 + aRnd.w, 1.0) * 0.6 - 0.3,
      0.0);
    pos += (1.0 - ember) * move * 0.012 * vec3(
      sin(uTime * 1.7 + aRnd.y * 50.0), cos(uTime * 1.3 + aRnd.z * 50.0), 0.0);

    // the pointer pushes particles aside
    vec2 dp = pos.xy - uPointer;
    float push = smoothstep(0.85, 0.0, length(dp)) * uPointerOn;
    pos.xy += normalize(dp + 0.0001) * push * 0.32;
    pos.z += push * 0.5 * (aRnd.w - 0.5);

    // a strike parts everything along a line, then it heals
    vec2 rel = pos.xy - uSlash.xy;
    vec2 n = vec2(-uSlash.w, uSlash.z);
    float side = dot(rel, n);
    float cut = exp(-abs(side) * 1.8) * uSlashT;
    pos.xy += n * (side < 0.0 ? -1.0 : 1.0) * cut * 0.6 + uSlash.zw * cut * 0.25 * (aRnd.x - 0.5);

    vec4 mv = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = uSize * (0.6 + aRnd.z * 0.9) * uPx / -mv.z;
    float twinkle = 1.0 - ember * (0.45 + 0.45 * sin(uTime * (0.8 + aRnd.y) + aRnd.x * 6.28));
    // only a third of the sparks are lit; the rest appear as they fly into a shape
    float lit = mix(1.0, step(aRnd.w, 0.33), ember);
    vFade = mix(pickA(i0), pickA(i1), t) * twinkle * lit;
  }
`;

const FRAG = /* glsl */ `
  uniform float uAlpha;
  uniform float uInk; // 0 on dark backgrounds, 1 on light
  varying vec3 vCol;
  varying float vFade;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.12, d) * uAlpha * vFade;
    vec3 col = mix(vCol, vCol * vCol * 0.62, uInk);
    gl_FragColor = vec4(col, a);
  }
`;

export function createOniScene(canvas, { mobile = false, reduce = false, light = false } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 50);
  camera.position.set(0, 0, 9);

  const count = mobile ? 14000 : 36000;
  const { pos, col, rnd } = buildStages(count);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos[0], 3)); // bounds only
  pos.forEach((arr, i) => geo.setAttribute(`p${i}`, new THREE.BufferAttribute(arr, 3)));
  col.forEach((arr, i) => geo.setAttribute(`c${i}`, new THREE.BufferAttribute(arr, 3)));
  geo.setAttribute('aRnd', new THREE.BufferAttribute(rnd, 4));
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 12);

  const uniforms = {
    uTime: { value: 0 },
    uStage: { value: reduce ? 3 : 0 },
    uPx: { value: 1 },
    uSize: { value: mobile ? 0.042 : 0.032 },
    uStill: { value: reduce ? 1 : 0 },
    uPointer: { value: new THREE.Vector2(99, 99) },
    uPointerOn: { value: 0 },
    uSlash: { value: new THREE.Vector4(0, 0, 1, 0) },
    uSlashT: { value: 0 },
    uStageA: { value: new THREE.Vector4(1, 1, 1, 1) },
    uAlpha: { value: 0.75 },
    uInk: { value: 0 },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: VERT,
    fragmentShader: FRAG,
    transparent: true,
    blending: THREE.NormalBlending,
    depthTest: false,
    depthWrite: false,
  });
  const points = new THREE.Points(geo, mat);

  // the flash of the blade on a strike
  const streakMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthTest: false });
  const streak = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), streakMat);
  streak.scale.set(0.001, 0.03, 1);

  const group = new THREE.Group();
  group.add(points, streak);
  scene.add(group);

  const setLight = (isLight) => {
    uniforms.uInk.value = isLight ? 1 : 0;
    uniforms.uAlpha.value = 0.92;
    streakMat.color.set(isLight ? 0x1a1a22 : 0xffffff);
    mat.needsUpdate = true;
  };
  setLight(light);

  /* layout: scene sits right of the copy on wide screens, above it on narrow ones */
  let width = 1;
  let height = 1;
  const resize = () => {
    width = canvas.clientWidth || 1;
    height = canvas.clientHeight || 1;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    const narrow = width < 900;
    const viewH = 2 * Math.tan((camera.fov * Math.PI) / 360) * camera.position.z;
    const viewW = viewH * camera.aspect;
    const fit = narrow ? Math.min(1, viewW / 5.6) : Math.min(1.15, viewW / 9.5);
    group.scale.setScalar(fit);
    group.position.set(narrow ? 0 : viewW * 0.2, narrow ? viewH * 0.2 : 0, 0);
    uniforms.uPx.value = (renderer.domElement.height / (2 * Math.tan((camera.fov * Math.PI) / 360))) * fit;
  };
  resize();

  const state = { target: uniforms.uStage.value, px: 0, py: 0, hasPointer: false, slashT: 0 };
  const ray = new THREE.Raycaster();
  const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  const hit = new THREE.Vector3();
  const ndc = new THREE.Vector2();

  const toLocal = (clientX, clientY) => {
    const r = canvas.getBoundingClientRect();
    ndc.set(((clientX - r.left) / r.width) * 2 - 1, -(((clientY - r.top) / r.height) * 2 - 1));
    ray.setFromCamera(ndc, camera);
    if (!ray.ray.intersectPlane(plane, hit)) return null;
    return group.worldToLocal(hit.clone());
  };

  const setPointer = (clientX, clientY) => {
    const local = toLocal(clientX, clientY);
    if (!local) return;
    uniforms.uPointer.value.set(local.x, local.y);
    state.px = ndc.x;
    state.py = ndc.y;
    state.hasPointer = true;
  };
  const clearPointer = () => {
    state.hasPointer = false;
  };

  const slash = (clientX, clientY) => {
    if (reduce) return;
    const local = toLocal(clientX, clientY) || new THREE.Vector3();
    const angle = (Math.random() < 0.5 ? 1 : -1) * (0.5 + Math.random() * 0.5);
    uniforms.uSlash.value.set(local.x, local.y, Math.cos(angle), Math.sin(angle));
    state.slashT = 1;
    streak.position.set(local.x, local.y, 0.6);
    streak.rotation.z = angle;
  };

  let raf = 0;
  let running = false;
  const clock = new THREE.Clock();
  const tick = () => {
    const dt = Math.min(clock.getDelta(), 0.05);
    uniforms.uTime.value += dt;

    // ease toward the stage the scroll position asks for
    const u = uniforms.uStage;
    u.value += (state.target - u.value) * Math.min(1, dt * (reduce ? 60 : 4.5));

    uniforms.uPointerOn.value += ((state.hasPointer ? 1 : 0) - uniforms.uPointerOn.value) * Math.min(1, dt * 6);

    // the whole piece turns a little toward the pointer, and sways when left alone
    const sway = reduce ? 0 : Math.sin(uniforms.uTime.value * 0.4) * 0.06;
    const ty = (state.hasPointer ? state.px * 0.32 : 0) + sway;
    const tx = state.hasPointer ? -state.py * 0.2 : 0;
    group.rotation.y += (ty - group.rotation.y) * Math.min(1, dt * 3);
    group.rotation.x += (tx - group.rotation.x) * Math.min(1, dt * 3);

    // strike: fast out, slow heal
    if (state.slashT > 0.001) {
      state.slashT *= Math.exp(-dt * 2.2);
      const k = state.slashT;
      uniforms.uSlashT.value = Math.sin(Math.min(1, (1 - k) * 9) * 1.5708) * k;
      streakMat.opacity = Math.max(0, k * 2 - 1.2);
      streak.scale.x = 0.001 + (1 - k) * 60;
    } else if (uniforms.uSlashT.value !== 0) {
      uniforms.uSlashT.value = 0;
      streakMat.opacity = 0;
    }

    renderer.render(scene, camera);
    if (running) raf = requestAnimationFrame(tick);
  };

  return {
    setStage: (value) => {
      state.target = value;
    },
    setPointer,
    clearPointer,
    slash,
    setLight,
    resize,
    start: () => {
      if (running) return;
      running = true;
      clock.getDelta();
      raf = requestAnimationFrame(tick);
    },
    stop: () => {
      running = false;
      cancelAnimationFrame(raf);
    },
    dispose: () => {
      running = false;
      cancelAnimationFrame(raf);
      geo.dispose();
      mat.dispose();
      streak.geometry.dispose();
      streakMat.dispose();
      renderer.dispose();
    },
  };
}
