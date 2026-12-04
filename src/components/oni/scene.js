import * as THREE from 'three';
import { buildStages, PLATE_SHIFT, PLATE_WIDTH } from './shapes';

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
  uniform float uFly;    // 1 while the points should show mid-flight
  uniform float uLit;    // share of the opening cloud that is lit
  uniform float uFall;   // 0 → 1: the shape breaks into characters and drops
  attribute vec3 p0; attribute vec3 p1; attribute vec3 p2; attribute vec3 p3;
  attribute vec3 c0; attribute vec3 c1; attribute vec3 c2; attribute vec3 c3;
  attribute vec4 aRnd;
  varying vec3 vCol;
  varying float vFade;
  varying float vGlyph; // 0 = dot, 1 = character
  varying float vCell;  // which character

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

    // the end: each point lets go at its own moment, turns into a character
    // and drops. About one in eighty becomes a glyph; the rest fall away as dust.
    float fd = clamp((uFall - aRnd.y * 0.5) / 0.5, 0.0, 1.0);
    float isGlyph = step(aRnd.z, 0.012);
    vGlyph = isGlyph * smoothstep(0.0, 0.1, fd);
    vCell = floor(mod(aRnd.x * 97.0 + floor(uTime * (2.0 + aRnd.w * 6.0)) * step(0.001, fd), 32.0));
    pos.y -= fd * fd * (2.5 + aRnd.x * 9.0);
    pos.x += sin(aRnd.w * 30.0 + fd * 5.0) * 0.14 * fd;

    vec4 mv = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = mix(uSize * (0.6 + aRnd.z * 0.9), 0.11 + aRnd.w * 0.08, vGlyph) * uPx / -mv.z;
    float twinkle = 1.0 - ember * (0.45 + 0.45 * sin(uTime * (0.8 + aRnd.y) + aRnd.x * 6.28));
    // only a third of the sparks are lit; the rest appear as they fly into a shape
    float lit = mix(1.0, step(aRnd.w, uLit), ember);
    // hidden while the footage shows; bright on the way into it and once the
    // points start to fall
    vFade = max(max(mix(pickA(i0), pickA(i1), t), fly * uFly), smoothstep(0.0, 0.15, fd)) * twinkle * lit;
    // dust fades early; the characters fade before they reach the text below,
    // where the ones that write it take over (Decode.jsx)
    vFade *= mix((1.0 - smoothstep(0.0, 0.28, fd)) * 0.6, 1.0 - smoothstep(0.5, 0.8, fd), isGlyph);
  }
`;

const FRAG = /* glsl */ `
  uniform float uAlpha;
  uniform float uInk; // 0 on dark backgrounds, 1 on light
  varying vec3 vCol;
  uniform sampler2D uGlyphs; // 8 × 4 character atlas
  varying float vFade;
  varying float vGlyph;
  varying float vCell;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float dot = smoothstep(0.5, 0.12, d);
    vec2 cell = vec2(mod(vCell, 8.0), floor(vCell / 8.0));
    vec2 guv = vec2((cell.x + gl_PointCoord.x) / 8.0, 1.0 - (cell.y + gl_PointCoord.y) / 4.0);
    float glyph = texture2D(uGlyphs, guv).a;
    float a = mix(dot, glyph, vGlyph) * uAlpha * vFade;
    vec3 col = mix(vCol, vec3(0.5) + vCol * 0.5, vGlyph);
    col = mix(col, col * col * 0.62, uInk);
    gl_FragColor = vec4(col, a);
  }
