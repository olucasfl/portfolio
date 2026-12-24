import { createContext, useContext, useRef, useState, type ReactNode } from 'react';
import gsap from 'gsap';
import type { L, Lang } from './content';
import { reducedMotion } from './state';

const Ctx = createContext<{ lang: Lang; setLang: (l: Lang) => void; t: (l: L) => string }>(null!);
export const useI18n = () => useContext(Ctx);

const stored = (): Lang => {
  try {
    const s = localStorage.getItem('lang');
    if (s === 'pt' || s === 'en') return s;
  } catch { /* sem armazenamento */ }
  return navigator.language.startsWith('pt') ? 'pt' : 'en';
};

/** Troca de idioma com uma cortina metálica: o texto muda enquanto a tela está coberta. */
export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, set] = useState<Lang>(() => {
    const l = stored();
    document.documentElement.lang = l === 'pt' ? 'pt-BR' : 'en';
    return l;
  });
  const curtain = useRef<HTMLDivElement>(null);
  const busy = useRef(false);

  const apply = (l: Lang) => {
    set(l);
    document.documentElement.lang = l === 'pt' ? 'pt-BR' : 'en';
    try { localStorage.setItem('lang', l); } catch { /* ignore */ }
  };

  const setLang = (l: Lang) => {
    if (l === lang || busy.current) return;
    if (reducedMotion) return apply(l);
    busy.current = true;
    const el = curtain.current!;
    el.dataset.label = l === 'pt' ? 'Português' : 'English';
    gsap.timeline({ onComplete: () => { busy.current = false; } })
      .set(el, { visibility: 'visible' })
      .fromTo(el, { clipPath: 'inset(0 0 0 100%)' }, { clipPath: 'inset(0 0 0 0%)', duration: 0.55, ease: 'power3.inOut' })
      .add(() => apply(l))
      .to(el, { clipPath: 'inset(0 100% 0 0%)', duration: 0.65, ease: 'power3.inOut' }, '+=0.2')
      .set(el, { visibility: 'hidden' });
  };

  return (
    <Ctx.Provider value={{ lang, setLang, t: (l) => l[lang === 'pt' ? 0 : 1] }}>
      {children}
      <div ref={curtain} className="curtain" aria-hidden="true" />
    </Ctx.Provider>
  );
}
