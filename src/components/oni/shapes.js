import ringsStill from '../../assets/oni/rings.webp';
import burstStill from '../../assets/oni/burst.webp';
import ringsVideo from '../../assets/oni/rings.mp4';
import burstVideo from '../../assets/oni/burst.mp4';

/* Point clouds for the hero film. Every shape is put on an offscreen 2D
   canvas (a cut-out museum photo, or a drawing as the fallback) and its
   opaque pixels are sampled into coloured 3D points. */

const sym = (ctx, fn) => {
  fn();
  ctx.save();
  ctx.scale(-1, 1);
  fn();
  ctx.restore();
};

/* draw → flat [x, y, r, g, b, …] for every opaque pixel (x/y relative to centre, y up) */
function rasterise(w, h, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.translate(w / 2, h / 2);
  draw(ctx);
  const { data } = ctx.getImageData(0, 0, w, h);
  const out = [];
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const i = (y * w + x) * 4;
      if (data[i + 3] > 140) {
        out.push(x - w / 2, h / 2 - y, data[i] / 255, data[i + 1] / 255, data[i + 2] / 255);
      }
    }
  }
  return out;
}

/* ── source footage ───────────────────────────────────────────
   Two clips cut from an animation of the illustration (see reference/oni/
   CREDITS.md), and the frame each one opens on. The frames are sampled into
   points the same way as the drawn shapes; the clips play over them. */

// the part of the frame that holds the hat and eyes: [left, top, right, bottom]
const FULL = [0, 0, 1, 1];
const FACE = [0.15, 0, 0.85, 0.7];

/* How much of the footage shows at a point of the frame (x from the left, y
   from the top, both 0–1): it fades out on the left, under the copy, and
   softly at the other edges. Keep in step with PLATE_FRAG in scene.js. */
const ramp = (a, b, v) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const plateFade = (x, y) =>
  ramp(0.04, 0.34, x) * (1 - ramp(0.8, 0.93, x)) * ramp(0, 0.14, y) * (1 - ramp(0.86, 1, y));

async function samplePhoto(url, { width, crop = FULL, detail = 1, gamma = 1 }) {
  const img = new Image();
  img.src = url;
  await img.decode();
  const sx = crop[0] * img.naturalWidth;
  const sy = crop[1] * img.naturalHeight;
  const sw = (crop[2] - crop[0]) * img.naturalWidth;
  const sh = (crop[3] - crop[1]) * img.naturalHeight;
  // sampled `detail` times finer than its nominal size, then scaled back
  const w = Math.round(width * detail);
  const h = Math.round((width * detail * sh) / sw);
  const all = rasterise(w, h, (ctx) => ctx.drawImage(img, sx, sy, sw, sh, -w / 2, -h / 2, w, h));
  // the footage sits on black: drop the dark pixels, and thin the points out
  // where the plate itself fades
  const flat = [];
  for (let k = 0; k < all.length; k += 5) {
    if (Math.max(all[k + 2], all[k + 3], all[k + 4]) < 0.13) continue;
    if (Math.random() > plateFade(all[k] / w + 0.5, 0.5 - all[k + 1] / h)) continue;
    flat.push(all[k] / detail, all[k + 1] / detail, all[k + 2], all[k + 3], all[k + 4]);
  }
  // stretch levels between the 6th and 99.5th percentile
  const lum = [];
  for (let k = 0; k < flat.length; k += 5) lum.push(Math.max(flat[k + 2], flat[k + 3], flat[k + 4]));
  lum.sort((a, b) => a - b);
  const lo = lum[Math.floor(lum.length * 0.06)] || 0;
  const top = lum[Math.floor(lum.length * 0.995)] || 1;
  for (let k = 0; k < flat.length; k += 5) {
    for (let c = 2; c < 5; c += 1) {
      flat[k + c] = Math.min(1, Math.max(0, (flat[k + c] - lo) / (top - lo || 1))) ** gamma;
    }
  }
  return { flat, w: w / detail, h: h / detail };
}

export async function loadPhotos() {
  const [rings, face, burst] = await Promise.all([
    samplePhoto(ringsStill, { width: 520, detail: 2, gamma: 0.7 }),
    samplePhoto(ringsStill, { width: 520, detail: 2, gamma: 0.7, crop: FACE }),
    samplePhoto(burstStill, { width: 520, detail: 2, gamma: 0.7 }),
  ]);
  return {
    rings,
    face,
    burst,
    // what the scene shows over the points at each stage. `loopFrom`: the clip
    // plays through once, then loops from this time (seconds) to its end.
    plates: [
      { stage: 1, still: ringsStill, video: ringsVideo, crop: FULL },
      { stage: 2, still: ringsStill, video: ringsVideo, crop: FACE },
      { stage: 3, still: burstStill, video: burstVideo, crop: FULL, loopFrom: 2.5 },
    ],
  };
}

