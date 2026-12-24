import { useEffect, useMemo, useRef, type ReactNode } from 'react';
import { useFrame } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import * as THREE from 'three';

/** Estado de cada objeto, atualizado pela cena. fx vai de 1 a 0 depois de um clique. */
export interface Fx { fx: number; speed: number; over: boolean }
type Props = { state: Fx };

const Metal = ({ color, rough = 0.2, metal = 1 }: { color: string; rough?: number; metal?: number }) => (
  <meshPhysicalMaterial color={color} roughness={rough} metalness={metal} clearcoat={1} clearcoatRoughness={0.12} />
);
const Glow = ({ color }: { color: string }) => <meshBasicMaterial color={color} toneMapped={false} />;

function canvasTexture(w: number, h: number, paint?: (c: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  paint?.(ctx);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return { ctx, tex };
}

/* ---------- notebook ---------- */

const CODE: string[][] = [
  ['@RestController', '@RequestMapping("/projetos")', 'class ProjetoController {', '  private final ProjetoService service;', '', '  @GetMapping', '  List<Projeto> listar() {', '    return service.listar();', '  }', '}'],
  ['@Injectable()', 'export class PrayerService {', '  constructor(private db: Prisma) {}', '', '  today() {', '    return this.db.liturgy.findFirst({', '      where: { date: new Date() },', '    });', '  }', '}'],
  ['function Orbit({ projects }) {', '  return projects.map((p) => (', '    <Planet key={p.id} {...p} />', '  ));', '}', '', '// resolvido ✔', 'git push origin main'],
];
const SHOTS: [string, string][] = [
  ['Oratio', '/projects/oratio/slide1.webp'],
  ['Weekly', '/projects/weekly.webp'],
  ['Pulse', '/projects/pulse.webp'],
  ['NoCap', '/projects/nocap.webp'],
];
export const SLIDES = SHOTS.length + 1;

/** slide 0 = código sendo digitado; 1..n = prints dos projetos */
export interface Screen { slide: number; skip: number }

export function Laptop({ state, screen }: Props & { screen: Screen }) {
  const lid = useRef<THREE.Group>(null);
  const { ctx, tex } = useMemo(() => canvasTexture(1024, 640), []);
  const images = useMemo(() => SHOTS.map(([, src]) => { const i = new Image(); i.src = src; return i; }), []);
  const typing = useRef({ file: 0, chars: 0, next: 0, drawn: '' });

  useFrame(({ clock }) => {
    const t = typing.current, now = clock.elapsedTime;
    const full = CODE[t.file].join('\n');
    if (screen.skip) { t.chars += screen.skip; screen.skip = 0; }
    if (now > t.next) {
      t.next = now + 0.045;
      t.chars += 1;
      if (t.chars > full.length + 50) { t.chars = 0; t.file = (t.file + 1) % CODE.length; }
    }
    const img = images[screen.slide - 1];
    const key = screen.slide ? `${screen.slide}-${img?.complete}` : `c${t.file}-${Math.min(t.chars, full.length)}`;
    if (key !== t.drawn) {
      t.drawn = key;
      ctx.fillStyle = '#0d0d11'; ctx.fillRect(0, 0, 1024, 640);
      if (screen.slide && img?.complete && img.naturalWidth) {
        ctx.drawImage(img, 0, 0, 1024, 640);
      } else {
        ctx.font = '500 32px ui-monospace, Menlo, Consolas, monospace';
        const lines = full.slice(0, t.chars).split('\n');
        lines.forEach((line, i) => {
          const y = 96 + i * 46;
          ctx.fillStyle = '#4c4c55'; ctx.fillText(String(i + 1).padStart(2, ' '), 26, y);
          let x = 92;
          line.split(/(@\w+|"[^"]*"|\/\/.*|\b(?:class|export|return|function|const|private|final|new|constructor)\b)/).forEach((part) => {
            if (!part) return;
            ctx.fillStyle = part.startsWith('@') ? '#ff7a2f' : part.startsWith('"') ? '#ffd29a' : part.startsWith('//') ? '#7d7d86'
              : /^(class|export|return|function|const|private|final|new|constructor)$/.test(part) ? '#ff9d66' : '#e8e7e2';
            ctx.fillText(part, x, y);
            x += ctx.measureText(part).width;
          });
          if (i === lines.length - 1) { ctx.fillStyle = '#ff5a1f'; ctx.fillRect(x + 4, y - 28, 14, 34); }
        });
        ctx.fillStyle = '#ff5a1f'; ctx.beginPath(); ctx.arc(36, 30, 9, 0, 7); ctx.fill();
        ctx.fillStyle = '#6d6d76'; ctx.beginPath(); ctx.arc(64, 30, 9, 0, 7); ctx.arc(92, 30, 9, 0, 7); ctx.fill();
      }
      tex.needsUpdate = true;
    }
    // a tampa abre mais quando o cursor chega perto
    const open = state.over ? -0.3 : -0.16;
    lid.current!.rotation.x += (open - lid.current!.rotation.x) * 0.1;
  });

  const keys = useMemo(() => Array.from({ length: 60 }, (_, i) => [(i % 12) * 0.225 - 1.2375, Math.floor(i / 12) * 0.2 - 0.56] as const), []);
  return (
    <group position={[0, -0.55, 0]}>
      <group rotation={[0.12, 0, 0]}>
        <RoundedBox args={[3.1, 0.13, 2]} radius={0.05}><Metal color="#b9bdc4" rough={0.3} /></RoundedBox>
        {keys.map(([x, z], i) => (
          <mesh key={i} position={[x, 0.08, z]}><boxGeometry args={[0.18, 0.035, 0.15]} /><Metal color={i % 17 === 5 ? '#ff5a1f' : '#2a2a30'} rough={0.45} /></mesh>
        ))}
        <mesh position={[0, 0.07, 0.68]}><boxGeometry args={[0.9, 0.012, 0.5]} /><Metal color="#8e929a" rough={0.25} /></mesh>
        <group ref={lid} position={[0, 0.07, -0.98]} rotation={[-0.16, 0, 0]}>
          <RoundedBox args={[3.1, 2.02, 0.09]} radius={0.04} position={[0, 1.01, 0]}><Metal color="#b9bdc4" rough={0.3} /></RoundedBox>
          <mesh position={[0, 1.01, 0.047]}><planeGeometry args={[3, 1.92]} /><Glow color="#060608" /></mesh>
          <mesh position={[0, 1.02, 0.049]}><planeGeometry args={[2.88, 1.8]} /><meshBasicMaterial map={tex} toneMapped={false} /></mesh>
          <mesh position={[0, 1.02, -0.05]} rotation={[0, Math.PI, 0]}><circleGeometry args={[0.2, 32]} /><Glow color="#ff7a2f" /></mesh>
        </group>
      </group>
    </group>
  );
}

