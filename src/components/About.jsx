import { useRef } from 'react';
import useReveal from '../hooks/useReveal';
import { profile } from '../content';
import CV from '../assets/resume.pdf';
import { SectionTag } from './Sigil';
import useWriter from '../hooks/useWriter';
import Decode from './Decode';
import './about.css';

const BIO =
  "I'm Aravind, a full stack developer. These days most of my time goes into Python and automation — browser automation with Playwright and Selenium, scrapers and bots, APIs with FastAPI. The rest is MERN-stack work: I've built a loan platform for a bank, a live auction house, and a couple of football and streaming apps.";
const OPEN =
  "Right now I'm open to freelance work and full-time roles. If you're building something and need an extra pair of hands, mail me. I reply fast.";

export default function About() {
  const revealRef = useReveal();
  const canvasRef = useRef(null);
  useWriter(revealRef, canvasRef);

  return (
    <section className="section about" id="about" ref={revealRef}>
      <canvas className="writer" ref={canvasRef} aria-hidden="true" />
      <div className="container about__grid">
        <div>
          <SectionTag sigil="eye" index="01" className="reveal">
            Subject
          </SectionTag>
          <Decode as="h2" className="section__title" text="About me" />
        </div>

        <div className="about__bio">
          <Decode text={BIO} />
          <Decode text={OPEN} />

          <dl className="about__facts bracketed reveal" style={{ '--reveal-delay': '0.15s' }}>
            <div>
              <dt>Experience</dt>
              <dd>{profile.experience}</dd>
            </div>
            <div>
              <dt>Languages</dt>
              <dd>{profile.languages.join(', ')}</dd>
            </div>
          </dl>

          <div className="about__actions reveal" style={{ '--reveal-delay': '0.2s' }}>
            <a className="btn" href={CV} download>
              Download CV
            </a>
            <a className="btn btn--ghost" href={`mailto:${profile.email}`}>
              Email me
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