/* ── oni mask ─────────────────────────────────────────────── */
function drawMask(ctx) {
  // horns (behind the face)
  sym(ctx, () => {
    const g = ctx.createLinearGradient(60, -110, 140, -240);
    g.addColorStop(0, '#b98a4e');
    g.addColorStop(0.55, '#f1ddb0');
    g.addColorStop(1, '#fff6dc');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(48, -118);
    ctx.quadraticCurveTo(62, -205, 142, -246);
    ctx.quadraticCurveTo(122, -175, 118, -98);
    ctx.closePath();
    ctx.fill();
  });

  // face
  const face = ctx.createRadialGradient(0, -20, 20, 0, 10, 230);
  face.addColorStop(0, '#ff5a44');
  face.addColorStop(0.55, '#d92534');
  face.addColorStop(1, '#7d0f1e');
  ctx.fillStyle = face;
  ctx.beginPath();
  ctx.moveTo(0, -138);
  ctx.bezierCurveTo(72, -142, 132, -112, 142, -42);
  ctx.bezierCurveTo(152, 22, 150, 62, 122, 112);
  ctx.bezierCurveTo(100, 152, 60, 192, 0, 198);
  ctx.bezierCurveTo(-60, 192, -100, 152, -122, 112);
  ctx.bezierCurveTo(-150, 62, -152, 22, -142, -42);
  ctx.bezierCurveTo(-132, -112, -72, -142, 0, -138);
  ctx.fill();

  // nose
  ctx.fillStyle = '#ff8a66';
  ctx.beginPath();
  ctx.moveTo(0, -8);
  ctx.bezierCurveTo(16, 18, 44, 52, 40, 72);
  ctx.quadraticCurveTo(22, 92, 0, 84);
  ctx.quadraticCurveTo(-22, 92, -40, 72);
  ctx.bezierCurveTo(-44, 52, -16, 18, 0, -8);
  ctx.fill();

  // brow ridges
  sym(ctx, () => {
    ctx.fillStyle = '#ffc24d';
    ctx.beginPath();
    ctx.moveTo(10, -36);
    ctx.quadraticCurveTo(68, -92, 138, -82);
    ctx.quadraticCurveTo(84, -52, 20, -12);
    ctx.closePath();
    ctx.fill();
  });

  // carved gaps: eyes, mouth, nostrils, creases
  ctx.globalCompositeOperation = 'destination-out';
  sym(ctx, () => {
    ctx.beginPath(); // eye socket
    ctx.moveTo(30, 6);
    ctx.quadraticCurveTo(82, -42, 128, -44);
    ctx.quadraticCurveTo(106, 12, 36, 24);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath(); // nostril
    ctx.ellipse(18, 74, 8, 4.5, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineCap = 'round';
    ctx.lineWidth = 6;
    ctx.beginPath(); // forehead crease
    ctx.moveTo(6, -62);
    ctx.quadraticCurveTo(22, -98, 44, -112);
    ctx.stroke();
    ctx.lineWidth = 5;
    ctx.beginPath(); // cheek crease
    ctx.moveTo(52, 66);
    ctx.quadraticCurveTo(100, 62, 126, 30);
    ctx.stroke();
  });
  ctx.beginPath(); // mouth
  ctx.moveTo(-104, 104);
  ctx.quadraticCurveTo(0, 82, 104, 104);
  ctx.quadraticCurveTo(92, 168, 0, 174);
  ctx.quadraticCurveTo(-92, 168, -104, 104);
  ctx.fill();
  ctx.globalCompositeOperation = 'source-over';

  // eyes
  sym(ctx, () => {
    ctx.fillStyle = '#ffe680';
    ctx.beginPath();
    ctx.arc(80, -12, 11, 0, Math.PI * 2);
    ctx.fill();
  });

  // teeth
  const bone = '#f6e7c4';
  ctx.fillStyle = bone;
  for (let i = -2; i <= 2; i += 1) {
    const x = i * 23;
    const top = 104 - 11 * (1 - (x / 104) ** 2);
    ctx.beginPath();
    ctx.roundRect(x - 9, top - 1, 18, 21, [0, 0, 5, 5]);
    ctx.fill();
    const bottom = 104 + 68 * Math.sqrt(1 - (x / 104) ** 2);
    ctx.beginPath();
    ctx.roundRect(x - 9, bottom - 17, 18, 17, [5, 5, 0, 0]);
    ctx.fill();
  }
  sym(ctx, () => {
    ctx.beginPath(); // upper fang
    ctx.moveTo(56, 98);
    ctx.lineTo(82, 101);
    ctx.lineTo(71, 152);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath(); // lower tusk, rising outside the lip
    ctx.moveTo(70, 164);
    ctx.lineTo(99, 150);
    ctx.quadraticCurveTo(116, 108, 108, 60);
    ctx.quadraticCurveTo(94, 112, 70, 164);
    ctx.fill();
  });
}

const maskDepth = (x, y) => {
  const bulge = Math.sqrt(Math.max(0, 1 - (x / 175) ** 2 - ((y + 20) / 250) ** 2));
  const nose = 0.42 * Math.exp(-((x / 42) ** 2 + ((y + 42) / 62) ** 2));
  const horn = y > 130 ? -(y - 130) * 0.004 : 0; // horns sweep back
  return bulge * 0.95 + nose + horn;
};

/* ── katana ───────────────────────────────────────────────── */
function drawKatana(ctx) {
  const OFF = -250; // centre the whole sword
  const BLADE = 740;
  const sori = (x) => -46 * (x / BLADE) ** 2; // curvature (canvas y is down)
  ctx.save();
  ctx.translate(OFF, 0);

  // blade
  const g = ctx.createLinearGradient(0, -60, 0, 14);
  g.addColorStop(0, '#6f8fc4');
  g.addColorStop(0.5, '#b9d2f2');
  g.addColorStop(1, '#f6fbff');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(0, -11);
  for (let x = 0; x <= BLADE; x += 20) ctx.lineTo(x, sori(x) - 11);
  ctx.lineTo(BLADE + 4, sori(BLADE) - 11); // tip
  for (let x = BLADE - 60; x >= 0; x -= 20) ctx.lineTo(x, sori(x) + 11);
  ctx.closePath();
  ctx.fill();
  // hamon (temper line) as a carved wave
  ctx.globalCompositeOperation = 'destination-out';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  for (let x = 30; x <= BLADE - 70; x += 6) {
    const y = sori(x) + 3 + Math.sin(x / 15) * 2.4;
    if (x === 30) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.globalCompositeOperation = 'source-over';

  // habaki + tsuba (collar and guard)
  ctx.fillStyle = '#e9bf55';
  ctx.fillRect(-2, -13, 24, 26);
  ctx.beginPath();
  ctx.ellipse(-8, 0, 9, 36, 0, 0, Math.PI * 2);
  ctx.fill();

  // tsuka (wrapped handle) + kashira (cap)
  ctx.fillStyle = '#a3182a';
  ctx.fillRect(-232, -12, 216, 24);
  ctx.fillStyle = '#f0cc6c';
  for (let x = -220; x < -24; x += 26) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 9, -8);
    ctx.lineTo(x + 18, 0);
    ctx.lineTo(x + 9, 8);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#e9bf55';
  ctx.beginPath();
  ctx.roundRect(-244, -13, 14, 26, 5);
  ctx.fill();
  ctx.restore();
}

/* ── build the four stage targets ─────────────────────────── */
const EMBER = [
  [1.0, 0.55, 0.26],
  [1.0, 0.33, 0.2],
  [0.86, 0.15, 0.2],
  [1.0, 0.82, 0.45],
];

// scale that makes a 520 px wide sample as wide as the scene's video plates
export const PLATE_WIDTH = 9.6;
const PLATE = PLATE_WIDTH / 5.2;

export function buildStages(count, photos = null, rand = Math.random) {
  const mask = rasterise(360, 520, drawMask);
  const katana = rasterise(1040, 150, drawKatana);
  const nMask = mask.length / 5;
  const nKat = katana.length / 5;

  const pos = [0, 1, 2, 3].map(() => new Float32Array(count * 3));
  const col = [0, 1, 2, 3].map(() => new Float32Array(count * 3));
  const rnd = new Float32Array(count * 4);

  const U = 1 / 100; // canvas px → world units

  const putMask = (stage, i, scale) => {
    const k = ((rand() * nMask) | 0) * 5;
    const x = mask[k];
    const y = mask[k + 1];
    pos[stage].set([x * U * scale, (y + 25) * U * scale, (maskDepth(x, y) - 0.5) * scale], i * 3);
    col[stage].set([mask[k + 2], mask[k + 3], mask[k + 4]], i * 3);
  };

  // which mask pixels are solid, so the katana can sit behind the mask
  const MW = 360;
  const MH = 520;
  // the mask's silhouette per row (carved holes count as solid)
  const rowMin = new Int16Array(MH).fill(MW);
  const rowMax = new Int16Array(MH).fill(-1);
  for (let k = 0; k < mask.length; k += 5) {
    const x = mask[k] + MW / 2;
    const y = MH / 2 - mask[k + 1];
    if (x < rowMin[y]) rowMin[y] = x;
    if (x > rowMax[y]) rowMax[y] = x;
  }
  const behindMask = (wx, wy, maskScale) => {
    const x = Math.round(wx / (U * maskScale) + MW / 2);
    const y = Math.round(MH / 2 - (wy / (U * maskScale) - 25));
    return y >= 0 && y < MH && x >= rowMin[y] - 3 && x <= rowMax[y] + 3;
  };

  const putKatana = (stage, i, scale, angle, ox, oy, oz, hideBehind = 0) => {
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    let k = 0;
    let wx = 0;
    let wy = 0;
    for (let tries = 0; tries < 16; tries += 1) {
      k = ((rand() * nKat) | 0) * 5;
      const x = katana[k] * U * scale;
      const y = katana[k + 1] * U * scale;
      wx = x * c - y * s + ox;
      wy = x * s + y * c + oy;
      if (!hideBehind || !behindMask(wx, wy, hideBehind)) break;
    }
    pos[stage].set([wx, wy, oz + (rand() - 0.5) * 0.05], i * 3);
    col[stage].set([katana[k + 2], katana[k + 3], katana[k + 4]], i * 3);
  };

  // a point from a photo: brighter pixels are picked more often, and stand
  // slightly proud, so highlights carry the form
  const putPhoto = (stage, i, photo, scale, angle = 0, ox = 0, oy = 0, relief = 0.5, floor = 0.04) => {
    const { flat, w } = photo;
    const n = flat.length / 5;
    let k = 0;
    let l = 0;
    for (let tries = 0; tries < 10; tries += 1) {
      k = ((rand() * n) | 0) * 5;
      l = (flat[k + 2] + flat[k + 3] + flat[k + 4]) / 3;
      if (rand() < floor + l) break; // shadows stay sparse and dark
    }
    const x = flat[k] * U * scale;
    const y = flat[k + 1] * U * scale;
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    const dome = Math.cos(Math.min(1, Math.abs(flat[k]) / (w / 2)) * 1.4);
    pos[stage].set(
      [x * c - y * s + ox, x * s + y * c + oy, ((l - 0.5) * 0.4 + dome * 0.6 - 0.4) * relief * scale],
      i * 3
    );
    col[stage].set([flat[k + 2], flat[k + 3], flat[k + 4]], i * 3);
  };

  for (let i = 0; i < count; i += 1) {
    rnd.set([rand(), rand(), rand(), rand()], i * 4);

    // 0 — embers: a loose cloud
    const r = 0.6 + rand() ** 0.7 * 3.4;
    const a = rand() * Math.PI * 2;
    pos[0].set([Math.cos(a) * r * 1.05, Math.sin(a) * r * 0.85, (rand() - 0.5) * 3], i * 3);
    col[0].set(EMBER[(rand() * EMBER.length) | 0], i * 3);

    // 1 — the chess piece in the hand (the katana, when drawn)
    if (photos) putPhoto(1, i, photos.rings, PLATE, 0, 0, 0, 0.15, 0.05);
    else putKatana(1, i, 0.56, 0.42, -0.2, 0, 0);

    // 2 — the mask alone
    if (photos) putPhoto(2, i, photos.face, PLATE, 0, 0, 0, 0.15, 0.05);
    else putMask(2, i, 0.86);

    // 3 — mask in front, katana crossing behind it
    if (photos) putPhoto(3, i, photos.burst, PLATE, 0, 0, 0, 0.15, 0.05);
    else if (i % 10 < 7) putMask(3, i, 0.8);
    else putKatana(3, i, 0.66, 0.72, 0.1, -0.1, -0.9, 0.8);
  }

  return { pos, col, rnd };
}
