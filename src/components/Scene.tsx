import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer, PerformanceMonitor } from '@react-three/drei';
import * as THREE from 'three';
import { pointer, reducedMotion } from '../state';
import { HitArea, Keycap, Laptop, Rocket, Satellite, SLIDES, type Fx, type Screen } from './Gadgets';

/** Onde o planeta fica em cada seção: [x, y, z, escala] */
const STATIONS: [string, number, number, number, number][] = [
  ['inicio', 2.5, 0, 0, 1],
  ['sobre', -5.4, 0.6, -4, 0.8],
  ['tecnologias', 6, 2, -7, 0.8],
  ['projetos', -8.6, -1.6, -9, 0.9],
  ['trajetoria', 6.8, 0.6, -6, 0.7],
  ['contato', 0, -4.7, -2, 1.5],
];

/** Faixas e ruído desenhados em canvas: cor e relevo do planeta sem baixar imagem. */
function planetTextures() {
  const make = (paint: (ctx: CanvasRenderingContext2D, w: number, h: number) => void) => {
    const c = document.createElement('canvas');
    c.width = 1024; c.height = 512;
    paint(c.getContext('2d')!, c.width, c.height);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = THREE.RepeatWrapping;
    t.anisotropy = 4;
    return t;
  };
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const bands = (ctx: CanvasRenderingContext2D, w: number, h: number, colors: string[]) => {
    ctx.fillStyle = colors[0]; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 90; i++) {
      const y = rnd() * h, th = 2 + rnd() * 24;
      ctx.fillStyle = colors[Math.floor(rnd() * colors.length)];
      ctx.globalAlpha = 0.25 + rnd() * 0.55;
      ctx.beginPath(); ctx.moveTo(0, y);
      for (let x = 0; x <= w; x += 32) ctx.lineTo(x, y + Math.sin((x / w) * Math.PI * (2 + (i % 5) * 2) + i) * 6);
      ctx.lineTo(w, y + th); ctx.lineTo(0, y + th); ctx.fill();
    }
    ctx.globalAlpha = 1;
    for (let i = 0; i < 2600; i++) {
      ctx.fillStyle = rnd() > 0.5 ? 'rgba(255,255,255,.10)' : 'rgba(0,0,0,.14)';
      ctx.beginPath(); ctx.arc(rnd() * w, rnd() * h, rnd() * 2.6, 0, 7); ctx.fill();
    }
  };
  const map = make((c, w, h) => bands(c, w, h, ['#ff5a1f', '#e8480f', '#ff7a35', '#b93608', '#ff8f4d', '#7a2204']));
  map.colorSpace = THREE.SRGBColorSpace;
  const rough = make((c, w, h) => bands(c, w, h, ['#555555', '#333333', '#777777', '#222222', '#999999']));
  return { map, rough };
}

const metals = {
  chrome: { color: '#e9ecef', metalness: 1, roughness: 0.04 },
  gold: { color: '#ffc46b', metalness: 1, roughness: 0.2 },
  copper: { color: '#c96a3d', metalness: 1, roughness: 0.32 },
  orange: { color: '#ff5a1f', metalness: 0.9, roughness: 0.18 },
  graphite: { color: '#3b3b41', metalness: 1, roughness: 0.38 },
};
type Metal = keyof typeof metals;
const Mat = ({ m }: { m: Metal }) => <meshPhysicalMaterial {...metals[m]} clearcoat={1} clearcoatRoughness={0.15} />;

