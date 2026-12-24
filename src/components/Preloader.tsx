import { useEffect, useRef, useState } from 'react';
import { useI18n } from '../i18n';

/** Contagem ligada ao carregamento real: fontes, fotos e a cena 3D. */
export default function Preloader({ sceneReady, onDone }: { sceneReady: boolean; onDone: () => void }) {
  const { t } = useI18n();
  const [loaded, setLoaded] = useState(0);
  const [shown, setShown] = useState(0);
  const [leaving, setLeaving] = useState(false);
  const [gone, setGone] = useState(false);
  const total = 4;
  const done = useRef(onDone);
  done.current = onDone;

  useEffect(() => {
    const step = () => setLoaded((n) => n + 1);
    document.fonts.ready.then(step);
    ['/me/studio.webp', '/projects/oratio/slide1.webp'].forEach((src) => {
      const img = new Image();
      img.onload = img.onerror = step;
      img.src = src;
    });
    // nunca prende o visitante se algum recurso falhar
    const id = setTimeout(() => setLoaded(total), 9000);
    return () => clearTimeout(id);
  }, []);

  const target = Math.min(100, Math.round(((loaded + (sceneReady ? 1 : 0)) / total) * 100));

  useEffect(() => {
    if (shown >= target) return;
    const id = setTimeout(() => setShown((s) => Math.min(target, s + 3)), 18);
    return () => clearTimeout(id);
  }, [shown, target]);

  useEffect(() => {
    if (shown < 100) return;
    const a = setTimeout(() => { setLeaving(true); done.current(); }, 250);
    const b = setTimeout(() => setGone(true), 1500);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, [shown]);

  if (gone) return null;
  return (
    <div className={`preloader${leaving ? ' leaving' : ''}`} role="status">
      <div className="pre-orbit" style={{ '--p': shown } as React.CSSProperties}><i /></div>
      <strong>{shown}<small>%</small></strong>
      <p>{t(['Entrando em órbita', 'Entering orbit'])}</p>
    </div>
  );
}
