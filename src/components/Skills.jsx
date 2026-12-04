import useReveal from '../hooks/useReveal';
import { skillGroups } from '../content';
import Sigil, { SectionTag } from './Sigil';
import './skills.css';

const kit = skillGroups.filter((g) => g.sigil);
const rest = skillGroups.filter((g) => !g.sigil);

export default function Skills() {
  const revealRef = useReveal();

  return (
    <section className="section skills-sec" id="skills" ref={revealRef}>
      <div className="container skills__grid">
        <div>
          <SectionTag sigil="cage" index="02" className="reveal">
            Toolkit
          </SectionTag>
          <h2 className="section__title reveal">Tools I use</h2>
        </div>

        <div>
          <div className="kit">
            {kit.map((group, i) => (
              <article
                className="kit__card bracketed reveal"
                key={group.id}
                style={{ '--reveal-delay': `${i * 0.07}s` }}
              >
                <div className="kit__top">
                  <Sigil name={group.sigil} size={34} />
                  <span className="kit__no">0{i + 1}</span>
                </div>
                <h3 className="kit__name">{group.label}</h3>
                <p className="kit__blurb">{group.blurb}</p>
                <ul className="kit__items">
                  {group.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </article>
            ))}
          </div>

          <dl className="skills__list">
            {rest.map((group, i) => (
              <div
                className="skills__row reveal"
                key={group.id}
                style={{ '--reveal-delay': `${0.3 + i * 0.05}s` }}
              >
                <dt>{group.label}</dt>
                <dd>{group.items.join(', ')}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}
