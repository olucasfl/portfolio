import { useEffect, useState } from 'react';
import { nav } from '../content';
import { useI18n } from '../i18n';

export function LangSwitch() {
  const { lang, setLang } = useI18n();
  return (
    <div className="lang" role="group" aria-label={lang === 'pt' ? 'Idioma' : 'Language'} data-lang={lang}>
      <span className="thumb" aria-hidden="true" />
      {(['pt', 'en'] as const).map((l) => (
        <button key={l} type="button" aria-pressed={lang === l} onClick={() => setLang(l)}>{l.toUpperCase()}</button>
      ))}
    </div>
  );
}

export default function Nav() {
  const { t } = useI18n();
  const [active, setActive] = useState('inicio');
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setActive(e.target.id)),
      { rootMargin: '-45% 0px -50% 0px' },
    );
    document.querySelectorAll('main > section').forEach((s) => io.observe(s));
    return () => io.disconnect();
  }, []);

  return (
    <header className={`nav${active === 'inicio' ? '' : ' solid'}`} data-solid>
      <a className="brand" href="#inicio" aria-label="Lucas Farias">
        <img className="brand-mark" src="/logo-mark.svg" alt="" width="34" height="34" />
        <span>Lucas Farias</span>
      </a>
      <nav className={open ? 'open' : ''} id="menu">
        {nav.map((n) => (
          <a key={n.id} href={`#${n.id}`} aria-current={active === n.id || undefined} onClick={() => setOpen(false)}>{t(n.label)}</a>
        ))}
      </nav>
      <div className="nav-end">
        <LangSwitch />
        <button type="button" className="burger" aria-expanded={open} aria-controls="menu" aria-label="Menu" onClick={() => setOpen(!open)}><i /><i /></button>
      </div>
      <span className="progress" aria-hidden="true" />
    </header>
  );
}
