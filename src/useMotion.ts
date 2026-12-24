import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { finePointer, reducedMotion } from './state';

gsap.registerPlugin(ScrollTrigger);

let scroller: Lenis | null = null;

/** "Iniciar viagem": desliza devagar até a primeira parada, sem pular seções. */
export function startJourney() {
  const first = document.getElementById('sobre')!;
  if (scroller) scroller.scrollTo(first, { duration: 2.2, easing: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2) });
  else first.scrollIntoView();
}

/** Rolagem suave, inclinação 3D, botões magnéticos e entradas ligadas ao scroll. */
export function useMotion(deps: unknown[]) {
  const lenis = useRef<Lenis | null>(null);

  useEffect(() => {
    if (!reducedMotion) {
      const l = new Lenis({ anchors: true, lerp: 0.1 });
      lenis.current = l;
      scroller = l;
      l.on('scroll', ScrollTrigger.update);
      const raf = (time: number) => l.raf(time * 1000);
      gsap.ticker.add(raf);
      gsap.ticker.lagSmoothing(0);
      return () => { gsap.ticker.remove(raf); l.destroy(); scroller = null; };
    }
  }, []);

  useEffect(() => {
    if (!finePointer || reducedMotion) return;
    let tilted: HTMLElement | null = null, magnet: HTMLElement | null = null;
    const reset = (el: HTMLElement) => ['--rx', '--ry', '--gx', '--gy', 'translate'].forEach((p) => el.style.removeProperty(p));
    const move = (e: PointerEvent) => {
      const target = e.target as HTMLElement;
      const t = target.closest<HTMLElement>('[data-tilt]');
      if (tilted && tilted !== t) reset(tilted);
      tilted = t;
      if (t) {
        const b = t.getBoundingClientRect();
        const x = (e.clientX - b.left) / b.width, y = (e.clientY - b.top) / b.height;
        t.style.setProperty('--rx', `${(0.5 - y) * 12}deg`);
        t.style.setProperty('--ry', `${(x - 0.5) * 14}deg`);
        t.style.setProperty('--gx', `${x * 100}%`);
        t.style.setProperty('--gy', `${y * 100}%`);
      }
      const m = target.closest<HTMLElement>('[data-magnet]');
      if (magnet && magnet !== m) reset(magnet);
      magnet = m;
      if (m) {
        const b = m.getBoundingClientRect();
        m.style.translate = `${(e.clientX - b.left - b.width / 2) * 0.22}px ${(e.clientY - b.top - b.height / 2) * 0.35}px`;
      }
    };
    addEventListener('pointermove', move, { passive: true });
    return () => removeEventListener('pointermove', move);
  }, []);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.to('.progress', { scaleX: 1, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: 0.3 } });
      if (reducedMotion) return;
      gsap.to('.hero-copy', { yPercent: -18, opacity: 0, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: '75% top', scrub: true } });
      gsap.utils.toArray<HTMLElement>('[data-title]').forEach((el) => {
        gsap.from(el, { yPercent: 60, opacity: 0, rotateX: -35, transformPerspective: 700, duration: 1.1, ease: 'power4.out', scrollTrigger: { trigger: el, start: 'top 90%' } });
      });
      gsap.utils.toArray<HTMLElement>('[data-rise]').forEach((el) => {
        gsap.from(el, { y: 44, opacity: 0, duration: 0.9, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 92%' } });
      });
      gsap.fromTo('[data-words] span', { opacity: 0.16 }, { opacity: 1, stagger: 0.1, ease: 'none', scrollTrigger: { trigger: '[data-words]', start: 'top 85%', end: 'bottom 55%', scrub: true } });
      gsap.utils.toArray<HTMLElement>('.project').forEach((el) => {
        gsap.from(el.querySelectorAll('.info > *'), { x: 40, opacity: 0, stagger: 0.07, duration: 0.7, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 72%' } });
      });
      gsap.utils.toArray<HTMLElement>('[data-count]').forEach((el) => {
        const end = Number(el.dataset.count);
        const o = { v: 0 };
        gsap.to(o, { v: end, duration: 1.6, ease: 'power2.out', onUpdate: () => { el.textContent = String(Math.round(o.v)); }, scrollTrigger: { trigger: el, start: 'top 92%' } });
      });
      gsap.fromTo('.trail i', { scaleY: 0 }, { scaleY: 1, ease: 'none', scrollTrigger: { trigger: '.timeline', start: 'top 70%', end: 'bottom 60%', scrub: true } });
    });
    ScrollTrigger.refresh();

    // a imagem do projeto entra uma vez quando aparece e termina inteira, qualquer que seja a rolagem
    const appear = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.remove('waiting');
      (e.target as HTMLElement).dataset.seen = '1';
      appear.unobserve(e.target);
    }), { rootMargin: '0px 0px -8% 0px' });
    if (!reducedMotion) {
      document.querySelectorAll<HTMLElement>('.project .media:not([data-seen])').forEach((el) => { el.classList.add('waiting'); appear.observe(el); });
    }

    // se a altura da página mudar, recalcula os pontos de disparo
    let timer = 0, height = document.body.offsetHeight;
    const resized = new ResizeObserver(() => {
      if (document.body.offsetHeight === height) return;
      height = document.body.offsetHeight;
      clearTimeout(timer);
      timer = window.setTimeout(() => ScrollTrigger.refresh(), 200);
    });
    resized.observe(document.body);
    return () => { appear.disconnect(); resized.disconnect(); clearTimeout(timer); ctx.revert(); };
  }, deps);
}
