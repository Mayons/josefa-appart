import { Picture } from '../components/Picture';
import { PlaceholderTag } from '../components/PlaceholderTag';
import type { PublicSite } from '../domain/types';
import './intro.css';

export function Intro({ site }: { site: PublicSite }) {
  const { intro } = site;
  return (
    <section id="alojamiento" className="section intro" aria-labelledby="intro-title">
      <div className="container intro__grid">
        {intro.image && (
          <figure className="intro__media">
            <Picture image={intro.image} sizes="(max-width: 860px) 100vw, 40vw" />
            {intro.image.status === 'placeholder' && (
              <figcaption>
                <PlaceholderTag status="placeholder" label="Foto de ejemplo" />
              </figcaption>
            )}
          </figure>
        )}
        <div className="intro__text">
          <span className="eyebrow">El alojamiento</span>
          <h2 id="intro-title">{intro.title}</h2>
          {intro.paragraphs.map((p) => (
            <p key={p}>{p}</p>
          ))}
          <ul className="intro__highlights">
            {intro.highlights.map((h) => (
              <li key={h}>{h}</li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
