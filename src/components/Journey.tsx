import { certificates, journey, juniorSince } from '../content';
import { useI18n } from '../i18n';

export default function Journey() {
  const { t } = useI18n();
  const junior = Date.now() >= juniorSince.getTime();
  return (
    <section id="trajetoria" className="section">
      <div className="wrap journey">
        <h2 data-title>{t(['A rota', 'The route'])} <em>{t(['até aqui', 'so far'])}</em></h2>
        <ol className="timeline">
          <span className="trail" aria-hidden="true"><i /></span>
          {journey.map((j, i) => (
            <li key={j.title[0]} className={!junior && i === journey.length - 1 ? 'next' : ''} data-rise>
              <time>{t(j.when)}</time>
              <div>
                <h3>{t(j.title)}</h3>
                <p className="place">{t(j.place)}</p>
                <p>{t(j.text)}</p>
              </div>
            </li>
          ))}
        </ol>
        <div className="extras">
          <div data-rise>
            <h3>{t(['Certificações', 'Certifications'])}</h3>
            <ul>{certificates.map((c) => <li key={c[0]}>{t(c)}</li>)}</ul>
          </div>
          <div data-rise>
            <h3>{t(['Idiomas', 'Languages'])}</h3>
            <ul><li>{t(['Português · nativo', 'Portuguese · native'])}</li><li>{t(['Inglês · intermediário (B1)', 'English · intermediate (B1)'])}</li></ul>
          </div>
          <div data-rise>
            <h3>{t(['Como trabalho', 'How I work'])}</h3>
            <ul>
              <li>{t(['Autonomia e proatividade', 'Autonomy and initiative'])}</li>
              <li>{t(['Comunicação técnica clara', 'Clear technical communication'])}</li>
              <li>{t(['Equipes multidisciplinares', 'Cross-functional teamwork'])}</li>
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
