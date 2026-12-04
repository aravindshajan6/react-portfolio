import { useEffect } from 'react';

/* Flies a digit onto every letter rendered by <Decode> inside `sectionRef`,
   drawing them on the fixed canvas in `canvasRef`. See components/Decode.jsx. */
const GLYPHS = '0101010101{}<>/=';
const LAND = 0.7; // a letter lands when it is this far down the screen
const FLIGHT = 0.8; // and its digit set off this many screens of scroll earlier
const smooth = (t) => t * t * (3 - 2 * t);
// two uniform numbers → one that clusters around 0 (roughly -2 … 2)
const bell = (u, v) => Math.sqrt(-2 * Math.log(1 - u * 0.999)) * Math.cos(6.2832 * v) * 0.8;

export default function useWriter(sectionRef, canvasRef) {
  useEffect(() => {
    const section = sectionRef.current;
    const canvas = canvasRef.current;
    if (!section || !canvas) return undefined;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;

    const ctx = canvas.getContext('2d');
    const spans = [...section.querySelectorAll('.decode__c')];
    const seeds = spans.map(() => [Math.random(), Math.random(), Math.random(), Math.random()]);
    spans.forEach((el) => {
      el.dataset.s = '0';
    });
    let parts = [];
    let filmBottom = 0;
    let ink = '#eef1f2';
    let from = 0; // scroll range in which any digit is in the air
    let to = 0;
    let raf = 0;
    let vw = 0;
    let vh = 0;

    const measure = () => {
      vw = window.innerWidth;
      vh = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(vw * dpr);
      canvas.height = Math.round(vh * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const film = document.getElementById('home');
      filmBottom = film ? film.offsetTop + film.offsetHeight : 0;
      ink = getComputedStyle(section).color;
      const narrow = vw < 900;
      const sizes = new Map();
      const sy = window.scrollY;
      parts = spans.map((el, i) => {
        const r = el.getBoundingClientRect();
        const block = el.parentElement;
        if (!sizes.has(block)) {
          const cs = getComputedStyle(block);
          sizes.set(block, { size: parseFloat(cs.fontSize), box: block.getBoundingClientRect() });
        }
        const { size, box } = sizes.get(block);
        const [a, b, c, d] = seeds[i];
        const tx = r.left + r.width / 2;
        const ty = r.top + r.height / 2 + sy;
        // later letters on a line land a little later: it is written left to right
        const along = box.width ? (r.left - box.left) / box.width : 0;
        const end = ty - vh * LAND + along * vh * 0.1 + (a - 0.5) * vh * 0.03;
        const start = end - vh * FLIGHT * (0.6 + b * 0.8); // some drop fast, some drift
        return {
          el,
          tx,
          ty,
          size,
          start,
          end,
          // it sets off from inside the falling swarm: a loose cloud around
          // where the figure broke apart, thick in the middle, thin at the edges
          sx: vw * ((narrow ? 0.5 : 0.6) + bell(c, a) * (narrow ? 0.2 : 0.15)),
          sy: start + vh * (0.34 + bell(d, b) * 0.13),
          from: 13 + a * 12,
          sway: (b - 0.5) * 2,
          tick: Math.floor(c * 9),
          on: false,
        };
      });
      from = Math.min(...parts.map((p) => p.start));
      to = Math.max(...parts.map((p) => p.end));
    };

    const paint = () => {
      raf = 0;
      const y = window.scrollY;
      ctx.clearRect(0, 0, vw, vh);
      if (!parts.length) return;
      const flick = Math.floor(performance.now() / 85);
      let flying = 0;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      parts.forEach((p) => {
        const t = (y - p.start) / (p.end - p.start);
        const landed = t >= 1;
        if (landed !== p.on) {
          p.on = landed;
          if (landed) {
            delete p.el.dataset.s;
            p.el.classList.add('is-landed');
          } else {
            p.el.dataset.s = '0';
            p.el.classList.remove('is-landed');
          }
        }
        if (t <= 0 || landed) return;
        flying += 1;
        // across early, down late: it drifts over its column, then drops in
        const px = p.sx + (p.tx - p.sx) * smooth(Math.min(1, t * 1.25)) + Math.sin(t * 7 + p.tick) * p.sway * 16 * (1 - t);
        const py = p.sy + (p.ty - p.sy) * t ** 1.5;
        const size = p.from + (p.size * 0.92 - p.from) * smooth(Math.max(0, (t - 0.45) / 0.55));
        ctx.globalAlpha = Math.min(1, t / 0.14);
        // white while it is still over the dark film, the page's ink below it
        ctx.fillStyle = py < filmBottom ? '#eef1f2' : ink;
        ctx.font = `500 ${size.toFixed(1)}px "JetBrains Mono", ui-monospace, monospace`;
        ctx.fillText(GLYPHS[(flick + p.tick) % GLYPHS.length], px, py - y);
      });
      ctx.globalAlpha = 1;
      // keep the digits flickering while any are in the air
      if (flying) raf = requestAnimationFrame(paint);
    };

    const onScroll = () => {
      const y = window.scrollY;
      if (!raf && y > from - vh && y < to + vh) raf = requestAnimationFrame(paint);
    };
    const remeasure = () => {
      measure();
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(paint);
    };

    remeasure();
    document.fonts?.ready.then(remeasure).catch(() => {});
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', remeasure);
    const theme = new MutationObserver(remeasure);
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    // the page's height changes as images and sections load in above
    const grown = new ResizeObserver(remeasure);
    grown.observe(document.body);

    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', remeasure);
      theme.disconnect();
      grown.disconnect();
      cancelAnimationFrame(raf);
      spans.forEach((el) => {
        delete el.dataset.s;
      });
    };
  }, [sectionRef, canvasRef]);
}
