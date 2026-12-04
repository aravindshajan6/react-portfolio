/* Backdrop for the hero film: columns of binary drifting down and a few
   circuit traces, drawn on a plain 2D canvas at a low frame rate. */

const FONT = 13;
const STEP = 18; // row height
const GAP = 46; // column pitch

export function createRain(canvas, { reduce = false } = {}) {
  const ctx = canvas.getContext('2d');
  let w = 1;
  let h = 1;
  let cols = [];
  let traces = [];
  let raf = 0;
  let last = 0;
  let running = false;

  const isLight = () => document.documentElement.getAttribute('data-theme') === 'light';

  const build = () => {
    cols = [];
    for (let x = GAP / 2; x < w; x += GAP) {
      if (Math.random() < 0.42) continue;
      const rows = 8 + Math.floor(Math.random() * 30);
      cols.push({
        x: x + (Math.random() - 0.5) * 14,
        y: Math.random() * h,
        speed: 0.25 + Math.random() * 0.6, // rows per tick
        bits: Array.from({ length: rows }, () => (Math.random() < 0.5 ? '0' : '1')),
        dim: 0.35 + Math.random() * 0.65,
      });
    }
    // traces: down, a 45° jog, down again, ending in a dot
    traces = [];
    const n = Math.max(5, Math.round(w / 170));
    for (let i = 0; i < n; i += 1) {
      const x = Math.random() * w;
      const a = h * (0.08 + Math.random() * 0.3);
      const jog = (Math.random() < 0.5 ? -1 : 1) * (30 + Math.random() * 90);
      const b = a + Math.abs(jog) + h * (0.1 + Math.random() * 0.4);
      traces.push([x, 0, x, a, x + jog, a + Math.abs(jog), x + jog, b]);
    }
  };

  const draw = () => {
    const light = isLight();
    const ink = light ? '20, 40, 48' : '170, 215, 225';
    ctx.clearRect(0, 0, w, h);

    ctx.lineWidth = 1;
    ctx.strokeStyle = `rgba(${ink}, 0.16)`;
    ctx.fillStyle = `rgba(${ink}, 0.3)`;
    traces.forEach((t) => {
      ctx.beginPath();
      ctx.moveTo(t[0], t[1]);
      ctx.lineTo(t[2], t[3]);
      ctx.lineTo(t[4], t[5]);
      ctx.lineTo(t[6], t[7]);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(t[6], t[7], 2.2, 0, Math.PI * 2);
      ctx.fill();
    });

    ctx.font = `${FONT}px "JetBrains Mono", ui-monospace, monospace`;
    ctx.textAlign = 'center';
    cols.forEach((c) => {
      const len = c.bits.length;
      for (let i = 0; i < len; i += 1) {
        const y = c.y - i * STEP;
        if (y < -STEP || y > h + STEP) continue;
        // the leading bit is brightest, the tail fades
        const a = (i === 0 ? 0.75 : 0.34 * (1 - i / len) + 0.05) * c.dim;
        ctx.fillStyle = i === 0 && !light ? `rgba(110, 235, 250, ${a})` : `rgba(${ink}, ${a})`;
        ctx.fillText(c.bits[i], c.x, y);
      }
    });
  };

  const tick = (now) => {
    if (!running) return;
    raf = requestAnimationFrame(tick);
    if (now - last < 70) return; // ~14 fps is plenty
    last = now;
    cols.forEach((c) => {
      c.y += c.speed * STEP * 0.35;
      if (Math.random() < 0.06) c.bits[Math.floor(Math.random() * c.bits.length)] = Math.random() < 0.5 ? '0' : '1';
      if (c.y - c.bits.length * STEP > h) c.y = -Math.random() * h * 0.4;
    });
    draw();
  };

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = canvas.clientWidth || 1;
    h = canvas.clientHeight || 1;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    build();
    draw();
  };
  resize();

  return {
    resize,
    redraw: draw,
    start() {
      if (running || reduce) return;
      running = true;
      raf = requestAnimationFrame(tick);
    },
    stop() {
      running = false;
      cancelAnimationFrame(raf);
    },
    dispose() {
      running = false;
      cancelAnimationFrame(raf);
    },
  };
}
