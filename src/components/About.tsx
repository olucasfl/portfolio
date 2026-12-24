import type { PointerEvent } from 'react';
import { juniorSince } from '../content';
import { useI18n } from '../i18n';
import { finePointer } from '../state';

const follow = (e: PointerEvent<HTMLElement>) => {
  const b = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty('--x', `${e.clientX - b.left}px`);
  e.currentTarget.style.setProperty('--y', `${e.clientY - b.top}px`);
};

function Reveal({ base, hidden, alt, className }: { base: string; hidden: string; alt: string; className: string }) {
  return (
    <div className={`reveal ${className}`} data-cursor="reveal" onPointerMove={follow} onPointerDown={follow}>
      <img src={base} alt={alt} loading="lazy" />
      <img className="under" src={hidden} alt="" loading="lazy" />
    </div>
  );
}

export default function About() {
  const { t } = useI18n();
  const junior = Date.now() >= juniorSince.getTime();
  const story = t([
    'Desde pequeno sou apaixonado por jogos e tecnologia. Sempre tive um computador por perto e, em casa, era eu quem ia atrás de descobrir o problema e resolver. Decidi fazer disso a minha profissão. Hoje crio soluções que pessoas usam de verdade, e trabalhar com o que eu amo é uma grande satisfação.',
    'I have loved games and technology since I was a kid. There was always a computer nearby and, at home, I was the one who tracked down the problem and fixed it. I decided to make that my profession. Today I build solutions people actually use, and working with what I love is deeply rewarding.',
  ]);

  return (
    <section id="sobre" className="section">
      <div className="wrap about">
        <div className="portraits">
          <div className="porthole" data-tilt>
            <Reveal className="round" base="/me/studio.webp" hidden="/me/original.webp" alt={t(['Lucas Farias de terno', 'Lucas Farias in a suit'])} />
            <span className="orbit-ring" aria-hidden="true"><i /></span>
          </div>
          <div className="snapshot" data-tilt>
            <Reveal className="card" base="/me/casaco.webp" hidden="/me/paris.webp" alt={t(['Lucas Farias sorrindo', 'Lucas Farias smiling'])} />
            <p>{finePointer ? t(['passe o mouse: estúdio → Paris', 'hover: studio → Paris']) : t(['toque: estúdio → Paris', 'tap: studio → Paris'])}</p>
          </div>
        </div>

        <div className="about-copy">
          <h2 data-title>{t(['Curioso desde sempre.', 'Curious from the start.'])}<br /><em>{t(['Resolvedor por escolha.', 'A solver by choice.'])}</em></h2>
          <p className="story" data-words>
            {story.split(' ').map((w, i) => <span key={i}>{w} </span>)}
          </p>
          <dl className="stats">
            <div data-rise><dt>{t(['usuários no Oratio', 'users on Oratio'])}</dt><dd><span data-count="100">100</span>+</dd></div>
            <div data-rise><dt>{t(['colaboradores atendidos pelo Colabora', 'employees served by Colabora'])}</dt><dd><span data-count="2000">2000</span>+</dd></div>
            <div data-rise><dt>{t(['projetos pessoais no ar', 'personal projects live'])}</dt><dd><span data-count="4">4</span></dd></div>
          </dl>
          <p className="now" data-rise>
            <b>{t(['Agora', 'Now'])}</b>
            {junior
              ? t(['Desenvolvedor Júnior na Unimed João Pessoa e estudante de Ciência da Computação no UNIPÊ.', 'Junior Developer at Unimed João Pessoa and Computer Science student at UNIPÊ.'])
              : t(['Estagiário na Unimed João Pessoa, com efetivação como Desenvolvedor Júnior em 5 de janeiro de 2027. Cursando Ciência da Computação no UNIPÊ.', 'Intern at Unimed João Pessoa, joining full-time as a Junior Developer on January 5, 2027. Studying Computer Science at UNIPÊ.'])}
          </p>
        </div>
      </div>
    </section>
  );
}