`;

/* ── footage plate: a frame or clip, cropped, keyed off its black background
   and faded out at its edges so it has no visible border ── */
const PLATE_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const PLATE_FRAG = /* glsl */ `
  uniform sampler2D mapA; // two neighbouring frames of the footage,
  uniform sampler2D mapB; // cross-faded by uMix so slow scrolling stays fluid
  uniform float uMix;
  uniform float uOpacity;
  uniform float uGain;
  varying vec2 vUv;
  // a frame with a light sharpen: each pixel pushed away from its neighbours
  vec3 frame(sampler2D t) {
    vec2 px = vec2(1.0 / 1280.0, 1.0 / 720.0);
    vec3 c = texture2D(t, vUv).rgb;
    vec3 around = (texture2D(t, vUv + vec2(px.x, 0.0)).rgb + texture2D(t, vUv - vec2(px.x, 0.0)).rgb
      + texture2D(t, vUv + vec2(0.0, px.y)).rgb + texture2D(t, vUv - vec2(0.0, px.y)).rgb) * 0.25;
    return max(c + (c - around) * 0.6, 0.0);
  }
  void main() {
    vec3 c = mix(frame(mapA), frame(mapB), uMix);
    // fades out on the left, under the copy, and softly at the other edges
    // (keep in step with plateFade in shapes.js)
    float top = 1.0 - vUv.y;
    float edge = smoothstep(0.0, 0.14, vUv.x) * (1.0 - smoothstep(0.8, 0.93, vUv.x))
      * smoothstep(0.0, 0.14, top) * (1.0 - smoothstep(0.86, 1.0, top));
    float key = smoothstep(0.03, 0.14, max(c.r, max(c.g, c.b)));
    gl_FragColor = vec4(c * uGain, uOpacity * edge * key);
  }
