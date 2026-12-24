// Estado compartilhado entre o DOM e a cena 3D, lido a cada quadro sem re-renderizar o React.
export const pointer = { x: -999, y: -999, nx: 0, ny: 0, active: false };
export const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const finePointer = matchMedia('(pointer: fine)').matches;

addEventListener(
  'pointermove',
  (e) => {
    pointer.x = e.clientX;
    pointer.y = e.clientY;
    pointer.nx = (e.clientX / innerWidth) * 2 - 1;
    pointer.ny = -(e.clientY / innerHeight) * 2 + 1;
    pointer.active = true;
  },
  { passive: true },
);
