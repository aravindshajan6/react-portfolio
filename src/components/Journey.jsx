import { useEffect, useRef, useState } from 'react';
import { onScroll } from 'animejs';
import useAnimeScope from '../hooks/useAnimeScope';
import useReveal from '../hooks/useReveal';
import { timeline, certifications } from '../content';
import './journey.css';

export default function Journey() {
  const ref = useReveal();
  const [lightbox, setLightbox] = useState(null); // certification object or null
  const closeRef = useRef(null);

  /* the rail fills in as you scroll down the timeline */
  const [railRef] = useAnimeScope((scope) => {
    const wrap = railRef.current;
    if (!wrap) return;
    const fill = wrap.querySelector('.timeline__fillline');
    const nodes = Array.from(wrap.querySelectorAll('.timeline__entry'));

    if (scope.matches.reduce) {
      fill.style.transform = 'scaleY(1)';
      nodes.forEach((n) => n.classList.add('is-lit'));
      return;
    }

    // progress is measured against a line 72% down the viewport
    onScroll({
      target: wrap,
      enter: '72% top',
      leave: '72% bottom',
      onUpdate: (self) => {
        const h = wrap.offsetHeight || 1;
        const cur = self.progress * h;
        fill.style.transform = `scaleY(${self.progress})`;
        nodes.forEach((n) => n.classList.toggle('is-lit', n.offsetTop + 14 <= cur + 1));
      },
    });

  });

  /* dialog focus management + Esc */
  useEffect(() => {
    if (!lightbox) return undefined;
    const previous = document.activeElement;
    closeRef.current?.focus();
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setLightbox(null);
      if (e.key === 'Tab') {
        e.preventDefault(); // single focusable control → keep focus on it
        closeRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      previous?.focus?.({ preventScroll: true });
    };
  }, [lightbox]);

  return (
    <section className="section journey" id="journey" ref={ref}>
      <div className="container">
        <h2 className="section__title reveal">Where I&apos;ve worked</h2>
        <div className="timeline-wrap" ref={railRef}>
          <span className="timeline__fillline" aria-hidden="true" />

          <ol className="timeline">
            {timeline.map((entry, i) => (
              <li
                key={entry.id}
                className={`timeline__entry timeline__entry--${entry.kind} reveal`}
                style={{ '--reveal-delay': `${i * 0.12}s` }}
              >
                <span className="timeline__node" aria-hidden="true" />
                <div className="timeline__card">
                  <p className="timeline__year">{entry.year}</p>
                  <h3 className="timeline__title">{entry.title}</h3>
                  <p className="timeline__place">{entry.place}</p>
                  <p className="timeline__desc">{entry.desc}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>

        <div className="certs">
          <h3 className="certs__header reveal">Certifications</h3>
          <div className="certs__grid">
            {certifications.map((cert, i) => (
              <button
                key={cert.id}
                type="button"
                className="certs__card reveal"
                style={{ '--reveal-delay': `${i * 0.1}s` }}
                onClick={() => setLightbox(cert)}
                aria-label={`Enlarge certificate: ${cert.title}`}
              >
                <img className="certs__img" src={cert.img} alt={cert.title} loading="lazy" />
                <span className="certs__title">{cert.title}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {lightbox && (
        <div
          className="lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={lightbox.title}
          onClick={() => setLightbox(null)}
        >
          <button
            type="button"
            className="lightbox__close"
            aria-label="Close certificate view"
            onClick={() => setLightbox(null)}
            ref={closeRef}
          >
            &times;
          </button>

          <img className="lightbox__img" src={lightbox.img} alt={lightbox.title} />
          <p className="lightbox__caption">{lightbox.title}</p>
        </div>
      )}
    </section>
  );
}
