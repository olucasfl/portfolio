import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import * as THREE from 'three';
import { pointer, reducedMotion } from '../state';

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

/** Peças soltas que o visitante pode empurrar, agarrar e arremessar. x e y em fração da tela. */
const PIECES: { geo: 'knot' | 'ico' | 'capsule' | 'box' | 'glass' | 'torus'; m: Metal; x: number; y: number; z: number; s: number }[] = [
  { geo: 'knot', m: 'chrome', x: 0.06, y: 0.7, z: 0.6, s: 0.36 },
  { geo: 'ico', m: 'gold', x: 0.9, y: 0.74, z: 1, s: 0.38 },
  { geo: 'capsule', m: 'copper', x: 0.93, y: -0.6, z: -0.4, s: 0.3 },
  { geo: 'box', m: 'orange', x: 0.06, y: -0.78, z: 0.4, s: 0.34 },
  { geo: 'glass', m: 'chrome', x: 0.3, y: -0.82, z: 1.4, s: 0.27 },
  { geo: 'torus', m: 'graphite', x: -0.14, y: 0.78, z: -1, s: 0.42 },
];

function Geometry({ geo }: { geo: (typeof PIECES)[number]['geo'] }) {
  if (geo === 'knot') return <torusKnotGeometry args={[0.7, 0.26, 128, 24]} />;
  if (geo === 'ico') return <icosahedronGeometry args={[1, 0]} />;
  if (geo === 'capsule') return <capsuleGeometry args={[0.45, 1.1, 12, 24]} />;
  if (geo === 'box') return <boxGeometry args={[1.3, 1.3, 1.3]} />;
  if (geo === 'torus') return <torusGeometry args={[0.8, 0.28, 32, 64]} />;
  return <sphereGeometry args={[1, 48, 48]} />;
}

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

