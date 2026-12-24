import { useEffect, useRef } from 'react';
import { finePointer, pointer, reducedMotion } from '../state';

/** Mira com um anel que abraça botões e um rastro de faíscas. */
export default function Cursor() {
  const ring = useRef<HTMLDivElement>(null);
  const dot = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!finePointer) return;
    document.body.classList.add('has-cursor');
    const ctx = canvas.current!.getContext('2d')!;
    const resize = () => { canvas.current!.width = innerWidth; canvas.current!.height = innerHeight; };
    resize();
    addEventListener('resize', resize);

    const r = { x: innerWidth / 2, y: innerHeight / 2, w: 36, h: 36, rad: 18 };
    const sparks: { x: number; y: number; vx: number; vy: number; life: number }[] = [];
    let last = { x: pointer.x, y: pointer.y };
    let down = false;
    let raf = 0;

    const onDown = () => {
      down = true;
      if (reducedMotion) return;
      for (let i = 0; i < 18; i++) {
        const a = (i / 18) * Math.PI * 2;
        sparks.push({ x: pointer.x, y: pointer.y, vx: Math.cos(a) * 4.5, vy: Math.sin(a) * 4.5, life: 1 });
      }
    };
    const onUp = () => { down = false; };
    addEventListener('pointerdown', onDown);
    addEventListener('pointerup', onUp);

    let hit: HTMLElement | null = null, seen = '', age = 0, box: DOMRect | null = null, radius = 10, drawn = false;
    let painted = '', dotted = '';

    const tick = () => {
      // só consulta o DOM quando o cursor ou a página se mexem
      const key = `${pointer.x | 0},${pointer.y | 0},${scrollY | 0},${down}`;
      if (pointer.active && (key !== seen || ++age > 10)) {
        seen = key; age = 0;
        const el = document.elementFromPoint(pointer.x, pointer.y) as HTMLElement | null;
        hit = el?.closest<HTMLElement>('a,button,[data-cursor]') ?? null;
        box = hit ? hit.getBoundingClientRect() : null;
        radius = hit ? parseFloat(getComputedStyle(hit).borderRadius) + 5 || 10 : 10;
      }
      const kind = hit?.dataset.cursor ?? (hit ? '' : document.body.dataset.grab ?? '');
      let tx = pointer.x, ty = pointer.y, tw = 36, th = 36, rad = 18;
      const small = hit && box && !hit.dataset.cursor && box.width < 320 && box.height < 90;
      if (small) {
        const b = box!;
        tx = b.left + b.width / 2; ty = b.top + b.height / 2; tw = b.width + 10; th = b.height + 10;
        rad = Math.min(radius, th / 2);
      } else if (kind) { tw = th = 78; rad = 39; }
      if (down) { tw *= 0.85; th *= 0.85; }

      const k = reducedMotion ? 1 : 0.22;
      r.x += (tx - r.x) * k; r.y += (ty - r.y) * k;
      r.w += (tw - r.w) * k; r.h += (th - r.h) * k; r.rad += (rad - r.rad) * k;
      const next = `${(r.x - r.w / 2).toFixed(1)},${(r.y - r.h / 2).toFixed(1)},${r.w.toFixed(1)},${r.h.toFixed(1)},${r.rad.toFixed(1)},${pointer.active}`;
      if (next !== painted) {
        painted = next;
        const s = ring.current!.style;
        s.transform = `translate(${r.x - r.w / 2}px, ${r.y - r.h / 2}px)`;
        s.width = `${r.w}px`; s.height = `${r.h}px`; s.borderRadius = `${r.rad}px`;
        s.opacity = pointer.active ? '1' : '0';
      }
      const spot = `${pointer.x},${pointer.y},${pointer.active && !small && !kind}`;
      if (spot !== dotted) {
        dotted = spot;
        dot.current!.style.transform = `translate(${pointer.x}px, ${pointer.y}px)`;
        dot.current!.style.opacity = pointer.active && !small && !kind ? '1' : '0';
      }

      // faíscas
      const speed = Math.hypot(pointer.x - last.x, pointer.y - last.y);
      if (!reducedMotion && speed > 9 && sparks.length < 90) {
        sparks.push({ x: pointer.x, y: pointer.y, vx: (Math.random() - 0.5) * 1.6, vy: (Math.random() - 0.5) * 1.6, life: 1 });
      }
      last = { x: pointer.x, y: pointer.y };
      if (drawn) ctx.clearRect(0, 0, innerWidth, innerHeight);
      drawn = sparks.length > 0;
      for (let i = sparks.length - 1; i >= 0; i--) {
        const p = sparks[i];
        p.x += p.vx; p.y += p.vy; p.vy += 0.04; p.life -= 0.028;
        if (p.life <= 0) { sparks.splice(i, 1); continue; }
        ctx.strokeStyle = `rgba(255, ${110 + p.life * 130}, ${40 + p.life * 90}, ${p.life})`;
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * 3, p.y - p.vy * 3); ctx.stroke();
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      removeEventListener('resize', resize);
      removeEventListener('pointerdown', onDown);
      removeEventListener('pointerup', onUp);
      document.body.classList.remove('has-cursor');
    };
  }, []);

  if (!finePointer) return null;
  return (
    <div aria-hidden="true">
      <canvas ref={canvas} className="sparks" />
      <div ref={ring} className="ring"><i /><i /><i /><i /></div>
      <div ref={dot} className="dot" />
    </div>
  );
}
