import { useState, type CSSProperties } from 'react';
import { areas, skills, studying, type Area } from '../content';
import { useI18n } from '../i18n';

const metalFor: Record<Area, string> = { back: 'm-orange', front: 'm-chrome', data: 'm-copper', ops: 'm-graphite', study: 'm-gold' };

export default function Stack() {
  const { t } = useI18n();
  const [area, setArea] = useState<Area | 'all'>('all');
  const list = skills.filter((s) => area === 'all' || s.area === area);

  return (
    <section id="tecnologias" className="section">
      <div className="wrap">
        <h2 data-title>{t(['Ferramentas', 'Tools I'])} <em>{t(['de bordo', 'fly with'])}</em></h2>
        <div className="tabs" role="group" aria-label={t(['Filtrar tecnologias', 'Filter technologies'])} data-solid>
          {areas.map((a) => (
            <button key={a.id} type="button" aria-pressed={area === a.id} onClick={() => setArea(a.id)}>{t(a.label)}</button>
          ))}
        </div>
        <ul className="skills" key={area}>
          {list.map((s, i) => (
            <li key={s.name} className={metalFor[s.area]} style={{ '--i': i } as CSSProperties} data-tilt data-cursor="">
              <span className="coin">
                <img src={`/icons/${s.icon.split('/')[1]}.svg`} alt="" width="52" height="52" loading="lazy" />
              </span>
              <span>{s.name}</span>
            </li>
          ))}
        </ul>
        <p className="also">{t(['Também trabalho com APIs REST, microsserviços, Clean Architecture, SOLID, PWA, Mockito, CI/CD, Render, Agent Skills e Worktrees.', 'I also work with REST APIs, microservices, Clean Architecture, SOLID, PWA, Mockito, CI/CD, Render, Agent Skills and Worktrees.'])}</p>
      </div>
      <div className="marquee" aria-label={t(['Estudando agora', 'Currently learning'])}>
        <div className="track">
          {[0, 1].map((k) => (
            <ul key={k} aria-hidden={k === 1}>
              <li className="label">{t(['Estudando agora', 'Learning now'])}</li>
              {studying.map((s) => <li key={s[0]}>{t(s)}</li>)}
            </ul>
          ))}
        </div>
      </div>
    </section>
  );
}
