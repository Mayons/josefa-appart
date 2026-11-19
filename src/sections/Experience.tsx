import { Picture } from '../components/Picture';
import type { PublicSite } from '../domain/types';
import './experience.css';

export function Experience({ experience }: { experience: PublicSite['experience'] }) {
  return (
    <section className="section section--dark experience" aria-labelledby="experience-title">
      <div className="container">
        <header className="experience__head">
          <span className="eyebrow">La experiencia</span>
          <h2 id="experience-title">{experience.title}</h2>
          <p>{experience.lead}</p>
        </header>
        <ol className="experience__moments">
          {experience.moments.map((m, i) => (
            <li key={m.title} className="moment">
              {m.image && (
                <div className="moment__media">
                  <Picture image={m.image} sizes="(max-width: 860px) 100vw, 33vw" decorative />
                </div>
              )}
              <span className="moment__number" aria-hidden="true">
                {String(i + 1).padStart(2, '0')}
              </span>
              <h3>{m.title}</h3>
              <p>{m.body}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
