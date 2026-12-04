import { lazy, Suspense } from 'react';
import { animate, createTimeline, onScroll, splitText, stagger, utils } from 'animejs';
import { profile } from '../content';
import useAnimeScope from '../hooks/useAnimeScope';
import { scrollToSection } from '../lib/motion';
import './hero.css';

const Scene3D = lazy(() => import('./three/Scene3D'));

const INTRO_ELS = ['.hero__role', '.hero__desc', '.hero__cta .btn'];

const Hero = () => {
  const [rootRef] = useAnimeScope((scope) => {
    const root = rootRef.current;
    if (!root) return;

    if (scope.matches.reduce) {
      utils.set(INTRO_ELS, { opacity: 1 });
      root.classList.add('hero--static');
      return;
    }

    /* the name rolls up letter by letter, then the rest fades in under it */
    const lines = Array.from(root.querySelectorAll('.hero__title .line-mask > span'));
    const chars = lines.flatMap(
      (line) => splitText(line, { chars: { class: 'split-char' }, words: false, lines: false }).chars
    );

    createTimeline({ defaults: { ease: 'out(4)' } })
      .add(chars, { y: ['110%', '0%'], duration: 900, delay: stagger(25) })
      .add('.hero__role', { opacity: [0, 1], y: [14, 0], duration: 600 }, 450)
      .add('.hero__desc', { opacity: [0, 1], y: [14, 0], duration: 600 }, 600)
      .add('.hero__cta .btn', { opacity: [0, 1], y: [14, 0], duration: 500, delay: stagger(100) }, 750);

    /* content fades as the hero scrolls out */
    animate('.hero__inner', {
      y: -60,
      opacity: 0.1,
      ease: 'linear',
      autoplay: onScroll({ target: root, enter: 'top top', leave: 'top bottom', sync: true }),
    });
  });

  return (
    <section className="hero" id="home" ref={rootRef}>
      <Suspense fallback={null}>
        <Scene3D ready />
      </Suspense>

      <div className="hero__inner container">
        <h1 className="hero__title">
          <span className="line-mask">
            <span>{profile.firstName}</span>
          </span>
          <span className="line-mask">
            <span>{profile.lastName}</span>
          </span>
        </h1>

        <p className="hero__role">
          {profile.role}, {profile.location}
        </p>

        <p className="hero__desc">{profile.tagline}</p>

        <div className="hero__cta">
          <a
            href="#work"
            className="btn"
            onClick={(e) => {
              e.preventDefault();
              scrollToSection('work');
            }}
          >
            See my work
          </a>
          <a href={profile.github} target="_blank" rel="noreferrer" className="btn btn--ghost">
            GitHub <span aria-hidden="true">↗</span>
          </a>
        </div>
      </div>
    </section>
  );
};

export default Hero;