`;

/* ── glitch pass: the whole scene is drawn to a texture, then torn ──
   Black and white, a doubled ghost image, rows that slip sideways,
   smeared bands and blocky corruption low in the frame. `uAmt` drives how
   violent it is: a low idle, bursts, and spikes on morphs and strikes. */
const POST_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const POST_FRAG = /* glsl */ `
  uniform sampler2D tMap;
  uniform vec2 uRes;
  uniform float uTime;
  uniform float uAmt;
  uniform float uMono;
  uniform float uTone;
  uniform float uScan; // scanlines and grain; off for the opening cloud
  uniform float uInk;
  uniform float uLift;    // how far the film has scrolled off the top, in screen heights
  uniform float uPageInk; // 1 when the page under the film is light
  varying vec2 vUv;

  float h(float n) { return fract(sin(n * 91.345) * 47453.5453); }
  float h2(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  float lum(vec3 c) { return dot(c, vec3(0.45, 0.45, 0.2)); }

  void main() {
    vec2 uv = vUv;
    float tick = floor(uTime * 14.0);

    // thick slabs slip sideways
    float row = floor(uv.y * 46.0);
    float torn = step(0.96 - 0.3 * uAmt, h(row * 1.7 + tick));
    float shift = (h(row + tick * 3.1) - 0.5) * 0.18 * uAmt * torn;
    // hairline tears
    float row2 = floor(uv.y * 260.0);
    float torn2 = step(0.985 - 0.06 * uAmt, h(row2 + tick * 1.3));
    shift += (h(row2 * 2.0 + tick) - 0.5) * 0.32 * uAmt * torn2;
    uv.x += shift;

    // some bands smear into horizontal streaks
    float smear = step(0.94 - 0.14 * uAmt, h(row * 5.3 + floor(uTime * 6.0))) * step(0.02, uAmt);
    uv.x = mix(uv.x, floor(uv.x * 34.0) / 34.0, smear * 0.9);

    // blocky corruption, mostly in the lower half
    vec2 blk = floor(uv * vec2(30.0, 20.0));
    float bad = step(0.93 - 0.3 * uAmt, h2(blk + tick)) * smoothstep(0.62, 0.3, uv.y) * step(0.02, uAmt);
    uv += bad * (vec2(h2(blk + 1.0), h2(blk + 2.0)) - 0.5) * 0.09;

    // two offset samples: a ghost in black and white (a colour split if uMono < 1)
    float ca = 0.007 * uAmt + abs(shift) * 0.16; // none at rest, so the image stays sharp // keep the body white, colour only at the fringes
    vec4 mag = texture2D(tMap, uv + vec2(ca, 0.0));
    vec4 grn = texture2D(tMap, uv - vec2(ca, 0.0));
    float lm = lum(mag.rgb);
    float lg = lum(grn.rgb);
    float gain = mix(1.45, 1.0, uInk);
    // pure black and white. Highlights roll off instead of clipping, so the
    // orb keeps its plasma instead of burning out to a flat disc
    float lv = (lm + lg) * 0.5;
    vec3 mono = vec3(mix(1.22 * (1.0 - exp(-1.7 * lv)), lv * gain, uInk));
    vec3 col = mix(vec3(mag.r, grn.g, mag.b), mono, uMono);

    // grade: shadows sink into deep teal, highlights stay a cold near-white
    float L = clamp(dot(col, vec3(0.3333)), 0.0, 1.0);
    vec3 tone = mix(vec3(0.015, 0.05, 0.065), vec3(0.09, 0.33, 0.4), smoothstep(0.0, 0.5, L));
    tone = mix(tone, vec3(0.82, 0.95, 0.97), smoothstep(0.42, 1.0, L));
    col = mix(col, tone * min(1.0, max(mag.a, grn.a) * 4.0), uTone * (1.0 - uInk)); // nothing where the scene is empty
    float a = max(mag.a, grn.a);

    // corrupted blocks pick up a colour cast, only when colour is on
    vec3 tint = h2(blk + 7.0) > 0.5 ? vec3(0.45, 1.5, 0.6) : vec3(1.45, 0.5, 1.4);
    col = mix(col, col * tint, bad * 0.35 * (1.0 - uMono));

    // scanlines + grain, only where there is something to show
    col *= 1.0 - uScan * (0.04 - 0.04 * sin(vUv.y * uRes.y * 1.7));
    col += (h2(vUv * uRes + uTime) - 0.5) * 0.04 * a * uScan;

    // below the film's bottom edge the points are over the next section:
    // on a light page they turn to ink so they still show
    col = mix(col, vec3(0.05, 0.06, 0.07) * a, step(vUv.y, uLift) * uPageInk);

    gl_FragColor = vec4(col, a);
  }
`;

/* 32 characters on an 8 × 4 grid, for the points to turn into at the end */
function glyphAtlas() {
  const chars = '0101010101010101010101{}<>/=;:+#';
  const cell = 64;
  const c = document.createElement('canvas');
  c.width = cell * 8;
  c.height = cell * 4;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.font = `600 ${cell * 0.8}px "JetBrains Mono", ui-monospace, monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  [...chars].slice(0, 32).forEach((ch, i) => {
    ctx.fillText(ch, (i % 8) * cell + cell / 2, Math.floor(i / 8) * cell + cell / 2 + 2);
  });
  const tex = new THREE.CanvasTexture(c);
  // drawn much smaller than a cell: mipmaps keep the strokes clean
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  return tex;
}