/** Ponto redondo e macio para estrelas e poeira. */
function dotTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const x = c.getContext('2d')!;
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, '#fff'); g.addColorStop(0.45, 'rgba(255,255,255,.85)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

type Kind = 'laptop' | 'satellite' | 'key' | 'rocket';
/**
 * Objetos da abertura, que o visitante agarra, arremessa e clica.
 * at / narrow: posição em fração da tela (no celular, sem `narrow` o objeto não aparece).
 * free: solto pela tela, bate nas bordas e é empurrado pelo cursor.
 */
const PIECES: { kind: Kind; at: [number, number, number]; narrow?: [number, number]; s: number; hit: number; rest: [number, number, number]; free?: boolean }[] = [
  { kind: 'laptop', at: [0.07, -0.55, 2.3], narrow: [-0.42, 0.3], s: 0.39, hit: 1.55, rest: [0.12, -0.42, 0.03], free: true },
  { kind: 'satellite', at: [0.04, 0.68, 0.4], narrow: [-0.55, 0.7], s: 0.33, hit: 1.5, rest: [0.25, -0.35, 0.22] },
  { kind: 'key', at: [0.44, -0.74, 1], s: 0.38, hit: 1.1, rest: [0.05, -0.55, 0.08] },
  { kind: 'rocket', at: [0.84, -0.52, 0.2], narrow: [0.2, 0.24], s: 0.45, hit: 1.2, rest: [0.1, -0.3, -0.62] },
];

function World({ onReady }: { onReady: () => void }) {
  const { camera, size } = useThree();
  const planet = useRef<THREE.Group>(null);
  const spin = useRef<THREE.Group>(null);
  const moons = useRef<THREE.Group>(null);
  const stars = useRef<THREE.Points>(null);
  const pieces = useRef<(THREE.Group | null)[]>([]);
  const fx = useRef<Fx[]>(PIECES.map(() => ({ fx: 0, speed: 0, over: false })));
  const screen = useRef<Screen>({ slide: 0, skip: 0 }).current;
  const focus = useRef(false);
  const veil = useRef<THREE.Mesh>(null);
  const shade = useRef<THREE.Mesh>(null);
  const press = useRef({ x: 0, y: 0, t: 0, id: -2 });
  const textures = useMemo(planetTextures, []);
  const round = useMemo(dotTexture, []);
  const ray = useMemo(() => new THREE.Raycaster(), []);
  const drag = useRef<{ id: number; lx: number; ly: number } | null>(null); // id -1 = planeta
  const vel = useRef({ x: 0.0022, y: 0 });
  const motion = useRef(PIECES.map(() => ({ v: new THREE.Vector3(), placed: false, off: 0 })));
  const tmp = useMemo(() => ({ a: new THREE.Vector3(), b: new THREE.Vector3(), plane: new THREE.Plane(), c: new THREE.Vector3(), ndc: new THREE.Vector2(), mouse: new THREE.Vector2(-9, -9), flick: new THREE.Vector2() }), []);

  // posições das seções e o que há sob o cursor são lidos só quando mudam, não a cada quadro
  const centers = useRef<number[]>([]);
  const under = useRef<{ el: Element | null; key: string; age: number }>({ el: null, key: '', age: 0 });
  useEffect(() => {
    const measure = () => {
      centers.current = STATIONS.map(([id]) => {
        const el = document.getElementById(id);
        return el ? el.offsetTop + Math.min(el.offsetHeight, innerHeight) / 2 : 0;
      });
    };
    const ro = new ResizeObserver(measure);
    ro.observe(document.body);
    addEventListener('resize', measure);
    measure();
    return () => { ro.disconnect(); removeEventListener('resize', measure); };
  }, []);

  // compila os materiais antes de liberar a tela, para não engasgar no primeiro quadro
  const { gl, scene } = useThree();
  useEffect(() => {
    let done = false;
    const ready = () => { if (!done) { done = true; onReady(); } };
    gl.compileAsync(scene, camera).then(ready, ready);
    const id = setTimeout(ready, 4000);
    return () => clearTimeout(id);
  }, [gl, scene, camera, onReady]);

  const starData = useMemo(() => {
    const n = size.width < 700 ? 1400 : 3200;
    const pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
    const c = new THREE.Color();
    for (let i = 0; i < n; i++) {
      pos.set([(Math.random() - 0.5) * 80, (Math.random() - 0.5) * 50, -14 - Math.random() * 60], i * 3);
      c.set(Math.random() < 0.12 ? '#ff8a4a' : '#f4f3ef').multiplyScalar(0.35 + Math.random() * 0.65);
      col.set([c.r, c.g, c.b], i * 3);
    }
    return { pos, col };
  }, [size.width]);

  const ringDust = useMemo(() => {
    const n = 2600, pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, r = 2.45 + Math.pow(Math.random(), 1.6) * 0.95;
      pos.set([Math.cos(a) * r, (Math.random() - 0.5) * 0.04, Math.sin(a) * r], i * 3);
    }
    return pos;
  }, []);

  /** O que está sob o cursor: -1 planeta, 0..n peça, null nada */
  const pick = () => {
    tmp.ndc.set(pointer.nx, pointer.ny);
    ray.setFromCamera(tmp.ndc, camera);
    let found: number | null = null, best = Infinity;
    const test = (id: number, center: THREE.Vector3, radius: number) => {
      if (ray.ray.distanceSqToPoint(center) > radius * radius) return;
      const d = ray.ray.origin.distanceTo(center) - radius;
      if (d < best) { best = d; found = id; }
    };
    const g = planet.current!;
    test(-1, g.position, 1.85 * g.scale.x);
    pieces.current.forEach((o, k) => { if (o?.visible) test(k, o.position, PIECES[k].hit * o.scale.x); });
    return found as number | null;
  };

  /** O que dá para pegar no ponto do cursor. Conteúdo clicável sempre tem prioridade. */
  const grabbable = (el: Element | null) => {
    if (!el || el.closest('a,button,input,[data-solid],[data-tilt],[data-cursor],footer,.blueprint')) return null;
    const k = pick();
    // o planeta só se pega onde ele está em destaque: abertura e contato
    return k === -1 && !el.closest('#inicio,#contato') ? null : k;
  };

  const setFocus = (on: boolean) => {
    focus.current = on;
    screen.slide = on ? 1 : 0;
    document.body.classList.toggle('focus', on);
  };

  /** Clique (sem arrastar): cada objeto faz a sua coisa. */
  const activate = (k: number) => {
    const kind = PIECES[k].kind;
    if (kind === 'laptop') return setFocus(true);
    fx.current[k].fx = 1;
    if (kind === 'key') screen.skip += 24;
    if (kind === 'rocket') motion.current[k].v.y = 0.12;
  };

  useEffect(() => {
    const down = (e: PointerEvent) => {
      if (focus.current) {
        if ((e.target as Element).closest('a,button,[data-solid]')) return;
        e.preventDefault();
      }
      pointer.nx = (e.clientX / innerWidth) * 2 - 1;
      pointer.ny = -(e.clientY / innerHeight) * 2 + 1;
      if (focus.current) {
        // dentro do foco: clicar no notebook passa a tela, clicar fora fecha
        if (pick() === 0) screen.slide = (screen.slide + 1) % SLIDES;
        else setFocus(false);
        return;
      }
      const id = grabbable(e.target as Element);
      if (id === null) return;
      press.current = { x: e.clientX, y: e.clientY, t: e.timeStamp, id };
      e.preventDefault();
      drag.current = { id, lx: e.clientX, ly: e.clientY };
      document.body.classList.add('dragging');
    };
    const move = (e: PointerEvent) => {
      const d = drag.current;
      if (!d) return;
      if (d.id === -1) vel.current = { x: (e.clientX - d.lx) * 0.006, y: (e.clientY - d.ly) * 0.004 };
      d.lx = e.clientX; d.ly = e.clientY;
    };
    const up = (e: PointerEvent) => {
      const p = press.current;
      if (drag.current && p.id >= 0 && e.type === 'pointerup' && e.timeStamp - p.t < 600 && Math.hypot(e.clientX - p.x, e.clientY - p.y) < 8) activate(p.id);
      drag.current = null;
      document.body.classList.remove('dragging');
    };
    const close = () => focus.current && setFocus(false);
    const key = (e: KeyboardEvent) => e.key === 'Escape' && close();
    addEventListener('keydown', key);
    addEventListener('wheel', close, { passive: true });
    addEventListener('closefocus', close);
    addEventListener('pointerdown', down);
    addEventListener('pointermove', move);
    addEventListener('pointerup', up);
    addEventListener('pointercancel', up);
    return () => {
      removeEventListener('keydown', key);
      removeEventListener('wheel', close);
      removeEventListener('closefocus', close);
      document.body.classList.remove('focus');
      removeEventListener('pointerdown', down);
      removeEventListener('pointermove', move);
      removeEventListener('pointerup', up);
      removeEventListener('pointercancel', up);
    };
  }, [camera]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 1 / 30) * 60; // 1 = um quadro a 60 fps
    const time = reducedMotion ? 0 : state.clock.elapsedTime;
    const vh = innerHeight;

    // posição do planeta: interpola entre as seções visíveis
    const mid = scrollY + vh / 2;
    let i = 0;
    const stops = centers.current;
    if (stops.length < STATIONS.length) return;
    while (i < stops.length - 2 && mid > stops[i + 1]) i++;
    const f = THREE.MathUtils.smoothstep((mid - stops[i]) / Math.max(1, stops[i + 1] - stops[i]), 0, 1);
    const a = STATIONS[i], b = STATIONS[i + 1];
    const narrow = size.width / size.height < 0.9;
    const at = (k: 1 | 2 | 3 | 4) => THREE.MathUtils.lerp(a[k], b[k], f);
    const hero = 1 - THREE.MathUtils.clamp(scrollY / vh, 0, 1);
    const ease = 1 - Math.pow(0.9, dt);
    const g = planet.current!;
    g.position.lerp(tmp.a.set(
      at(1) * (narrow ? 0.3 : Math.min(1, size.width / size.height / 1.6)),
      at(2) + (narrow ? hero * 2.1 : 0) + Math.sin(time * 0.6) * 0.08,
      at(3),
    ), ease);
    g.scale.setScalar(THREE.MathUtils.lerp(g.scale.x, at(4) * (narrow ? 0.56 : 1), ease));

    // a cena brilha na abertura e no contato; no meio recua para não disputar com o texto
    const near = THREE.MathUtils.smoothstep(scrollY + vh - (stops[stops.length - 1] - vh / 2), vh * 0.35, vh);
    const light = Math.max(1 - THREE.MathUtils.smoothstep(scrollY / vh, 0.15, 0.85) * 0.62, 0.38 + near * 0.5);
    const dim = shade.current!.material as THREE.MeshBasicMaterial;
    dim.opacity = 1 - light;
    shade.current!.visible = dim.opacity > 0.01;

    // rotação com inércia
    const v = vel.current;
    spin.current!.rotation.y += v.x * dt;
    spin.current!.rotation.x = THREE.MathUtils.clamp(spin.current!.rotation.x + v.y * dt, -0.9, 0.9);
    if (drag.current?.id !== -1) {
      v.x = THREE.MathUtils.lerp(v.x, reducedMotion ? 0 : 0.0022, 0.03 * dt);
      v.y *= Math.pow(0.93, dt);
      spin.current!.rotation.x *= Math.pow(0.99, dt);
    } else { v.x *= 0.8; v.y *= 0.8; }
    g.rotation.z = THREE.MathUtils.lerp(g.rotation.z, -0.28 + pointer.nx * 0.08, ease);
    g.rotation.x = THREE.MathUtils.lerp(g.rotation.x, 0.3 - pointer.ny * 0.12, ease);
    moons.current!.children.forEach((m, k) => {
      const sp = time * (0.35 - k * 0.09) + k * 2.4, r = 2.9 + k * 0.55;
      m.position.set(Math.cos(sp) * r, Math.sin(sp * 1.3) * (0.5 + k * 0.3), Math.sin(sp) * r);
      m.rotation.y = time + k;
    });

    // câmera: paralaxe e mergulho ao rolar
    const max = Math.max(1, document.documentElement.scrollHeight - vh);
    const progress = scrollY / max;
    camera.position.x += (pointer.nx * 0.45 - camera.position.x) * 0.04 * dt;
    camera.position.y += (pointer.ny * 0.3 - camera.position.y) * 0.04 * dt;
    camera.position.z = THREE.MathUtils.lerp(camera.position.z, 9 - Math.sin(Math.min(1, scrollY / vh) * Math.PI) * 2.2, ease);
    camera.lookAt(0, 0, 0);
    if (!reducedMotion) {
      stars.current!.position.z = THREE.MathUtils.lerp(stars.current!.position.z, progress * 20, 0.06 * dt);
      stars.current!.rotation.z = time * 0.006;
    }

    // objetos da abertura
    const view = state.viewport.getCurrentViewport(camera, tmp.b.set(0, 0, 0));
    const scrolled = scrollY / vh;
    // velocidade do cursor, para empurrar quem estiver no caminho
    tmp.flick.set(pointer.nx - tmp.mouse.x, pointer.ny - tmp.mouse.y);
    tmp.mouse.set(pointer.nx, pointer.ny);
    if (!pointer.active || tmp.flick.lengthSq() > 0.5) tmp.flick.set(0, 0);
    tmp.ndc.set(pointer.nx, pointer.ny);
    ray.setFromCamera(tmp.ndc, camera);
    PIECES.forEach((p, k) => {
      const obj = pieces.current[k];
      if (!obj) return;
      const m = motion.current[k], f = fx.current[k];
      f.fx = Math.max(0, f.fx - 0.012 * dt);
      const focused = focus.current && p.kind === 'laptop';
      const [px, py] = narrow ? p.narrow ?? p.at : p.at;
      const depth = (9 - p.at[2]) / 9;
      const halfW = (view.width / 2) * depth, halfH = (view.height / 2) * depth;
      const home = tmp.a.set(px * halfW, py * halfH + Math.sin(time * 0.8 + k * 1.7) * 0.1, p.at[2]);
      if (!m.placed) {
        obj.position.copy(home).multiplyScalar(p.free ? 1 : 2.4);
        if (p.free && !reducedMotion) m.v.set(0.011, 0.007, 0);
        m.placed = true;
      }
      obj.visible = f.visible = (focused || scrolled < 0.98) && !(narrow && !p.narrow);
      // a física acontece "dentro da abertura"; a rolagem leva o conjunto junto com a página
      obj.position.y -= m.off;
      m.off = focused ? 0 : scrolled * view.height * depth;

      tmp.plane.set(tmp.b.set(0, 0, 1), -obj.position.z);
      const cursor = ray.ray.intersectPlane(tmp.plane, tmp.c);
      if (cursor) cursor.y -= m.off;
      let size3d = p.s * (narrow ? 0.66 : 1);
      if (focused) {
        const front = camera.position.z - 4.6;
        obj.position.lerp(tmp.b.set(camera.position.x * 0.5, camera.position.y * 0.5 - 0.14, front), 0.12 * dt);
        size3d = Math.min(1.1, (4.6 * 0.728 * (size.width / size.height) * 0.86) / 3.1) * 0.93;
        m.v.set(0, 0, 0);
      } else if (drag.current?.id === k && cursor) {
        m.v.subVectors(cursor, obj.position).multiplyScalar(0.35);
        m.v.z = (p.at[2] - obj.position.z) * 0.2;
        obj.position.addScaledVector(m.v, dt);
      } else if (p.free) {
        const radius = p.hit * size3d * 0.75;
        if (cursor && pointer.active) {
          // bater nele empurra; chegar devagar segura, para dar tempo de clicar
          const reach = radius + 0.3;
          const dx = obj.position.x - cursor.x, dy = obj.position.y - cursor.y, dist = Math.hypot(dx, dy) || 1;
          if (dist < reach) {
            const speed = Math.hypot(tmp.flick.x * halfW, tmp.flick.y * halfH) / Math.max(1, dt);
            if (speed > 0.08) {
              const hitBy = Math.min(speed, 0.6) * (1 - dist / reach);
              m.v.x += (dx / dist) * hitBy * 0.35 + tmp.flick.x * halfW * 0.12;
              m.v.y += (dy / dist) * hitBy * 0.35 + tmp.flick.y * halfH * 0.12;
            } else m.v.multiplyScalar(Math.pow(0.86, dt));
          }
        }
        const v = m.v.length();
        if (v > 0.22) m.v.multiplyScalar(0.22 / v);
        else if (v > 0.012) m.v.multiplyScalar(Math.pow(0.975, dt));
        else if (v < 0.006 && !reducedMotion && !f.over) {
          if (v < 0.0005) m.v.set(0.006, 0.004, 0); else m.v.multiplyScalar(1.04);
        }
        obj.position.addScaledVector(m.v, dt);
        obj.position.z += (p.at[2] - obj.position.z) * 0.08 * dt;
        // bordas da tela (o topo fica abaixo do menu)
        const maxX = halfW - radius * 0.8, maxY = halfH - radius * 0.7 - (80 / vh) * view.height * depth, minY = -halfH + radius * 0.8;
        if (Math.abs(obj.position.x) > maxX) { obj.position.x = Math.sign(obj.position.x) * maxX; m.v.x = -Math.sign(obj.position.x) * Math.abs(m.v.x) * 0.85; }
        if (obj.position.y > maxY) { obj.position.y = maxY; m.v.y = -Math.abs(m.v.y) * 0.85; }
        if (obj.position.y < minY) { obj.position.y = minY; m.v.y = Math.abs(m.v.y) * 0.85; }
      } else {
        if (p.kind === 'rocket' && f.fx > 0.35) {
          // decolagem: sai por cima e volta por baixo
          m.v.y += 0.012 * dt;
          if (obj.position.y > view.height / 2 + 1.4) { obj.position.y = -view.height / 2 - 1.4; m.v.y = 0.2; f.fx = 0.34; }
        } else {
          m.v.addScaledVector(tmp.b.subVectors(home, obj.position), 0.008 * dt);
          m.v.multiplyScalar(Math.pow(0.92, dt));
        }
        obj.position.addScaledVector(m.v, dt);
      }
      obj.position.y += m.off;
      f.speed = m.v.length();
      // ficam de frente, balançando de leve e inclinando com o movimento
      const tilt = (n: number) => THREE.MathUtils.clamp(n, -0.7, 0.7);
      const rx = focused ? 0.06 - pointer.ny * 0.06 : p.rest[0] + Math.sin(time * 0.6 + k) * 0.1 - tilt(m.v.y * 1.2) - (f.over ? pointer.ny * 0.2 : 0);
      const ry = focused ? pointer.nx * 0.08 : p.rest[1] + Math.sin(time * 0.45 + k * 2) * 0.28 + tilt(m.v.x * 2) * (p.free ? 2 : 1);
      const rz = focused ? 0 : p.rest[2] + (p.kind === 'rocket' && f.fx > 0.35 ? -p.rest[2] : -tilt(m.v.x * (p.free ? 2.6 : 1.2)));
      obj.rotation.x = THREE.MathUtils.lerp(obj.rotation.x, rx, 0.1 * dt);
      obj.rotation.y = THREE.MathUtils.lerp(obj.rotation.y, ry, 0.1 * dt);
      obj.rotation.z = THREE.MathUtils.lerp(obj.rotation.z, rz, 0.1 * dt);
      const target = size3d * (f.over && !focused ? 1.12 : 1);
      obj.scale.setScalar(THREE.MathUtils.lerp(obj.scale.x, target, 0.12 * dt));
    });

    // cortina escura atrás do notebook em foco
    const mat = veil.current!.material as THREE.MeshBasicMaterial;
    mat.opacity = THREE.MathUtils.lerp(mat.opacity, focus.current ? 0.88 : 0, 0.12 * dt);
    veil.current!.visible = mat.opacity > 0.01;
    veil.current!.position.set(camera.position.x, camera.position.y, camera.position.z - 6.6);
    veil.current!.quaternion.copy(camera.quaternion);

    const u = under.current, key = `${pointer.x | 0},${pointer.y | 0},${scrollY | 0}`;
    if (pointer.active && (u.key !== key || ++u.age > 12)) { u.key = key; u.age = 0; u.el = document.elementFromPoint(pointer.x, pointer.y); }
    const over = drag.current ? drag.current.id : pointer.active ? grabbable(u.el) : null;
    fx.current.forEach((f, k) => { f.over = over === k; });
    const grab = over === null ? undefined : 'drag';
    if (document.body.dataset.grab !== grab) {
      if (grab) document.body.dataset.grab = grab;
      else delete document.body.dataset.grab;
    }
  });

  return (
    <>
      <group ref={planet} position={[2.5, 0, 0]}>
        <group ref={spin}>
          <mesh>
            <sphereGeometry args={[1.85, 96, 96]} />
            <meshPhysicalMaterial map={textures.map} roughnessMap={textures.rough} bumpMap={textures.rough} bumpScale={1.4}
              metalness={0.66} roughness={0.62} clearcoat={0.6} clearcoatRoughness={0.22} />
          </mesh>
        </group>
        <mesh rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[2.62, 0.045, 24, 220]} /><Mat m="chrome" /></mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[3.04, 0.016, 16, 220]} /><Mat m="gold" /></mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[3.42, 0.008, 12, 220]} /><Mat m="copper" /></mesh>
        <points>
          <bufferGeometry><bufferAttribute attach="attributes-position" args={[ringDust, 3]} /></bufferGeometry>
          <pointsMaterial color="#ffb27d" map={round} size={0.028} transparent opacity={0.7} depthWrite={false} />
        </points>
        <group ref={moons}>
          <mesh><sphereGeometry args={[0.17, 40, 40]} /><meshStandardMaterial color="#a9a7a2" map={textures.rough} bumpMap={textures.rough} bumpScale={3} roughness={0.95} /></mesh>
        </group>
      </group>

      {PIECES.map((p, k) => {
        const props = { state: fx.current[k] };
        return (
          <group key={p.kind} ref={(el) => { pieces.current[k] = el; }}>
            <HitArea r={p.hit}>
              {p.kind === 'laptop' ? <Laptop {...props} screen={screen} />
                : p.kind === 'satellite' ? <Satellite {...props} />
                : p.kind === 'key' ? <Keycap {...props} />
                : <Rocket {...props} />}
            </HitArea>
          </group>
        );
      })}
      <mesh ref={shade} position={[0, 0, -1.2]} visible={false}><planeGeometry args={[60, 40]} /><meshBasicMaterial color="#08080a" transparent opacity={0} depthWrite={false} /></mesh>
      <mesh ref={veil} visible={false}><planeGeometry args={[40, 24]} /><meshBasicMaterial color="#060608" transparent opacity={0} depthWrite={false} /></mesh>

      <points ref={stars}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[starData.pos, 3]} />
          <bufferAttribute attach="attributes-color" args={[starData.col, 3]} />
        </bufferGeometry>
        <pointsMaterial map={round} size={0.14} vertexColors transparent depthWrite={false} />
      </points>

      <ambientLight intensity={0.15} />
      <directionalLight position={[-5, 3, 4]} intensity={1.6} />
      <pointLight position={[6, -3, -2]} intensity={40} color="#ff5a1f" />
      <Environment resolution={256} frames={1}>
        <color attach="background" args={['#4d4d57']} />
        <Lightformer form="rect" intensity={1.6} position={[-4, -2, 6]} scale={[2, 7, 1]} />
        <Lightformer form="rect" color="#ff8a4a" intensity={2} position={[5, 3, 6]} scale={[1.4, 5, 1]} />
        <Lightformer form="rect" intensity={4} position={[0, 4, 3]} scale={[9, 2, 1]} />
        <Lightformer form="rect" intensity={2.5} position={[-6, 0, 2]} rotation-y={Math.PI / 2} scale={[6, 1, 1]} />
        <Lightformer form="ring" color="#ff6a2a" intensity={3} position={[6, 1, 1]} rotation-y={-Math.PI / 2} scale={3} />
        <Lightformer form="rect" color="#ffd2b0" intensity={1.4} position={[0, -5, 1]} scale={[8, 2, 1]} />
        <Lightformer form="circle" intensity={2} position={[3, 2, 7]} scale={2} />
        <Lightformer form="rect" intensity={1.8} position={[0, 1, 8]} scale={[10, 0.5, 1]} />
        <Lightformer form="rect" color="#000000" position={[-2, -1, 7]} scale={[10, 1.2, 1]} />
      </Environment>
    </>
  );
}

export default function Scene({ onReady }: { onReady: () => void }) {
  const [sharp, setSharp] = useState(1.6);
  const [live, setLive] = useState(false);
  const ready = useCallback(() => { setLive(true); onReady(); }, [onReady]);
  return (
    <Canvas
      className="scene"
      dpr={[1, sharp]}
      camera={{ position: [0, 0, 9], fov: 40 }}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
      onCreated={({ gl }) => gl.setClearColor('#08080a')}
    >
      {live && <PerformanceMonitor onDecline={() => setSharp(1.15)} />}
      <World onReady={ready} />
    </Canvas>
  );
}
