import { useEffect, useRef } from 'react';
import { contact, juniorSince, skills } from '../content';
import { useI18n } from '../i18n';
import { finePointer, pointer } from '../state';
import { startJourney } from '../useMotion';
import Split from './Split';

/** Constelação escondida no espaço: [x%, y%, índice da tecnologia] */
const STARS: [number, number, number][] = [
  [7, 20, 0], [20, 9, 1], [33, 22, 2], [47, 8, 6], [61, 19, 3], [76, 8, 9], [91, 22, 12],
  [85, 46, 7], [94, 68, 13], [76, 84, 4], [59, 73, 8], [44, 88, 5], [27, 76, 10], [10, 86, 17], [15, 52, 11], [55, 44, 18],
];
const LINKS = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 9], [9, 10], [10, 11], [11, 12], [12, 13], [13, 14], [14, 0], [2, 15], [15, 10], [4, 15]];

/** Anotações que só aparecem sob a lente */
const NOTES: [number, number, string, string][] = [
  [58, 6, '// você achou o lado oculto', '// you found the hidden side'],
  [12, 34, '@SpringBootApplication', '@SpringBootApplication'],
  [70, 33, 'git commit -m "resolvido"', 'git commit -m "solved"'],
  [38, 60, 'SELECT * FROM ideias;', 'SELECT * FROM ideas;'],
  [72, 93, 'docker compose up', 'docker compose up'],
  [3, 68, 'const curioso = true;', 'const curious = true;'],
  [88, 84, '07°07′S 34°51′W', '07°07′S 34°51′W'],
  [36, 40, 'João Pessoa → órbita', 'João Pessoa → orbit'],
  [20, 95, 'implements Solver', 'implements Solver'],
];

export default function Hero() {
  const { t } = useI18n();
  const root = useRef<HTMLElement>(null);
  const secret = useRef<HTMLDivElement>(null);
  const lens = useRef<HTMLDivElement>(null);
  const junior = Date.now() >= juniorSince.getTime();

  // a lente segue o cursor; sem mouse, ela passeia sozinha
  useEffect(() => {
    let raf = 0, x = innerWidth * 0.72, y = innerHeight * 0.3, r = 0, held = false, last = '';
    const down = () => (held = true), up = () => (held = false);
    addEventListener('pointerdown', down);
    addEventListener('pointerup', up);
    const tick = (ms: number) => {
      const el = root.current!;
      const b = el.getBoundingClientRect();
      if (b.bottom > 0) {
        const auto = !finePointer;
        const tx = auto ? b.width * (0.5 + 0.34 * Math.sin(ms / 2600)) : pointer.x - b.left;
        const ty = auto ? b.height * (0.45 + 0.3 * Math.cos(ms / 3400)) : pointer.y - b.top;
        x += (tx - x) * 0.14; y += (ty - y) * 0.14;
        const tr = auto ? 120 : !pointer.active ? 0 : document.body.classList.contains('dragging') ? 110 : held ? 460 : 220;
        r += (tr - r) * 0.09;
        const next = `${x.toFixed(0)},${y.toFixed(0)},${r.toFixed(0)}`;
        if (next !== last) {
          last = next;
          // escreve só nas duas camadas da lente, sem recalcular a seção inteira
          for (const layer of [secret.current!, lens.current!]) {
            layer.style.setProperty('--lx', `${x.toFixed(0)}px`);
            layer.style.setProperty('--ly', `${y.toFixed(0)}px`);
            layer.style.setProperty('--lr', `${r.toFixed(0)}px`);
          }
        }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); removeEventListener('pointerdown', down); removeEventListener('pointerup', up); };
  }, []);

  return (
    <section id="inicio" className="hero" ref={root}>
      <div ref={secret} className="secret" aria-hidden="true">
        {NOTES.map(([x, y, pt, en]) => <code key={en} style={{ left: `${x}%`, top: `${y}%` }}>{t([pt, en])}</code>)}
        <svg viewBox="0 0 100 100" preserveAspectRatio="none">
          {LINKS.map(([a, b]) => <line key={`${a}-${b}`} x1={STARS[a][0]} y1={STARS[a][1]} x2={STARS[b][0]} y2={STARS[b][1]} />)}
        </svg>
        {STARS.map(([x, y, s]) => (
          <span key={s} className="node" style={{ left: `${x}%`, top: `${y}%` }}>
            <img src={`/icons/${skills[s].icon.split('/')[1]}.svg`} alt="" />
            {skills[s].name}
          </span>
        ))}
      </div>
      <div ref={lens} className="lens" aria-hidden="true" />

      <div className="hero-copy wrap">
        <p className="hero-kicker">{t(['Desenvolvedor Full Stack · João Pessoa, PB', 'Full Stack Developer · João Pessoa, Brazil'])}</p>
        <h1>
          <span className="line"><Split text="Lucas" /></span>
          <span className="line"><Split text="Farias" from={5} /></span>
        </h1>
        <p className="hero-lead">
          {t([
            'Cresci resolvendo problemas. Hoje faço disso profissão, com Java, TypeScript e React.',
            'I grew up solving problems. Now I do it for a living, with Java, TypeScript and React.',
          ])}
        </p>
        <div className="actions">
          <button type="button" className="btn primary" onClick={startJourney} data-magnet>{t(['Iniciar viagem', 'Start the journey'])}</button>
          <a className="btn" href={contact.github} target="_blank" rel="noreferrer" data-magnet>GitHub</a>
        </div>
      </div>

      <div className="hud wrap">
        <p>{junior ? t(['Desenvolvedor Júnior · Unimed JP', 'Junior Developer · Unimed JP']) : t(['Estagiário na Unimed JP · Júnior em jan/2027', 'Intern at Unimed JP · Junior from Jan 2027'])}</p>
      </div>
    </section>
  );
}
