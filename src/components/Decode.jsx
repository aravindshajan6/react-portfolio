import { createElement, useEffect, useRef } from 'react';

/* Text that the hero's falling characters "write": as the element scrolls
   into view its letters start as flickering 0s and 1s and settle, left to
   right, into the real text. Every letter keeps its own width the whole time
   (the digit is drawn over an invisible copy of it), so nothing reflows.
   Screen readers get the plain text; with reduced motion it is just text. */
const GLYPHS = '0101010101{}<>/=';
const pick = () => GLYPHS[Math.floor(Math.random() * GLYPHS.length)];

export default function Decode({ as = 'p', text, className = '', ...rest }) {
  const ref = useRef(null);

  useEffect(() => {
    const root = ref.current;
    if (!root || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const chars = [...root.querySelectorAll('.decode__c')];
    const total = chars.length || 1;
    const states = new Array(chars.length).fill(-1); // 0 hidden, 1 digit, 2 letter
    let raf = 0;
    let timer = 0;
    let done = false;

    const paint = () => {
      raf = 0;
      const vh = window.innerHeight;
      const top = root.getBoundingClientRect().top;
      // starts as the text enters at the bottom, finished by mid-screen
      const p = Math.min(1, Math.max(0, (vh * 0.96 - top) / (vh * 0.5)));
      let live = 0;
      chars.forEach((el, i) => {
        const lead = p * 1.3 - i / total;
        const s = p >= 1 || lead > 0.3 ? 2 : lead > 0 ? 1 : 0;
        if (s === 1) {
          el.dataset.g = pick();
          live += 1;
        }
        if (s === states[i]) return;
        states[i] = s;
        if (s === 2) {
          delete el.dataset.s;
          delete el.dataset.g;
        } else el.dataset.s = s;
      });
      // keep the digits flickering while any are on show
      clearTimeout(timer);
      if (live) timer = setTimeout(paint, 70);
      if (p >= 1) {
        done = true; // written once, it stays written
        window.removeEventListener('scroll', onScroll);
      }
    };
    const onScroll = () => {
      if (!raf && !done) raf = requestAnimationFrame(paint);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    paint();
    return () => {
      window.removeEventListener('scroll', onScroll);
      cancelAnimationFrame(raf);
      clearTimeout(timer);
    };
  }, [text]);

  return createElement(
    as,
    { ...rest, ref, className: `decode ${className}`.trim(), 'aria-label': text },
    [...text].map((ch, i) =>
      ch === ' ' ? (
        ' '
      ) : (
        // eslint-disable-next-line react/no-array-index-key
        <span className="decode__c" aria-hidden="true" key={i}>
          {ch}
        </span>
      )
    )
  );
}
