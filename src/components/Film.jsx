import { useEffect, useRef, useState } from 'react';
import { film, profile } from '../content';
import { scrollToSection } from '../lib/motion';
import { createRain } from './oni/rain';
import './film.css';

const LAST = film.length - 1;
const pad = (n) => String(n + 1).padStart(2, '0');
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

/* After the last stage the film stays pinned for a little longer while the
   figure breaks into characters and drops toward the next section. Keep in
   step with the height in film.css. */
const FALL = 0.8; // in viewport heights

/* Scroll position → stage. Each stage holds for a while, then hands over, so
   the shapes are fully formed most of the time and morph in short bursts. */
const stageAt = (progress) => {
  const s = clamp(progress, 0, 1) * LAST;
  const i = Math.floor(s);
  const f = clamp((s - i - 0.3) / 0.4, 0, 1);
  return Math.min(LAST, i + f * f * (3 - 2 * f));
};

export default function Film() {
  const rootRef = useRef(null);
  const canvasRef = useRef(null);
  const rainRef = useRef(null);
  const sceneRef = useRef(null);
  const stageRef = useRef(null);
  const hitRef = useRef(null);
  // the orb has struck: the button it leaves behind is on show
  const [struck, setStruck] = useState(false);
  // no scene (no WebGL, reduced motion): the button sits in the copy instead
  const [plain, setPlain] = useState(true);
  const [stage, setStage] = useState(0);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const root = rootRef.current;
    const canvas = canvasRef.current;
    if (!root || !canvas) return undefined;

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const mobile = window.matchMedia('(max-width: 768px)').matches;
    // the film is a dark stage in both themes: the artwork is painted for black
    const isLight = () => false;
    let scene = null;
    let disposed = false;
    const rain = rainRef.current ? createRain(rainRef.current, { reduce }) : null;

    const onScroll = () => {
      const vh = window.innerHeight;
      const span = root.offsetHeight - vh - FALL * vh; // the part the stages share
      const y = window.scrollY - root.offsetTop;
      const s = reduce || span <= 0 ? LAST : stageAt(y / span);
      // it keeps falling while the film scrolls away, so the last characters
      // drop off the bottom edge, where the next section begins
      const fall = reduce || span <= 0 ? 0 : clamp((y - span) / ((FALL + 0.9) * vh), 0, 1);
      scene?.setStage(s);
      scene?.setFall(fall);
      scene?.setLift(reduce ? 0 : Math.max(0, y - (root.offsetHeight - vh)) / vh);
      // the footage runs from the first shape (a quarter of the way in) to the
      // end of the stages, one frame per bit of scroll
      scene?.setScrub(reduce || span <= 0 ? 1 : (y / span - 0.25) / 0.75);
      root.style.setProperty('--fall', fall.toFixed(3));
      setStage(reduce ? 0 : Math.round(s));
    };
    const onResize = () => {
      scene?.resize();
      rain?.resize();
      onScroll();
    };
    // the copy leans a few degrees toward the pointer (mouse only)
    const tilts = !reduce && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    // the lean glides to the pointer a little each frame, then rests
    const tilt = { x: 0, y: 0, tx: 0, ty: 0, raf: 0 };
    const glide = () => {
      tilt.x += (tilt.tx - tilt.x) * 0.09;
      tilt.y += (tilt.ty - tilt.y) * 0.09;
      root.style.setProperty('--tilt-x', tilt.x.toFixed(4));
      root.style.setProperty('--tilt-y', tilt.y.toFixed(4));
      const moving = Math.abs(tilt.tx - tilt.x) + Math.abs(tilt.ty - tilt.y) > 0.002;
      tilt.raf = moving ? requestAnimationFrame(glide) : 0;
    };
    const onMove = (e) => {
      scene?.setPointer(e.clientX, e.clientY);
      if (!tilts) return;
      tilt.tx = (e.clientX / window.innerWidth) * 2 - 1;
      tilt.ty = (e.clientY / window.innerHeight) * 2 - 1;
      if (!tilt.raf) tilt.raf = requestAnimationFrame(glide);
    };
    const onLeave = () => {
      scene?.clearPointer();
      tilt.tx = 0;
      tilt.ty = 0;
      if (tilts && !tilt.raf) tilt.raf = requestAnimationFrame(glide);
    };
    const onDown = (e) => {
      if (e.target.closest('a, button')) return;
      scene?.slash(e.clientX, e.clientY);
    };

    /* The "See the work" button appears where the thrown orb strikes the
       frame. Each frame, ask the scene where that point is on screen and
       whether the footage has reached the strike. */
    let follow = 0;
    let wasStruck = false;
    const track = () => {
      follow = requestAnimationFrame(track);
      const h = scene?.hit();
      const el = hitRef.current;
      const stage = stageRef.current;
      if (!h || !el || !stage) return;
      const box = stage.getBoundingClientRect();
      const half = el.offsetWidth / 2 + 16;
      const x = clamp(h.x, half, box.width - half);
      let y = clamp(h.y - box.top, 90, box.height - 60);
      // on narrow screens the copy sits under the scene: keep the button above it
      if (box.width < 900) {
        const note = stage.querySelector('.film__note.is-on');
        if (note) y = Math.min(y, Math.max(90, note.getBoundingClientRect().top - box.top - 44));
      }
      el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -50%)`;
      const at = scene.hitTime ?? 0.9;
      const now = wasStruck ? h.playhead > at - 0.05 : h.playhead >= at;
      if (now !== wasStruck) {
        wasStruck = now;
        setStruck(now);
      }
    };

    // only render while the film is on screen
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        scene?.start();
        rain?.start();
        if (scene && !reduce && !follow) follow = requestAnimationFrame(track);
      } else {
        scene?.stop();
        rain?.stop();
        cancelAnimationFrame(follow);
        follow = 0;
      }
    });

    const pageLight = () => document.documentElement.dataset.theme === 'light';
    const themeWatch = new MutationObserver(() => {
      scene?.setLight(isLight());
      scene?.setPageLight(pageLight());
      rain?.redraw();
    });

    Promise.all([
      import('./oni/scene'),
      // the photos are a nicety: without them the scene draws its own shapes
      import('./oni/shapes').then((m) => m.loadPhotos()).catch(() => null),
    ])
      .then(([{ createOniScene }, photos]) => {
        if (disposed) return;
        try {
          scene = createOniScene(canvas, { mobile, reduce, light: isLight(), photos });
        } catch (err) {
          return; // no WebGL: the copy still reads fine on its own
        }
        sceneRef.current = scene;
        setPlain(reduce || !scene.hit());
        scene.setPageLight(document.documentElement.dataset.theme === 'light');
        onScroll();
        io.observe(root);
        themeWatch.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
        setReady(true);
      })
      .catch(() => {});

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize);
    root.addEventListener('pointermove', onMove, { passive: true });
    root.addEventListener('pointerleave', onLeave);
    root.addEventListener('pointerdown', onDown);
    onScroll();

    return () => {
      disposed = true;
      cancelAnimationFrame(follow);
      cancelAnimationFrame(tilt.raf);
      io.disconnect();
      themeWatch.disconnect();
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      root.removeEventListener('pointermove', onMove);
      root.removeEventListener('pointerleave', onLeave);
      root.removeEventListener('pointerdown', onDown);
      scene?.dispose();
      rain?.dispose();
      sceneRef.current = null;
    };
  }, []);

  const goTo = (index) => {
    const root = rootRef.current;
    if (!root) return;
    const span = root.offsetHeight - window.innerHeight * (1 + FALL);
    scrollToSection('home', root.offsetTop + (index / LAST) * span);
  };

  return (
    <section className="film" id="home" ref={rootRef} style={{ '--stages': film.length }}>
      <div className="film__stage" ref={stageRef}>
        <canvas className="film__rain" ref={rainRef} aria-hidden="true" />
        <canvas className={`film__canvas${ready ? ' is-ready' : ''}`} ref={canvasRef} aria-hidden="true" />

        <div className="container film__inner">
          <h1 className="sr-only">
            {profile.firstName} {profile.lastName} — {profile.role}
          </h1>

          <div className="film__notes">
            {film.map((note, i) => (
              <div
                className={`film__note${i === stage ? ' is-on' : ''}`}
                key={note.id}
                aria-hidden={i !== stage}
              >
                <p className="film__label">
                  {pad(i)} <span>{note.label}</span>
                </p>
                <h2 className="film__title">{note.title}</h2>
                <p className="film__body">{note.body}</p>
                <p className="film__tags">{note.tags.join(' · ')}</p>
                {i === LAST && (
                  <div className={`film__cta${plain || struck ? ' is-on' : ''}`}>
                    {plain && <a
                      href="#work"
                      className="btn"
                      tabIndex={i === stage ? 0 : -1}
                      onClick={(e) => {
                        e.preventDefault();
                        scrollToSection('work');
                      }}
                    >
                      See the work
                    </a>}
                    <a
                      href={profile.github}
                      target="_blank"
                      rel="noreferrer"
                      className="btn btn--ghost"
                      tabIndex={i === stage ? 0 : -1}
                    >
                      GitHub <span aria-hidden="true">↗</span>
                    </a>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {!plain && (
          <div className={`film__hit${struck ? ' is-hit' : ''}`} ref={hitRef}>
            <span className="film__hit-glow" aria-hidden="true" />
            <span className="film__hit-ring" aria-hidden="true" />
            <a
              href="#work"
              className="btn film__hit-btn"
              data-text="See the work"
              tabIndex={struck ? 0 : -1}
              aria-hidden={!struck}
              onClick={(e) => {
                e.preventDefault();
                scrollToSection('work');
              }}
            >
              See the work
            </a>
          </div>
        )}

        <nav className="film__rail" aria-label="Film stages">
          {film.map((note, i) => (
            <button
              type="button"
              key={note.id}
              className={i === stage ? 'is-on' : ''}
              aria-label={`${pad(i)} ${note.label}`}
              aria-current={i === stage ? 'step' : undefined}
              onClick={() => goTo(i)}
            >
              <span>{note.label}</span>
            </button>
          ))}
        </nav>

        <p className={`film__hint${stage === 0 ? ' is-on' : ''}`} aria-hidden="true">
          Scroll to decode · click to disrupt
        </p>

        <a
          className="film__skip"
          href="#work"
          onClick={(e) => {
            e.preventDefault();
            scrollToSection('work');
          }}
        >
          Skip to the work
        </a>
      </div>
    </section>
  );
}