/* ---------- satélite ---------- */

export function Satellite({ state }: Props) {
  const panels = useRef<THREE.Group>(null);
  const waves = useRef<(THREE.Mesh | null)[]>([]);
  const led = useRef<THREE.Mesh>(null);
  const cells = useMemo(() => {
    const t = canvasTexture(256, 128, (c) => {
      c.fillStyle = '#c9a24a'; c.fillRect(0, 0, 256, 128);
      for (let x = 0; x < 8; x++) for (let y = 0; y < 4; y++) {
        c.fillStyle = (x + y) % 2 ? '#0f1c46' : '#13255c'; c.fillRect(x * 32 + 2, y * 32 + 2, 28, 28);
      }
    });
    return t.tex;
  }, []);
  useFrame(({ clock }) => {
    panels.current!.rotation.x = Math.sin(clock.elapsedTime * 0.7) * 0.35 + state.fx * Math.PI * 2;
    led.current!.visible = Math.sin(clock.elapsedTime * 5) > 0;
    waves.current.forEach((w, i) => {
      if (!w) return;
      const p = (1 - state.fx) * 1.8 - i * 0.22;
      const on = state.fx > 0 && p > 0 && p < 1;
      w.visible = on;
      w.scale.setScalar(0.4 + p * 3.2);
      (w.material as THREE.MeshBasicMaterial).opacity = on ? 1 - p : 0;
    });
  });
  return (
    <group>
      <RoundedBox args={[0.7, 0.85, 0.7]} radius={0.08}><Metal color="#e0ad4e" rough={0.34} /></RoundedBox>
      <group ref={panels}>
        {[-1, 1].map((s) => (
          <group key={s} position={[s * 1.25, 0, 0]}>
            <mesh><boxGeometry args={[1.45, 0.66, 0.04]} /><meshPhysicalMaterial map={cells} metalness={0.7} roughness={0.22} clearcoat={1} /></mesh>
            <mesh position={[-s * 0.8, 0, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.035, 0.035, 0.3]} /><Metal color="#c9ccd2" /></mesh>
          </group>
        ))}
      </group>
      <group position={[0, 0.55, 0.15]} rotation={[0.9, 0, 0]}>
        <mesh><sphereGeometry args={[0.34, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2.6]} /><meshPhysicalMaterial color="#eef0f3" metalness={0.9} roughness={0.12} side={THREE.DoubleSide} /></mesh>
        <mesh position={[0, 0.3, 0]}><cylinderGeometry args={[0.015, 0.015, 0.4]} /><Metal color="#c9ccd2" /></mesh>
      </group>
      <mesh ref={led} position={[0.2, 0.2, 0.36]}><sphereGeometry args={[0.06, 16, 16]} /><Glow color="#ff5a1f" /></mesh>
      {[0, 1, 2].map((i) => (
        <mesh key={i} ref={(m) => { waves.current[i] = m; }} position={[0, 0.6, 0.3]} visible={false}>
          <torusGeometry args={[0.5, 0.012, 8, 64]} /><meshBasicMaterial color="#ff8a4a" transparent depthWrite={false} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
}

/* ---------- chip ---------- */

export function Chip({ state }: Props) {
  const top = useMemo(() => canvasTexture(256, 256, (c) => {
    c.fillStyle = '#17171b'; c.fillRect(0, 0, 256, 256);
    c.strokeStyle = '#ff7a2f'; c.lineWidth = 4;
    c.strokeRect(46, 46, 164, 164);
    for (let i = 0; i < 4; i++) {
      const v = 70 + i * 39;
      c.beginPath(); c.moveTo(v, 46); c.lineTo(v, 18); c.moveTo(v, 210); c.lineTo(v, 238); c.moveTo(46, v); c.lineTo(18, v); c.moveTo(210, v); c.lineTo(238, v); c.stroke();
    }
    c.fillStyle = '#f4f3ef'; c.font = '700 70px system-ui'; c.textAlign = 'center'; c.fillText('LF', 128, 150);
  }).tex, []);
  const glow = useRef<THREE.MeshBasicMaterial>(null);
  const pulse = useRef<THREE.LineSegments>(null);
  const square = useMemo(() => new THREE.EdgesGeometry(new THREE.PlaneGeometry(1.7, 1.7)), []);
  useFrame(({ clock }) => {
    glow.current!.opacity = 0.18 + Math.sin(clock.elapsedTime * 2) * 0.08 + state.fx * 0.8;
    const p = 1 - state.fx;
    pulse.current!.visible = state.fx > 0;
    pulse.current!.scale.setScalar(1 + p * 1.6);
    (pulse.current!.material as THREE.LineBasicMaterial).opacity = state.fx;
  });
  return (
    <group rotation={[0, 0, 0]}>
      <RoundedBox args={[1.5, 1.5, 0.26]} radius={0.05}><Metal color="#2c2c33" rough={0.35} /></RoundedBox>
      <mesh position={[0, 0, 0.135]}><planeGeometry args={[1.2, 1.2]} /><meshStandardMaterial map={top} emissive="#ffffff" emissiveMap={top} emissiveIntensity={0.5} roughness={0.3} metalness={0.5} /></mesh>
      <mesh position={[0, 0, -0.15]}><planeGeometry args={[1.9, 1.9]} /><meshBasicMaterial ref={glow} color="#ff5a1f" transparent depthWrite={false} toneMapped={false} /></mesh>
      {[0, 1, 2, 3].map((side) => (
        <group key={side} rotation={[0, 0, (side * Math.PI) / 2]}>
          {[-0.54, -0.27, 0, 0.27, 0.54].map((x) => <mesh key={x} position={[x, 0.9, 0]}><boxGeometry args={[0.11, 0.32, 0.07]} /><Metal color="#ffc46b" rough={0.18} /></mesh>)}
        </group>
      ))}
      <lineSegments ref={pulse} geometry={square} visible={false}><lineBasicMaterial color="#ffb27d" transparent /></lineSegments>
    </group>
  );
}

/* ---------- tecla </> ---------- */

export function Keycap({ state }: Props) {
  const cap = useRef<THREE.Group>(null);
  const legend = useMemo(() => canvasTexture(256, 256, (c) => {
    c.fillStyle = '#fff'; c.font = '800 118px ui-monospace, Menlo, monospace'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('</>', 128, 134);
  }).tex, []);
  useFrame(() => { cap.current!.position.y = 0.22 - Math.sin(Math.min(1, (1 - state.fx) * 3) * Math.PI) * (state.fx > 0 ? 0.3 : 0); });
  return (
    <group rotation={[0.75, 0, 0]}>
      <RoundedBox args={[1.55, 0.3, 1.55]} radius={0.12} position={[0, -0.3, 0]}><Metal color="#33333a" rough={0.4} /></RoundedBox>
      <mesh position={[0, -0.1, 0]}><boxGeometry args={[1.2, 0.05, 1.2]} /><Glow color="#ff5a1f" /></mesh>
      <group ref={cap} position={[0, 0.22, 0]}>
        <RoundedBox args={[1.28, 0.55, 1.28]} radius={0.2}><Metal color="#ff5a1f" rough={0.22} metal={0.9} /></RoundedBox>
        <mesh position={[0, 0.281, 0]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[1, 1]} /><meshBasicMaterial map={legend} transparent toneMapped={false} /></mesh>
      </group>
    </group>
  );
}

/* ---------- foguete ---------- */

export function Rocket({ state }: Props) {
  const flame = useRef<THREE.Group>(null);
  const body = useMemo(() => {
    const pts = [[0, -0.8], [0.3, -0.8], [0.42, -0.45], [0.45, 0.1], [0.38, 0.55], [0.22, 0.95], [0, 1.2]].map(([x, y]) => new THREE.Vector2(x, y));
    return new THREE.LatheGeometry(new THREE.SplineCurve(pts).getPoints(48), 48);
  }, []);
  useFrame(({ clock }) => {
    const power = 0.55 + Math.min(1.4, state.speed * 8) + state.fx * 1.6 + (state.over ? 0.3 : 0);
    flame.current!.scale.set(0.8 + power * 0.2, power * (0.9 + Math.sin(clock.elapsedTime * 34) * 0.12), 0.8 + power * 0.2);
  });
  return (
    <group>
      <mesh geometry={body}><Metal color="#f1ede6" rough={0.16} metal={0.35} /></mesh>
      <mesh position={[0, 0.96, 0]}><coneGeometry args={[0.218, 0.27, 48]} /><Metal color="#ff5a1f" /></mesh>
      <mesh position={[0, 0.25, 0.43]}><torusGeometry args={[0.16, 0.04, 16, 40]} /><Metal color="#ffc46b" /></mesh>
      <mesh position={[0, 0.25, 0.42]}><circleGeometry args={[0.15, 32]} /><meshPhysicalMaterial color="#14284f" metalness={0.8} roughness={0.05} clearcoat={1} /></mesh>
      {[0, 1, 2].map((i) => (
        <group key={i} rotation={[0, (i * Math.PI * 2) / 3 + 0.5, 0]}>
          <mesh position={[0.5, -0.66, 0]} rotation={[0, 0, 0.5]}><boxGeometry args={[0.16, 0.6, 0.07]} /><Metal color="#ff5a1f" /></mesh>
        </group>
      ))}
      <mesh position={[0, -0.86, 0]}><cylinderGeometry args={[0.24, 0.3, 0.14, 32]} /><Metal color="#3b3b41" rough={0.35} /></mesh>
      <group ref={flame} position={[0, -0.93, 0]}>
        {([['#ff5a1f', 0.22, 0.75, 0.75], ['#ffd29a', 0.12, 0.45, 0.95]] as const).map(([color, r, h, o]) => (
          <mesh key={color} position={[0, -h / 2, 0]} rotation={[Math.PI, 0, 0]}>
            <coneGeometry args={[r, h, 24, 1, true]} /><meshBasicMaterial color={color} transparent opacity={o} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

/* ---------- banco de dados ---------- */

export function Database({ state }: Props) {
  const disks = useRef<(THREE.Group | null)[]>([]);
  const leds = useRef<(THREE.Mesh | null)[]>([]);
  useFrame(({ clock }) => {
    const spread = Math.sin((1 - state.fx) * Math.PI) * (state.fx > 0 ? 1 : 0);
    disks.current.forEach((d, i) => {
      if (!d) return;
      d.position.y = (i - 1) * (0.5 + spread * 0.42 + (state.over ? 0.06 : 0));
      d.rotation.y = spread * (i - 1) * 2.4 + (i - 1) * 0.12;
    });
    leds.current.forEach((l, i) => { if (l) l.visible = state.fx > 0 || Math.sin(clock.elapsedTime * 3 + i * 1.9) > -0.4; });
  });
  return (
    <group rotation={[0.28, 0, 0]}>
      {[0, 1, 2].map((i) => (
        <group key={i} ref={(g) => { disks.current[i] = g; }}>
          <mesh><cylinderGeometry args={[0.72, 0.72, 0.4, 56]} /><Metal color="#e4e7ec" rough={0.1} /></mesh>
          <mesh position={[0, 0.205, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.66, 0.025, 12, 64]} /><Metal color="#8e929a" /></mesh>
          {[-0.3, 0, 0.3].map((a, k) => (
            <mesh key={a} ref={(m) => { leds.current[i * 3 + k] = m; }} position={[Math.sin(a) * 0.73, 0, Math.cos(a) * 0.73]}>
              <sphereGeometry args={[0.045, 12, 12]} /><Glow color="#ff6a1f" />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

/** Área de clique maior que o desenho, para ser fácil de pegar. */
export function HitArea({ r, children }: { r: number; children: ReactNode }) {
  const ref = useRef<THREE.Mesh>(null);
  useEffect(() => { ref.current!.userData.hit = true; }, []);
  return (
    <>
      <mesh ref={ref}><sphereGeometry args={[r, 12, 12]} /><meshBasicMaterial visible={false} /></mesh>
      {children}
    </>
  );
}
