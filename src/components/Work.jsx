import { useMemo, useRef, useState } from 'react';
import { animate, createAnimatable, onScroll, stagger, utils } from 'animejs';
import { projects } from '../content';
import useAnimeScope from '../hooks/useAnimeScope';
import Sigil from './Sigil';
import './work.css';

const pad = (n) => String(n).padStart(2, '0');
const clamp = (v, min, max) => Math.min(max, Math.max(min, v));

const isGithub = (link) => !!link && /github\.com/i.test(link);

const FILTERS = [
  { id: 'all', label: 'all', test: () => true },
  { id: 'featured', label: 'featured', test: (p) => !!p.featured },
  { id: 'live', label: 'live', test: (p) => !!p.link && !isGithub(p.link) },
  { id: 'open-source', label: 'open-source', test: (p) => isGithub(p.link) },
];

export default function Work() {
  const [filter, setFilter] = useState('all');
  const trackRef = useRef(null);
  const viewportRef = useRef(null);
  const barRef = useRef(null);
  const counterRef = useRef(null);
  const dotsRef = useRef(null);
  const mobileCounterRef = useRef(null);

  // featured projects first, then the rest (stable within each group)
  const ordered = useMemo(
    () => [...projects.filter((p) => p.featured), ...projects.filter((p) => !p.featured)],
    []
  );
  const visible = useMemo(() => {
    const def = FILTERS.find((f) => f.id === filter) || FILTERS[0];
    return ordered.filter(def.test);
  }, [ordered, filter]);
  const total = visible.length;

  const [rootRef, scopeRef] = useAnimeScope(
    (scope) => {
      const section = rootRef.current;
      const track = trackRef.current;
      const viewport = viewportRef.current;
      if (!section || !track || !viewport) return undefined;

      const cards = Array.from(track.querySelectorAll('.work-card'));
      const count = cards.length;
      const reduce = scope.matches.reduce;
      const fine = scope.matches.fine && !reduce;
      const cleanups = [];

      const setCounter = (el, index) => {
        if (el) el.textContent = `${pad(index + 1)} / ${pad(count)}`;
      };
      const setActiveDot = (index) => {
        const dots = dotsRef.current ? dotsRef.current.children : [];
        Array.from(dots).forEach((dot, i) => dot.classList.toggle('is-active', i === index));
        setCounter(mobileCounterRef.current, index);
      };

      /* ── card reveal (staggered, fires once when the section nears view) ── */
      if (count && !reduce) {
        utils.set(cards, { opacity: 0, y: 40 });
        animate(cards, {
          opacity: [0, 1],
          y: [40, 0],
          duration: 900,
          ease: 'out(3)',
          delay: stagger(70),
          autoplay: onScroll({
            target: section,
            enter: 'bottom-=100 top',
            sync: 'play',
            repeat: false,
          }),
        });
      }

      /* ── 3D tilt on fine pointers ── */
      if (fine) {
        cards.forEach((card) => {
          // NB: no `y` here — the reveal animation owns `y`; sharing a property
          // would let anime's `replace` composition cancel the animatable.
          const tilt = createAnimatable(card, { rotateX: 400, rotateY: 400, ease: 'out(3)' });
          const onMove = (e) => {
            const r = card.getBoundingClientRect();
            const px = (e.clientX - r.left) / r.width - 0.5;
            const py = (e.clientY - r.top) / r.height - 0.5;
            tilt.rotateX(-py * 8);
            tilt.rotateY(px * 8);
          };
          const onLeave = () => {
            tilt.rotateX(0);
            tilt.rotateY(0);
          };
          card.addEventListener('pointermove', onMove);
          card.addEventListener('pointerleave', onLeave);
          cleanups.push(() => {
            card.removeEventListener('pointermove', onMove);
            card.removeEventListener('pointerleave', onLeave);
          });
        });
      }

      /* ── horizontal row. The wheel moves the projects only while the pointer
            is over the cards; anywhere else (and once the row hits either end)
            it scrolls the page as usual. ── */
      track.scrollLeft = 0;
      const maxScroll = () => Math.max(0, track.scrollWidth - track.clientWidth);

      const sync = () => {
        const max = maxScroll();
        const p = max > 0 ? clamp(track.scrollLeft / max, 0, 1) : 0;
        const index = count > 1 ? Math.round(p * (count - 1)) : 0;
        if (barRef.current) barRef.current.style.transform = `scaleX(${p})`;
        setCounter(counterRef.current, index);
        setActiveDot(index);
        if (reduce) return;
        // per-card image parallax based on where the card sits on screen
        const vw = track.clientWidth;
        cards.forEach((card) => {
          const center = card.offsetLeft + card.offsetWidth / 2 - track.scrollLeft - vw / 2;
          card.style.setProperty('--px', `${(clamp(center / vw, -1, 1) * 6).toFixed(2)}%`);
        });
      };

      let target = 0;
      let raf = 0;
      const step = () => {
        const diff = target - track.scrollLeft;
        if (Math.abs(diff) < 1) {
          track.scrollLeft = target;
          raf = 0;
          return;
        }
        track.scrollLeft += Math.sign(diff) * Math.max(1, Math.abs(diff) * 0.18);
        raf = requestAnimationFrame(step);
      };

      const onWheel = (e) => {
        if (e.ctrlKey) return; // pinch-zoom
        if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return; // sideways gesture: native
        const dy = e.deltaMode === 1 ? e.deltaY * 32 : e.deltaY;
        if (!raf) target = track.scrollLeft;
        const next = clamp(target + dy, 0, maxScroll());
        if (next === target) return; // at an end: let the page scroll
        e.preventDefault();
        e.stopPropagation(); // keep Lenis from scrolling the page too
        target = next;
        if (reduce) track.scrollLeft = target;
        else if (!raf) raf = requestAnimationFrame(step);
      };

      track.addEventListener('wheel', onWheel, { passive: false });
      track.addEventListener('scroll', sync, { passive: true });
      window.addEventListener('resize', sync);
      sync();
      cleanups.push(() => {
        cancelAnimationFrame(raf);
        track.removeEventListener('wheel', onWheel);
        track.removeEventListener('scroll', sync);
        window.removeEventListener('resize', sync);
        cards.forEach((card) => card.style.removeProperty('--px'));
      });

      // jump to a card from the dot indicator — registered for React handlers
      scope.add('goTo', (index) => {
        const card = cards[index];
        if (!card) return;
        cancelAnimationFrame(raf);
        raf = 0;
        track.scrollTo({
          left: card.offsetLeft - parseFloat(getComputedStyle(track).paddingLeft),
          behavior: reduce ? 'auto' : 'smooth',
        });
      });

      return () => cleanups.forEach((fn) => fn());
    },
    [filter]
  );

  const onFilter = (id) => {
    if (id !== filter) setFilter(id);
  };

  return (
    <section className="section work" id="work" ref={rootRef}>
      <div className="work__stage">
        <div className="container work__head">
          <p className="section__index">
            <Sigil name="wire" />
            <span className="prompt">$</span> git log --oneline ./work
          </p>
          <h2 className="section__title">
            THINGS I&apos;VE <span className="stroke">BUILT</span>
          </h2>
          <div className="work__filters" role="group" aria-label="Filter projects">
            {FILTERS.map((f) => (
              <button
                type="button"
                key={f.id}
                className={`work-card__chip work__filter${filter === f.id ? ' is-active' : ''}`}
                aria-pressed={filter === f.id}
                onClick={() => onFilter(f.id)}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="work__viewport" ref={viewportRef}>
          <div className="work__track" ref={trackRef}>
            {visible.length === 0 && (
              <p className="work__empty">{"// nothing matches this filter"}</p>
            )}
            {visible.map((project, i) => (
              <article className="work-card term-chrome" data-cursor="view" key={project.id}>
                <div className="work-card__media">
                  <img
                    src={project.img}
                    alt={project.title}
                    loading={i < 2 ? 'eager' : 'lazy'}
                  />
                </div>
                <div className="work-card__body">
                  <span className="work-card__num">{pad(i + 1)}</span>
                  <h3 className="work-card__title">{project.title}</h3>
                  <p className="work-card__desc">{project.desc}</p>
                  <ul className="work-card__stack">
                    {project.stack.map((tech) => (
                      <li className="work-card__chip" key={tech}>
                        {tech}
                      </li>
                    ))}
                  </ul>
                  {project.link ? (
                    <span className="work-card__cta">
                      Open project <span aria-hidden="true">↗</span>
                    </span>
                  ) : (
                    <span className="work-card__cta work-card__cta--private">
                      Client project — private
                    </span>
                  )}
                </div>
                {project.link && (
                  <a
                    className="work-card__link"
                    href={project.link}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={`Open project: ${project.title}`}
                  />
                )}
              </article>
            ))}
          </div>
        </div>

        {/* desktop progress bar + counter */}
        <div className="container work__progress" aria-hidden="true">
          <div className="work__bar">
            <div className="work__bar-fill" ref={barRef} />
          </div>
          <span className="work__counter" ref={counterRef}>
            {`${pad(1)} / ${pad(total)}`}
          </span>
        </div>

        {/* mobile / tablet dot indicator + counter */}
        <div className="container work__indicator">
          <div className="work__dots" ref={dotsRef} role="group" aria-label="Jump to project">
            {visible.map((project, i) => (
              <button
                type="button"
                key={project.id}
                className={`work__dot${i === 0 ? ' is-active' : ''}`}
                aria-label={`Go to project ${i + 1}: ${project.title}`}
                onClick={() => scopeRef.current?.methods.goTo(i)}
              />
            ))}
          </div>
          <span className="work__counter" ref={mobileCounterRef} aria-hidden="true">
            {`${pad(1)} / ${pad(total)}`}
          </span>
        </div>
      </div>
    </section>
  );
}