export function createOniScene(canvas, { mobile = false, reduce = false, light = false, photos = null } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 50);
  camera.position.set(0, 0, 9);

  // photos carry far more detail than the drawn shapes: more, finer points
  const count = photos ? (mobile ? 30000 : 110000) : mobile ? 14000 : 36000;
  const { pos, col, rnd } = buildStages(count, photos);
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
    uSize: { value: (mobile ? 0.042 : 0.032) * (photos ? 0.56 : 1) },
    uStill: { value: reduce ? 1 : 0 },
    uPointer: { value: new THREE.Vector2(99, 99) },
    uPointerOn: { value: 0 },
    uSlash: { value: new THREE.Vector4(0, 0, 1, 0) },
    uSlashT: { value: 0 },
    // where the artwork itself is shown, the points sit back as a shimmer over it
    uStageA: { value: photos ? new THREE.Vector4(1, 0, 0, 0) : new THREE.Vector4(1, 1, 1, 1) },
    uFall: { value: 0 },
    uFly: { value: 1 },
    uLit: { value: photos ? 0.1 : 0.33 },
    uGlyphs: { value: glyphAtlas() },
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

  /* the footage: one plate over the points, from the first shape to the
     break-apart. It never plays on its own: the scroll position is its
     playhead (setScrub). The clip is opened twice, one copy holding the even
     frames and one the odd, and the plate cross-fades between the two, so the
     picture glides between frames instead of stepping at the clip's 24 a
     second. Until the clip can be seeked the plate shows a still frame. */
  const FPS = 24;
  let plate = null;
  let film = null;
  if (photos?.film) {
    const still = new THREE.TextureLoader().load(reduce ? photos.film.last : photos.film.first);
    const m = new THREE.ShaderMaterial({
      uniforms: { mapA: { value: still }, mapB: { value: still }, uMix: { value: 0 }, uOpacity: { value: 0 }, uGain: { value: 1.0 } },
      vertexShader: PLATE_VERT,
      fragmentShader: PLATE_FRAG,
      transparent: true,
      depthTest: false,
      depthWrite: false,
    });
    plate = new THREE.Mesh(new THREE.PlaneGeometry(PLATE_WIDTH, (PLATE_WIDTH * 9) / 16), m);
    plate.renderOrder = -1;
    plate.position.x = PLATE_SHIFT;
    plate.visible = false;
    group.add(plate);
    // per copy: the element, its texture, the frame on show and the frame asked for
    film = { still, pos: 0, copies: [], placed: false, seen: 1, born: performance.now(), failed: false, lastStill: null };

    const probe = document.createElement('canvas');
    probe.width = 16;
    probe.height = 9;
    if (!reduce) {
      ['mapA', 'mapB'].forEach((slot) => {
        const el = document.createElement('video');
        el.muted = true;
        el.playsInline = true;
        el.preload = 'auto';
        // full 720p on larger screens, a lighter 480p file on phones
        el.src = mobile ? photos.film.video : photos.film.videoHd;
        const copy = { el, tex: null, shown: -1, asked: -1, probes: 0 };
        el.addEventListener(
          'loadeddata',
          () => {
            copy.tex = new THREE.VideoTexture(el);
            if (!film.failed) m.uniforms[slot].value = copy.tex;
            copy.shown = Math.max(0, Math.round(el.currentTime * FPS - 0.5));
          },
          { once: true }
        );
        el.addEventListener('error', () => {
          film.failed = true;
        });
        el.addEventListener('seeked', () => {
          copy.shown = Math.max(0, Math.round(el.currentTime * FPS - 0.5));
          // some browsers load the clip but hand an empty picture to the canvas.
          // Look at the first few frames; if they are all blank, use the stills.
          if (copy.probes < 3 && !film.failed) {
            copy.probes += 1;
            try {
              const ctx = probe.getContext('2d', { willReadFrequently: true });
              ctx.clearRect(0, 0, 16, 9);
              ctx.drawImage(el, 0, 0, 16, 9);
              const px = ctx.getImageData(0, 0, 16, 9).data;
              let sum = 0;
              for (let k = 0; k < px.length; k += 4) sum += px[k] + px[k + 1] + px[k + 2];
              if (sum > 0) copy.probes = 99; // it draws: stop checking
              else if (copy.probes === 3) {
                film.failed = true;
                m.uniforms.mapA.value = still;
                m.uniforms.mapB.value = still;
              }
            } catch (err) {
              copy.probes = 99; // cannot read it back; assume it draws
            }
          }
        });
        // some phones only fetch frames after a play() call
        el.play().then(() => el.pause()).catch(() => {});
        film.copies.push(copy);
      });
    }
  }
  scene.add(group);

  /* eyes: cold glows over the eye sockets of the two faces, drawn after the
     glitch pass so they stay clean. [x, y] in the group's space per stage. */
  // [x, y, width, height]: two eyes and the gem on the hat
  const EYES = {}; // none at present: the footage has its own glowing eyes
  const glowTex = (() => {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.18, 'rgba(120,240,255,0.9)');
    g.addColorStop(0.5, 'rgba(40,190,220,0.25)');
    g.addColorStop(1, 'rgba(0,120,160,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  })();
  const glowGroup = new THREE.Group();
  const glows = [];
  Object.entries(EYES).forEach(([stage, eyes]) => {
    eyes.forEach(([x, y, gw, gh]) => {
      const m = new THREE.SpriteMaterial({
        map: glowTex,
        blending: THREE.AdditiveBlending,
        depthTest: false,
        transparent: true,
        opacity: 0,
      });
      const sprite = new THREE.Sprite(m);
      sprite.position.set(x, y, 0.15);
      sprite.scale.set(gw, gh, 1);
      glowGroup.add(sprite);
      glows.push({ stage: Number(stage), m });
    });
  });
  const glowScene = new THREE.Scene();
  glowScene.add(glowGroup);

  // offscreen target + fullscreen glitch quad
  const target = new THREE.WebGLRenderTarget(2, 2, { depthBuffer: false });
  const postUniforms = {
    tMap: { value: target.texture },
    uRes: { value: new THREE.Vector2(1, 1) },
    uTime: uniforms.uTime,
    uAmt: { value: 0 },
    uMono: { value: 1 },
    uTone: { value: 0 }, // 0 = black and white, 1 = the teal grade
    uScan: { value: 0 },
    uInk: { value: 0 },
    uLift: { value: 0 },
    uPageInk: { value: 0 },
  };
  const postMat = new THREE.ShaderMaterial({
    uniforms: postUniforms,
    vertexShader: POST_VERT,
    fragmentShader: POST_FRAG,
    blending: THREE.NoBlending,
    depthTest: false,
    depthWrite: false,
  });
  const postQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), postMat);
  postQuad.frustumCulled = false;
  const postScene = new THREE.Scene();
  postScene.add(postQuad);
  const postCam = new THREE.Camera();

  const setLight = (isLight) => {
    postUniforms.uInk.value = isLight ? 1 : 0;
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
    target.setSize(renderer.domElement.width, renderer.domElement.height);
    postUniforms.uRes.value.set(renderer.domElement.width, renderer.domElement.height);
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

  const state = { fresh: true, lift: 0, lifted: -1, scrub: 0, fall: 0, target: uniforms.uStage.value, px: 0, py: 0, hasPointer: false, slashT: 0 };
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
  // skip: measuring windows to ignore (start-up, and just after a change)
  const pace = { sum: 0, n: 0, skip: 5, slow: 0, ratio: renderer.getPixelRatio() };
  const clock = new THREE.Clock();
  const tick = () => {
    const raw = clock.getDelta();
    const dt = Math.min(raw, 0.05);
    uniforms.uTime.value += dt;

    // hold the frame rate: if frames run long for a while, draw at a lower
    // resolution (never back up, so it cannot flip-flop)
    if (raw < 0.25) {
      pace.sum += raw;
      pace.n += 1;
      if (pace.n >= 45) {
        const avg = pace.sum / pace.n;
        pace.sum = 0;
        pace.n = 0;
        if (pace.skip > 0) pace.skip -= 1;
        else if (avg > 0.023 && pace.ratio > 0.7) {
          // two slow stretches in a row, so one hitch while loading does not count
          pace.slow += 1;
          if (pace.slow >= 2) {
            pace.slow = 0;
            pace.ratio = Math.max(0.7, pace.ratio * 0.8);
            renderer.setPixelRatio(pace.ratio);
            resize();
            pace.skip = 1;
          }
        } else pace.slow = 0;
      }
    }

    // the first frame starts where the page already is (a refresh half-way
    // down must not replay the film from the top to catch up)
    if (state.fresh) {
      state.fresh = false;
      uniforms.uStage.value = state.target;
      uniforms.uFall.value = state.fall;
    }

    // ease toward the stage the scroll position asks for
    const u = uniforms.uStage;
    u.value += (state.target - u.value) * Math.min(1, dt * (reduce ? 60 : 4.5));

    uniforms.uFall.value += (state.fall - uniforms.uFall.value) * Math.min(1, dt * (reduce ? 60 : 7));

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

    // glitch amount: quiet idle, a burst every few seconds, spikes while the
    // shape is re-forming and when it is struck
    let amt = 0;
    if (!reduce) {
      const time = uniforms.uTime.value;
      const cycle = (time * 0.23) % 1;
      const burst = cycle > 0.9 ? Math.sin(((cycle - 0.9) / 0.1) * Math.PI) : 0;
      // only the way into the first shape is a morph now; after that the
      // footage runs unbroken
      const morph = u.value < 1 ? Math.min(1, Math.abs(u.value - Math.round(u.value)) * 2.4) : 0;
      // kept low: a faint idle, a small burst now and then, a little more on
      // the way in, on a strike and as the image breaks apart
      amt = Math.min(1, 0.012 + burst * 0.18 + morph * 0.3 + state.slashT * 0.22 + Math.sin(uniforms.uFall.value * Math.PI) * 0.05 * (1 - Math.min(1, state.lift * 4)));
    }
    // the opening cloud is left clean: the glitch only arrives with the first shape
    const shaped = Math.min(1, Math.max(0, u.value * 1.6 - 0.3));
    // and it dies away as the image breaks up, so the falling characters stay crisp
    postUniforms.uAmt.value = amt * shaped * (1 - Math.min(1, uniforms.uFall.value * 2.5) * 0.85);
    postUniforms.uScan.value = shaped * (1 - Math.min(1, state.lift * 3));

    if (state.lift !== state.lifted) {
      state.lifted = state.lift;
      if (state.lift > 0) camera.setViewOffset(width, height, 0, state.lift * height, width, height);
      else camera.clearViewOffset();
      postUniforms.uLift.value = state.lift;
    }
    renderer.setRenderTarget(target);
    renderer.clear();
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    renderer.render(postScene, postCam);

    if (plate) {
      // on from the first shape until the points start to fall
      const on = Math.min(1, Math.max(0, (u.value - 0.72) / 0.28));
      const off = Math.min(1, uniforms.uFall.value / 0.32);
      const o = on * on * (1 - off * off * (3 - 2 * off));
      plate.material.uniforms.uOpacity.value = o;
      plate.visible = o > 0.003;
      uniforms.uFly.value = u.value < 1 ? 1 : 0; // points only fly on the way in

      // ease the playhead (counted in frames) toward where the scroll asks
      // for it, keep the two frames around it on the two copies, and mix them
      // by how far the playhead sits between the frames actually on show
      const [a, b] = film.copies;
      if (a && a.el.duration && !film.failed) {
        const last = Math.floor(a.el.duration * FPS) - 1;
        if (!film.placed) {
          film.placed = true; // first time the clip's length is known: go straight there
          film.pos = state.scrub * last;
        }
        film.pos += (state.scrub * last - film.pos) * Math.min(1, dt * 5.5);
        const lo = Math.min(last - 1, Math.max(0, Math.floor(film.pos)));
        film.copies.forEach((copy, i) => {
          const need = lo % 2 === i ? lo : lo + 1; // even frames on one copy, odd on the other
          if (copy.tex && need !== copy.asked && !copy.el.seeking) {
            copy.asked = need;
            copy.el.currentTime = (need + 0.5) / FPS;
          }
        });
        let mix = 0;
        if (a.shown >= 0 && b.shown >= 0 && a.shown !== b.shown) {
          mix = Math.min(1, Math.max(0, (film.pos - a.shown) / (b.shown - a.shown)));
        } else if (a.shown < 0 && b.shown >= 0) {
          mix = 1;
        }
        plate.material.uniforms.uMix.value = mix;
        // until the clip shows a frame near the playhead, the plate holds the
        // opening still: right at the start, wrong anywhere else, so keep it
        // dark there and fade it in when the real frame arrives
        const near = (c) => c.shown >= 0 && Math.abs(c.shown - film.pos) < 4;
        const ok = film.pos < 3 || near(a) || near(b);
        film.seen += ((ok ? 1 : 0) - film.seen) * Math.min(1, dt * (ok ? 5 : 30));
      } else if (!reduce) {
        if (film.failed || performance.now() - film.born > 6000) {
          // the clip cannot play here (blocked, unsupported, or very slow to
          // arrive): cross-fade its first and last frames with the scroll
          if (!film.lastStill) {
            film.lastStill = new THREE.TextureLoader().load(photos.film.last);
            plate.material.uniforms.mapA.value = film.still;
            plate.material.uniforms.mapB.value = film.lastStill;
          }
          const k = Math.min(1, Math.max(0, state.scrub));
          plate.material.uniforms.uMix.value = k * k * (3 - 2 * k);
          film.seen = 1;
        } else {
          film.seen = state.scrub < 0.02 ? 1 : 0;
        }
      }
      plate.material.uniforms.uOpacity.value *= film.seen;
    }

    if (glows.length) {
      glowGroup.position.copy(group.position);
      glowGroup.quaternion.copy(group.quaternion);
      glowGroup.scale.copy(group.scale);
      const flick = reduce ? 1 : 0.85 + 0.15 * Math.sin(uniforms.uTime.value * 3.1) * Math.sin(uniforms.uTime.value * 1.3);
      const ink = uniforms.uInk.value;
      glows.forEach((g) => {
        const near = Math.max(0, 1 - Math.abs(u.value - g.stage) * 3);
        g.m.opacity = near * (1 - Math.min(1, uniforms.uFall.value * 4)) * flick * (1 - ink * 0.6);
      });
      renderer.autoClear = false;
      renderer.render(glowScene, camera);
      renderer.autoClear = true;
    }
    if (running) raf = requestAnimationFrame(tick);
  };

  const hitAt = new THREE.Vector3();
  return {
    hitTime: photos?.film?.hit?.at,
    /* Where the orb strikes, in canvas pixels, and how far through the clip
       the playhead is (0 → 1). Null when there is no footage. */
    hit: () => {
      if (!plate || !photos.film.hit) return null;
      const { u: hu, v: hv } = photos.film.hit;
      hitAt.set((hu - 0.5) * PLATE_WIDTH, (0.5 - hv) * ((PLATE_WIDTH * 9) / 16), 0);
      plate.localToWorld(hitAt).project(camera);
      const [a] = film.copies;
      const last = a && a.el.duration ? Math.floor(a.el.duration * FPS) - 1 : 0;
      return {
        x: (hitAt.x * 0.5 + 0.5) * width,
        y: (-hitAt.y * 0.5 + 0.5) * height,
        playhead: last && !film.failed ? film.pos / last : state.scrub,
      };
    },
    // once the film unpins it scrolls away with the page: `value` is how far,
    // in screen heights. The canvas itself stays put so the falling points
    // can carry on over the next section.
    setLift: (value) => {
      state.lift = Math.max(0, value);
    },
    setPageLight: (isLight) => {
      postUniforms.uPageInk.value = isLight ? 1 : 0;
    },
    // 0 → 1: where the footage's playhead should be
    setScrub: (value) => {
      state.scrub = Math.min(1, Math.max(0, value));
    },
    setFall: (value) => {
      state.fall = reduce ? 0 : value;
    },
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
      // the canvas is fixed to the screen: leave nothing on it
      renderer.setRenderTarget(null);
      renderer.clear();
    },
    dispose: () => {
      running = false;
      cancelAnimationFrame(raf);
      geo.dispose();
      mat.dispose();
      streak.geometry.dispose();
      streakMat.dispose();
      uniforms.uGlyphs.value.dispose();
      glowTex.dispose();
      if (plate) {
        plate.material.dispose();
        plate.geometry.dispose();
        film.still.dispose();
        film.lastStill?.dispose();
        film.copies.forEach((copy) => {
          copy.tex?.dispose();
          copy.el.removeAttribute('src');
          copy.el.load();
        });
      }
      glows.forEach((g) => g.m.dispose());
      target.dispose();
      postMat.dispose();
      postQuad.geometry.dispose();
      renderer.dispose();
    },
  };
}