function World() {
  const { camera, size } = useThree();
  const planet = useRef<THREE.Group>(null);
  const spin = useRef<THREE.Group>(null);
  const hit = useRef<THREE.Mesh>(null);
  const moons = useRef<THREE.Group>(null);
  const stars = useRef<THREE.Points>(null);
  const pieces = useRef<(THREE.Mesh | null)[]>([]);
  const textures = useMemo(planetTextures, []);
  const round = useMemo(dotTexture, []);
  const { gl } = useThree();
  const ray = useMemo(() => new THREE.Raycaster(), []);
  const drag = useRef<{ id: number; lx: number; ly: number } | null>(null); // id -1 = planeta
  const vel = useRef({ x: 0.0022, y: 0 });
  const motion = useRef(PIECES.map(() => ({ v: new THREE.Vector3(), placed: false })));
  const tmp = useMemo(() => ({ a: new THREE.Vector3(), b: new THREE.Vector3(), plane: new THREE.Plane(), c: new THREE.Vector3(), ndc: new THREE.Vector2() }), []);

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

  /** Só dá para pegar coisas onde a cena está em destaque: abertura e contato. */
  const playable = (el: Element | null) => !!el && !el.closest('a,button,input,[data-solid],footer') && !!el.closest('#inicio,#contato');

  /** O que está sob o cursor: -1 planeta, 0..n peça, null nada */
  const pick = () => {
    tmp.ndc.set(pointer.nx, pointer.ny);
    ray.setFromCamera(tmp.ndc, camera);
    const targets = [hit.current!, ...(pieces.current.filter(Boolean) as THREE.Mesh[])].filter((o) => o.visible);
    const first = ray.intersectObjects(targets, false)[0];
    if (!first) return null;
    return first.object === hit.current ? -1 : pieces.current.indexOf(first.object as THREE.Mesh);
  };

  useEffect(() => {
    const down = (e: PointerEvent) => {
      if (!playable(e.target as Element)) return;
      pointer.nx = (e.clientX / innerWidth) * 2 - 1;
      pointer.ny = -(e.clientY / innerHeight) * 2 + 1;
      const id = pick();
      if (id === null) return;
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
    const up = () => { drag.current = null; document.body.classList.remove('dragging'); };
    addEventListener('pointerdown', down);
    addEventListener('pointermove', move);
    addEventListener('pointerup', up);
    addEventListener('pointercancel', up);
    return () => {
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
    const centers = STATIONS.map(([id]) => {
      const el = document.getElementById(id);
      return el ? el.offsetTop + Math.min(el.offsetHeight, vh) / 2 : 0;
    });
    while (i < centers.length - 2 && mid > centers[i + 1]) i++;
    const f = THREE.MathUtils.smoothstep((mid - centers[i]) / Math.max(1, centers[i + 1] - centers[i]), 0, 1);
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
    const end = document.getElementById('contato');
    const near = end ? THREE.MathUtils.smoothstep(scrollY + vh - end.offsetTop, vh * 0.35, vh) : 0;
    const light = Math.max(1 - THREE.MathUtils.smoothstep(scrollY / vh, 0.15, 0.85) * 0.62, 0.38 + near * 0.5);
    gl.domElement.style.opacity = light.toFixed(3);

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

    // peças soltas
    const view = state.viewport.getCurrentViewport(camera, tmp.b.set(0, 0, 0));
    tmp.ndc.set(pointer.nx, pointer.ny);
    ray.setFromCamera(tmp.ndc, camera);
    PIECES.forEach((p, k) => {
      const mesh = pieces.current[k];
      if (!mesh) return;
      const m = motion.current[k];
      const depth = (9 - p.z) / 9;
      const home = tmp.a.set(
        (p.x * view.width / 2) * depth,
        (p.y * view.height / 2) * depth + Math.sin(time * 0.8 + k * 1.7) * 0.12 + (1 - hero) * (p.y > 0 ? 6 : -6),
        p.z,
      );
      if (!m.placed) { mesh.position.copy(home).multiplyScalar(2.4); m.placed = true; }
      mesh.visible = hero > 0.02 && !(narrow && p.y < 0); // no celular nada cobre os botões
      tmp.plane.set(tmp.b.set(0, 0, 1), -mesh.position.z);
      const cursor = ray.ray.intersectPlane(tmp.plane, tmp.c);
      if (drag.current?.id === k && cursor) {
        m.v.subVectors(cursor, mesh.position).multiplyScalar(0.35);
        mesh.position.addScaledVector(m.v, dt);
      } else {
        m.v.addScaledVector(tmp.b.subVectors(home, mesh.position), 0.008 * dt);
        if (cursor && pointer.active) {
          const dist = mesh.position.distanceTo(cursor);
          if (dist < 1.2 && dist > p.s * 1.1) m.v.addScaledVector(tmp.b.subVectors(mesh.position, cursor).normalize(), (1.2 - dist) * 0.012 * dt);
        }
        m.v.multiplyScalar(Math.pow(0.94, dt));
        mesh.position.addScaledVector(m.v, dt);
      }
      const speed = m.v.length();
      mesh.rotation.x += (0.004 + speed * 0.5) * dt * (reducedMotion ? 0 : 1);
      mesh.rotation.y += (0.006 + speed * 0.3) * dt * (reducedMotion ? 0 : 1);
      mesh.scale.setScalar(p.s * (narrow ? 0.6 : 1));
    });

    const over = drag.current ? drag.current.id : pointer.active && playable(document.elementFromPoint(pointer.x, pointer.y)) ? pick() : null;
    if (over === null) delete document.body.dataset.grab;
    else document.body.dataset.grab = 'drag';
  });

  return (
    <>
      <group ref={planet} position={[2.5, 0, 0]}>
        <group ref={spin}>
          <mesh ref={hit}>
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
          <mesh><sphereGeometry args={[0.2, 48, 48]} /><Mat m="chrome" /></mesh>
          <mesh><octahedronGeometry args={[0.17]} /><Mat m="gold" /></mesh>
          <mesh><sphereGeometry args={[0.11, 32, 32]} /><Mat m="copper" /></mesh>
        </group>
      </group>

      {PIECES.map((p, k) => (
        <mesh key={k} ref={(el) => { pieces.current[k] = el; }}>
          <Geometry geo={p.geo} />
          {p.geo === 'glass'
            ? <meshPhysicalMaterial color="#efe9df" metalness={0.08} roughness={0.12} clearcoat={1} clearcoatRoughness={0.04} sheen={0.6} sheenColor="#ffb08a" />
            : <Mat m={p.m} />}
        </mesh>
      ))}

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
  return (
    <Canvas
      className="scene"
      dpr={[1, 1.6]}
      camera={{ position: [0, 0, 9], fov: 40 }}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
      onCreated={({ gl }) => { gl.setClearColor('#08080a'); requestAnimationFrame(onReady); }}
    >
      <World />
    </Canvas>
  );
}
