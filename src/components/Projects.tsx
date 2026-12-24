import { useState } from 'react';
import { projects, type Group, type L, type Project } from '../content';
import { useI18n } from '../i18n';

const groups: { id: Group; label: L }[] = [
  { id: 'personal', label: ['Pessoais', 'Personal'] },
  { id: 'college', label: ['Faculdade', 'University'] },
  { id: 'unimed', label: ['Unimed', 'Unimed'] },
];

/** Capa desenhada para os sistemas internos, que não podem ter prints. */
function Blueprint({ id }: { id: string }) {
  const { t } = useI18n();
  const flows: Record<string, { from: string[]; core: string; to: string[] }> = {
    pmpb: { from: [t(['Cadastro', 'Records']), t(['Equipe', 'Staff']), t(['Rotinas', 'Routines'])], core: 'Django', to: [t(['Abrigo', 'Shelter']), 'PMPB'] },
    colabora: { from: ['App', 'Check-ins', t(['Saúde', 'Health'])], core: 'Spring API', to: [t(['Testes', 'Tests']), t(['Bancos', 'Databases'])] },
    integra: { from: [t(['Sistema 1', 'System 1']), t(['Sistema 2', 'System 2']), t(['Sistema 3', 'System 3'])], core: 'Integra', to: ['React', 'Spring Boot'] },
  };
  const f = flows[id];
  const node = (x: number, y: number, label: string, key: string) => (
    <g key={key} transform={`translate(${x} ${y})`}>
      <rect x="-70" y="-24" width="140" height="48" rx="8" />
      <text dy="5">{label}</text>
    </g>
  );
  return (
    <svg className="blueprint" viewBox="0 0 640 400" role="img" aria-label={`${t(['Diagrama', 'Diagram'])}: ${f.from.join(', ')} → ${f.core} → ${f.to.join(', ')}`}>
      {f.from.map((_, i) => <path key={i} d={`M170 ${90 + i * 110} C 230 ${90 + i * 110}, 220 200, 262 200`} />)}
      {f.to.map((_, i) => <path key={`t${i}`} d={`M378 200 C 420 200, 410 ${140 + i * 120}, 470 ${140 + i * 120}`} />)}
      {f.from.map((l, i) => node(100, 90 + i * 110, l, l))}
      {f.to.map((l, i) => node(540, 140 + i * 120, l, l))}
      <circle cx="320" cy="200" r="58" />
      <circle className="spin" cx="320" cy="200" r="76" />
      <text className="core" x="320" y="206">{f.core}</text>
    </svg>
  );
}

function Card({ p, index }: { p: Project; index: number }) {
  const { t } = useI18n();
  const [shot, setShot] = useState(0);
  const src = p.gallery ? p.gallery[shot] : p.image;
  return (
    <article className="project">
      <div className="media">
        <div className="frame" data-tilt>
          {src ? <img key={src} src={src} alt={`${t(['Tela do', 'Screen of'])} ${t(p.name)}`} loading="lazy" /> : <Blueprint id={p.id} />}
          <span className="glare" aria-hidden="true" />
        </div>
        {p.gallery && (
          <div className="thumbs" data-solid>
            {p.gallery.map((g, i) => (
              <button key={g} type="button" aria-pressed={i === shot} aria-label={`${t(['Imagem', 'Image'])} ${i + 1}`} onClick={() => setShot(i)}>
                <img src={g} alt="" loading="lazy" />
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="info">
        {p.logo && <img className="client" src={p.logo} alt={t(['Brasão da Polícia Militar da Paraíba', 'Paraíba Military Police crest'])} width={223} height={240} loading="lazy" />}
        <span className="num" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
        <p className="kicker">{t(p.kicker)}</p>
        <h3>{t(p.name)}</h3>
        <p>{t(p.text)}</p>
        <ul className="points">{p.points.map((pt) => <li key={pt[0]}>{t(pt)}</li>)}</ul>
        <ul className="tags">{p.stack.map((s) => <li key={s}>{s}</li>)}</ul>
        {p.links.length > 0 ? (
          <div className="actions">
            {p.links.map((l, i) => (
              <a key={l.url} className={`btn${i === 0 ? ' primary' : ''}`} href={l.url} target="_blank" rel="noreferrer" data-magnet>{t(l.label)}</a>
            ))}
          </div>
        ) : (
          <p className="private">{t(['Sistema interno: código e telas não são públicos.', 'Internal system: code and screens are not public.'])}</p>
        )}
      </div>
    </article>
  );
}

export default function Projects({ onChange }: { onChange: () => void }) {
  const { t } = useI18n();
  const [group, setGroup] = useState<Group>('personal');
  return (
    <section id="projetos" className="section">
      <div className="wrap">
        <h2 data-title>{t(['Projetos', 'Selected'])} <em>{t(['em órbita', 'projects'])}</em></h2>
        <div className="tabs" role="tablist" data-solid>
          {groups.map((g) => (
            <button key={g.id} type="button" role="tab" aria-selected={group === g.id} onClick={() => { setGroup(g.id); onChange(); }}>
              {t(g.label)} <sup>{projects.filter((p) => p.group === g.id).length}</sup>
            </button>
          ))}
        </div>
        <div className="project-list" key={group} role="tabpanel">
          {projects.filter((p) => p.group === group).map((p, i) => <Card key={p.id} p={p} index={i} />)}
        </div>
      </div>
    </section>
  );
}
