import useReveal from '../hooks/useReveal';
import { skillGroups } from '../content';
import './skills.css';

export default function Skills() {
  const revealRef = useReveal();

  return (
    <section className="section skills-sec" id="skills" ref={revealRef}>
      <div className="container skills__grid">
        <h2 className="section__title reveal">Tools I use</h2>

        <dl className="skills__list">
          {skillGroups.map((group, i) => (
            <div
              className="skills__row reveal"
              key={group.id}
              style={{ '--reveal-delay': `${i * 0.05}s` }}
            >
              <dt>{group.label}</dt>
              <dd>{group.items.join(', ')}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
