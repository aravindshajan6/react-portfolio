import { useMemo, useState } from 'react';
import { projects } from '../content';
import useReveal from '../hooks/useReveal';
import './work.css';

const isGithub = (link) => !!link && /github\.com/i.test(link);

/* a project's links, split into the live site and the source code */
const linksOf = (p) => ({
  live: p.link && !isGithub(p.link) ? p.link : null,
  source: p.repo || (isGithub(p.link) ? p.link : null),
});

const FILTERS = [
  { id: 'all', label: 'All', test: () => true },
  { id: 'live', label: 'Live sites', test: (p) => !!linksOf(p).live },
  { id: 'source', label: 'Open source', test: (p) => !!linksOf(p).source },
  { id: 'client', label: 'Client work', test: (p) => !p.link },
];

const INITIAL = 6;

export default function Work() {
  const ref = useReveal();
  const [filter, setFilter] = useState('all');
  const [expanded, setExpanded] = useState(false);

  const matching = useMemo(() => {
    const def = FILTERS.find((f) => f.id === filter) || FILTERS[0];
    return projects.filter(def.test);
  }, [filter]);

  const visible = expanded ? matching : matching.slice(0, INITIAL);
  const hidden = matching.length - visible.length;

  return (
    <section className="section work" id="work" ref={ref}>
      <div className="container">
        <div className="work__head">
          <h2 className="section__title reveal">Things I&apos;ve built</h2>

          <div className="work__filters reveal" role="group" aria-label="Filter projects">
            {FILTERS.map((f) => (
              <button
                type="button"
                key={f.id}
                className={`work__filter${filter === f.id ? ' is-active' : ''}`}
                aria-pressed={filter === f.id}
                onClick={() => setFilter(f.id)}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="work__grid">
          {visible.map((project) => {
            const { live, source } = linksOf(project);
            return (
              <article className="work-card" key={project.id}>
                <div className="work-card__media">
                  <img src={project.img} alt="" loading="lazy" />
                </div>
                <div className="work-card__body">
                  <h3 className="work-card__title">{project.title}</h3>
                  <p className="work-card__desc">{project.desc}</p>
                  <p className="work-card__stack">{project.stack.join(' · ')}</p>
                  <p className="work-card__links">
                    {live && (
                      <a href={live} target="_blank" rel="noreferrer">
                        Visit site <span aria-hidden="true">↗</span>
                        <span className="sr-only"> — {project.title}</span>
                      </a>
                    )}
                    {source && (
                      <a href={source} target="_blank" rel="noreferrer">
                        Source <span aria-hidden="true">↗</span>
                        <span className="sr-only"> — {project.title}</span>
                      </a>
                    )}
                    {!live && !source && <span>Private client project</span>}
                  </p>
                </div>
              </article>
            );
          })}
        </div>

        {hidden > 0 && (
          <button type="button" className="btn btn--ghost work__more" onClick={() => setExpanded(true)}>
            Show {hidden} more
          </button>
        )}
      </div>
    </section>
  );
}
