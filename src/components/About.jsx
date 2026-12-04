import useReveal from '../hooks/useReveal';
import { profile } from '../content';
import CV from '../assets/resume.pdf';
import { SectionTag } from './Sigil';
import './about.css';

export default function About() {
  const revealRef = useReveal();

  return (
    <section className="section about" id="about" ref={revealRef}>
      <div className="container about__grid">
        <div>
          <SectionTag sigil="eye" index="01" className="reveal">
            Subject
          </SectionTag>
          <h2 className="section__title reveal">About me</h2>
        </div>

        <div className="about__bio">
          <p className="reveal">
            I&apos;m Aravind, a full stack developer from Kerala, India. These days most of my
            time goes into Python and automation — browser automation with Playwright and
            Selenium, scrapers and bots, APIs with FastAPI. The rest is MERN-stack work:
            I&apos;ve built a loan platform for a bank, a live auction house, and a couple of
            football and streaming apps.
          </p>
          <p className="reveal" style={{ '--reveal-delay': '0.1s' }}>
            Right now I&apos;m open to freelance work and full-time roles. If you&apos;re building
            something and need an extra pair of hands, mail me. I reply fast.
          </p>

          <dl className="about__facts bracketed reveal" style={{ '--reveal-delay': '0.15s' }}>
            <div>
              <dt>Based in</dt>
              <dd>{profile.location}</dd>
            </div>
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
