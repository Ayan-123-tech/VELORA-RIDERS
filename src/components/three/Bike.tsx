'use client';
// VÉLORA style models: hand-written geometry in eight body styles. They illustrate a type of motorcycle, not an exact production model.
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Kind, Layout } from '@/lib/looks';

type V3 = [number, number, number];
type Sec = [x: number, y: number, w: number, h: number]; // centre height, half width, half height

function loft(secs: Sec[], pow = 2.6, seg = 40, steps = 48) {
  const c = [0, 1, 2, 3].map(k => new THREE.CatmullRomCurve3(secs.map((s, i) => new THREE.Vector3(i, s[k], 0)), false, 'catmullrom', 0.4));
  const pos: number[] = [], idx: number[] = [];
  for (let i = 0; i <= steps; i++) {
    const [x, y, w, h] = c.map(a => a.getPoint(i / steps).y);
    for (let j = 0; j <= seg; j++) {
      const a = (j / seg) * Math.PI * 2, co = Math.cos(a), si = Math.sin(a);
      pos.push(x, y + Math.sign(si) * Math.abs(si) ** (2 / pow) * Math.max(h, 0.001), Math.sign(co) * Math.abs(co) ** (2 / pow) * Math.max(w, 0.001));
    }
  }
  const n = seg + 1;
  for (let i = 0; i < steps; i++) for (let j = 0; j < seg; j++) { const a = i * n + j; idx.push(a, a + 1, a + n, a + 1, a + n + 1, a + n); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
const poly = (pts: [number, number][], depth: number, bevel = 0.008) => {
  const s = new THREE.Shape(pts.map(p => new THREE.Vector2(...p)));
  return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3 });
};
const tube = (pts: V3[], r: number, seg = 48) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), seg, r, 14);

// Curved fairing panel. Rows run top to bottom: height, front x, rear x, then half-widths at front, middle, rear.
const ROWS = [[0.93, 0.6, 0.36, 0.15, 0.172, 0.17], [0.82, 0.69, 0.27, 0.125, 0.195, 0.186], [0.68, 0.63, 0.17, 0.14, 0.212, 0.196], [0.52, 0.53, 0.12, 0.14, 0.208, 0.18], [0.38, 0.46, 0, 0.125, 0.19, 0.16], [0.26, 0.39, -0.2, 0.08, 0.158, 0.125], [0.19, 0.3, -0.25, 0.02, 0.075, 0.06]];
function fairing(side: number, u0 = 0, u1 = 1, v0 = 0, v1 = 1, lift = 0) {
  const c = [0, 1, 2, 3, 4, 5].map(k => new THREE.CatmullRomCurve3(ROWS.map((r, i) => new THREE.Vector3(i, r[k], 0)))), N = 40, pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) {
    const u = u0 + (u1 - u0) * (j / N), [y, a, b, zf, zm, zr] = c.map(k => k.getPoint(v0 + (v1 - v0) * (i / N)).y);
    const z = zf * (1 - u) ** 2 + (2 * zm - (zf + zr) / 2) * 2 * u * (1 - u) + zr * u * u;
    pos.push(a + (b - a) * u, y, side * (z + lift)); uv.push(side > 0 ? 1 - j / N : j / N, 1 - i / N);
    if (i < N && j < N) { const p = i * (N + 1) + j; idx.push(...(side > 0 ? [p, p + 1, p + N + 1, p + 1, p + N + 2, p + N + 1] : [p, p + N + 1, p + 1, p + 1, p + N + 1, p + N + 2])); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
function decal() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 256; const x = c.getContext('2d')!;
  x.fillStyle = '#f5f5f2'; x.font = 'italic 700 190px Bahnschrift, Segoe UI, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('VÉLORA', 512, 134, 980);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

function Rod({ a, b, r, mat, r2 = r }: { a: V3; b: V3; r: number; r2?: number; mat: THREE.Material }) {
  const { p, q, l } = useMemo(() => {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A);
    return { p: A.clone().add(B).multiplyScalar(0.5), q: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()), l: d.length() };
  }, [a, b]);
  return <mesh position={p} quaternion={q} material={mat} castShadow><cylinderGeometry args={[r2, r, l, 20]} /></mesh>;
}
const Cyl = ({ p, r, d, mat, s = 40 }: { p: V3; r: number; d: number; mat: THREE.Material; s?: number }) =>
  <mesh position={p} rotation={[Math.PI / 2, 0, 0]} material={mat} castShadow><cylinderGeometry args={[r, r, d, s]} /></mesh>;

function useMats(color: string, rim?: string) {
  const m = useMemo(() => {
    const S = (c: string, metalness: number, roughness: number, o: THREE.MeshPhysicalMaterialParameters = {}) => o.clearcoat ? new THREE.MeshPhysicalMaterial({ color: c, metalness, roughness, ...o }) : new THREE.MeshStandardMaterial({ color: c, metalness, roughness, ...o });
    return {
      paint: S('#c1121f', 0.55, 0.28, { clearcoat: 1, clearcoatRoughness: 0.04, side: THREE.DoubleSide }),
      rim: S('#24272b', 0.8, 0.3), chrome: S('#eef0f2', 1, 0.07), leather: S('#14110f', 0, 0.6), carbon: S('#101215', 0.4, 0.38, { clearcoat: 0.8, clearcoatRoughness: 0.2, side: THREE.DoubleSide }), rubber: S('#0b0b0c', 0, 0.82),
      alloy: S('#8f959b', 1, 0.32), steel: S('#d6d9dc', 1, 0.16), dark: S('#24272b', 0.85, 0.42), gold: S('#c29a50', 0.8, 0.3),
      ti: S('#8b7f78', 1, 0.28), seat: S('#0d0d0f', 0, 0.7), glass: S('#20262c', 0, 0.05, { transparent: true, opacity: 0.4, side: THREE.DoubleSide, depthWrite: false }),
      lamp: new THREE.MeshStandardMaterial({ color: '#fff', emissive: '#e9f2ff', emissiveIntensity: 5 }), tail: new THREE.MeshStandardMaterial({ color: '#500', emissive: '#ff1020', emissiveIntensity: 3 }),
      dash: new THREE.MeshStandardMaterial({ color: '#05080c', emissive: '#4d7ea8', emissiveIntensity: 0.6 }),
      mark: new THREE.MeshStandardMaterial({ map: decal(), transparent: true, roughness: 0.35, polygonOffset: true, polygonOffsetFactor: -2 }),
      cases: S('#33373c', 0.9, 0.38), ghost: S('#9aa6b2', 0.2, 0.1, { transparent: true, opacity: 0.14, depthWrite: false }),
    };
  }, []);
  m.paint.color.set(color); m.rim.color.set(rim || '#24272b');
  return m;
}
type Mats = ReturnType<typeof useMats>;

type WheelType = 'cast' | 'wire' | 'disc';
function Wheel({ x, w, m, front, spin, type = 'cast', knob }: { x: number; w: number; m: Mats; front?: boolean; spin: number; type?: WheelType; knob?: boolean }) {
  const g = useRef<THREE.Group>(null);
  useFrame((_, dt) => { if (g.current && spin) g.current.rotation.z -= dt * spin; });
  const spokes = useMemo(() => {
    if (type === 'disc') return new THREE.LatheGeometry([[0.03, w * 0.55], [0.08, w * 0.7], [0.14, w * 0.45], [0.2, w * 0.8], [0.2, -w * 0.8], [0.14, -w * 0.45], [0.08, -w * 0.7], [0.03, -w * 0.55]].map(p => new THREE.Vector2(...(p as [number, number]))), 72).rotateX(Math.PI / 2);
    if (type === 'cast') return mergeGeometries([0, 1, 2, 3, 4].flatMap(i => [-0.13, 0.13].map(o => poly([[0.03, -0.016], [0.2, -0.009], [0.2, 0.009], [0.03, 0.016]], 0.016, 0.004).translate(0, 0, -0.008).rotateZ((i * Math.PI * 2) / 5 + o))));
    return mergeGeometries(Array.from({ length: 36 }, (_, i) => { // laced wire spokes
      const a = (i / 36) * Math.PI * 2, s = i % 2 ? 1 : -1, b = a + (i % 4 < 2 ? 0.5 : -0.5), A = new THREE.Vector3(Math.cos(b) * 0.036, Math.sin(b) * 0.036, s * w * 0.7), B = new THREE.Vector3(Math.cos(a) * 0.207, Math.sin(a) * 0.207, s * w * 0.12), d = B.clone().sub(A);
      return new THREE.CylinderGeometry(0.0019, 0.0019, d.length(), 5).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize())).translate(...A.add(B).multiplyScalar(0.5).toArray());
    }));
  }, [type, w]);
  const tyre = useMemo(() => {
    const pts: THREE.Vector2[] = [];
    for (let i = 0; i <= 24; i++) { const a = (i / 24) * Math.PI; pts.push(new THREE.Vector2(0.218 + Math.sin(a) ** 0.75 * 0.09, -Math.cos(a) * w)); }
    const t = new THREE.LatheGeometry(pts, 96).rotateX(Math.PI / 2); if (!knob) return t;
    return mergeGeometries([t.toNonIndexed(), ...Array.from({ length: 44 }, (_, i) => [-0.6, 0, 0.6].map(k => new THREE.BoxGeometry(0.02, 0.022, w * 0.42).translate(0, k ? 0.296 : 0.31, k * w).rotateZ(((i + (k ? 0.5 : 0)) / 44) * Math.PI * 2).toNonIndexed())).flat()]);
  }, [w, knob]);
  const rim = type === 'wire' ? m.alloy : type === 'disc' ? m.chrome : m.rim;
  return <group position={[x, 0.31, 0]}>
    <group ref={g}>
      <mesh geometry={tyre} material={m.rubber} castShadow />
      {[-1, 1].map(s => <mesh key={s} position={[0, 0, s * w * 0.86]} material={rim}><torusGeometry args={[0.212, 0.011, 14, 90]} /></mesh>)}
      <mesh rotation={[Math.PI / 2, 0, 0]} material={rim}><cylinderGeometry args={[0.208, 0.208, w * 1.6, 72, 1, true]} /></mesh>
      <mesh geometry={spokes} material={type === 'wire' ? m.steel : rim} castShadow />
      <Cyl p={[0, 0, 0]} r={0.038} d={w * 1.7} mat={m.alloy} />
      {(front ? (type === 'cast' ? [-1, 1] : [1]) : [-1]).map(s => <group key={s} position={[0, 0, s * (w + 0.012)]}>
        <mesh material={m.steel}><ringGeometry args={[front ? 0.105 : 0.075, front ? 0.16 : 0.11, 72]} /></mesh>
        <mesh material={m.steel} rotation={[0, Math.PI, 0]}><ringGeometry args={[front ? 0.105 : 0.075, front ? 0.16 : 0.11, 72]} /></mesh>
        <mesh material={m.gold}><torusGeometry args={[front ? 0.098 : 0.068, 0.006, 8, 40]} /></mesh>
        {Array.from({ length: 24 }, (_, i) => { const a = (i / 24) * Math.PI * 2, r = (front ? 0.132 : 0.092) + (i % 2 ? 0.01 : -0.01); return <Cyl key={i} p={[Math.cos(a) * r, Math.sin(a) * r, 0]} r={0.0045} d={0.003} mat={m.rubber} s={8} />; })}
      </group>)}
      {!front && <mesh position={[0, 0, w + 0.014]} material={m.gold}><torusGeometry args={[0.092, 0.007, 6, 44]} /></mesh>}
    </group>
    {front && (type === 'cast' ? [-1, 1] : [1]).map(s => <mesh key={s} position={[-0.125, 0.055, s * (w + 0.018)]} rotation={[0, 0, 0.42]} material={type === 'cast' ? m.gold : m.dark} castShadow><boxGeometry args={[0.05, 0.105, 0.042]} /></mesh>)}
    {!front && <mesh position={[-0.085, 0.02, -w - 0.018]} material={type === 'cast' ? m.gold : m.dark}><boxGeometry args={[0.04, 0.06, 0.03]} /></mesh>}
  </group>;
}

// Cylinder banks: tilt from vertical, cylinder positions along the crankshaft, bore scale. "flat" lays the bank sideways.
type Bank = { tilt: number; zs: number[]; bore: number; flat?: number };
const BANKS: Record<Layout, Bank[]> = {
  i4: [{ tilt: -0.42, zs: [-0.11, -0.037, 0.037, 0.11], bore: 1 }], i3: [{ tilt: -0.42, zs: [-0.08, 0, 0.08], bore: 1.05 }], p2: [{ tilt: -0.16, zs: [-0.055, 0.055], bore: 1.35 }], s1: [{ tilt: -0.1, zs: [0], bore: 1.55 }],
  v4: [{ tilt: -1, zs: [-0.05, 0.05], bore: 1.15 }, { tilt: 0.5, zs: [-0.05, 0.05], bore: 1.15 }], v2: [{ tilt: -0.4, zs: [0], bore: 1.6 }, { tilt: 0.4, zs: [0], bore: 1.6 }],
  f6: [{ tilt: 0, zs: [-0.09, 0, 0.09], bore: 1.1, flat: 1 }, { tilt: 0, zs: [-0.09, 0, 0.09], bore: 1.1, flat: -1 }], ev: [],
};
function BankMesh({ b, m, open, run, crank, tall }: { b: Bank; m: Mats; open: boolean; run: boolean; crank: boolean; tall: boolean }) {
  const pist = useRef<(THREE.Group | null)[]>([]), ck = useRef<THREE.Group>(null), cam = useRef<THREE.Group>(null), t = useRef(0);
  const ph = (i: number) => b.zs.length === 3 ? (i * Math.PI * 2) / 3 : i === 1 || i === 2 ? Math.PI : 0;
  useFrame((_, dt) => {
    if (!open) return; if (run) t.current += dt * 5;
    pist.current.forEach((p, i) => { if (p) p.position.y = 0.105 + Math.cos(t.current + ph(i)) * 0.028; });
    if (ck.current) ck.current.rotation.z = -t.current; if (cam.current) cam.current.rotation.z = -t.current / 2;
  });
  const q = useMemo(() => b.flat ? new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, b.flat, 0), new THREE.Vector3(0, 0, b.flat), new THREE.Vector3(1, 0, 0))) : new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, b.tilt)), [b]);
  const z1 = Math.max(...b.zs) + 0.04 * b.bore, r = 0.03 * b.bore, wx = 0.05 + 0.08 * b.bore, shell = open ? m.ghost : m.cases, k = tall ? 1.35 : 1;
  return <group quaternion={q} position={[b.flat ? 0 : 0.02 - b.tilt * 0.1, 0.05, 0]}>
    <mesh position={[0, 0.1 * k, 0]} material={shell} castShadow><boxGeometry args={[wx, 0.15 * k, z1 * 2]} /></mesh>
    {!open && Array.from({ length: tall ? 10 : 7 }, (_, i) => <mesh key={i} position={[0, 0.045 + i * 0.019, 0]} material={m.alloy}><boxGeometry args={[wx + (tall ? 0.035 : 0.012), 0.005, z1 * 2 + (tall ? 0.035 : 0.012)]} /></mesh>)}
    <mesh position={[0, 0.215 * k, 0]} material={open ? m.ghost : tall ? m.chrome : m.dark} castShadow><boxGeometry args={[wx + 0.025, 0.07, z1 * 2 + 0.02]} /></mesh>
    {open && <>
      {b.zs.map((z, i) => <group key={z} ref={e => { pist.current[i] = e; }} position={[0, 0.105, z]}>
        <mesh material={m.steel}><cylinderGeometry args={[r, r, 0.036, 32]} /></mesh>
        {[0.006, 0.012].map(y => <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]} material={m.rubber}><torusGeometry args={[r, 0.0012, 6, 32]} /></mesh>)}
        <mesh position={[0, -0.055, 0]} material={m.alloy}><boxGeometry args={[0.012, 0.09, 0.014]} /></mesh></group>)}
      {crank && <group ref={ck}><Cyl p={[0, 0, 0]} r={0.013} d={z1 * 2 + 0.03} mat={m.steel} />
        {b.zs.map((z, i) => <group key={z} rotation={[0, 0, ph(i)]}>{[-0.014, 0.014].map(o => <mesh key={o} position={[0, -0.008, z + o]} material={m.alloy}><boxGeometry args={[0.036, 0.07, 0.009]} /></mesh>)}</group>)}</group>}
      <group ref={cam} position={[0.035, 0.215 * k, 0]}><Cyl p={[0, 0, 0]} r={0.009} d={z1 * 2 - 0.01} mat={m.gold} />{b.zs.map((z, i) => <mesh key={z} position={[0, 0, z]} rotation={[Math.PI / 2, i * 1.57, 0]} scale={[1, 1, 1.5]} material={m.gold}><cylinderGeometry args={[0.014, 0.014, 0.012, 24]} /></mesh>)}</group></>}
  </group>;
}
function Motor({ m, open, run }: { m: Mats; open: boolean; run: boolean }) { // battery pack above, motor below
  const r = useRef<THREE.Group>(null); useFrame((_, dt) => { if (r.current && open && run) r.current.rotation.z -= dt * 6; });
  const shell = open ? m.ghost : m.cases;
  return <group position={[0.06, 0.42, 0]}><mesh position={[0.06, 0.13, 0]} material={shell} castShadow><boxGeometry args={[0.36, 0.24, 0.23]} /></mesh>
    {!open && [0.04, 0.09, 0.14, 0.19, 0.24].map(y => <mesh key={y} position={[0.06, y, 0]} material={m.alloy}><boxGeometry args={[0.37, 0.006, 0.24]} /></mesh>)}
    {open && [-0.09, 0, 0.09].flatMap(x => [0.06, 0.13, 0.2].map(y => <mesh key={x + '' + y} position={[0.06 + x, y, 0]} material={m.gold}><boxGeometry args={[0.075, 0.05, 0.19]} /></mesh>))}
    <group position={[-0.1, -0.08, 0]}><Cyl p={[0, 0, 0]} r={0.105} d={0.22} mat={shell} /><Cyl p={[0, 0, 0.115]} r={0.05} d={0.02} mat={open ? m.ghost : m.gold} />
      <group ref={r}><Cyl p={[0, 0, 0]} r={0.02} d={0.26} mat={m.steel} />{open && Array.from({ length: 9 }, (_, i) => { const a = (i / 9) * Math.PI * 2; return <Cyl key={i} p={[Math.cos(a) * 0.064, Math.sin(a) * 0.064, 0]} r={0.018} d={0.16} mat={m.gold} s={16} />; })}</group></group></group>;
}
function Engine({ m, open, run, layout, tall }: { m: Mats; open: boolean; run: boolean; layout: Layout; tall: boolean }) {
  const shell = open ? m.ghost : tall ? m.alloy : m.cases;
  const sump = useMemo(() => loft([[-0.24, 0, 0.06, 0.05], [-0.2, 0, 0.115, 0.095], [-0.05, -0.02, 0.135, 0.115], [0.1, -0.02, 0.13, 0.1], [0.16, 0, 0.08, 0.06]], 4), []);
  if (layout === 'ev') return <Motor m={m} open={open} run={run} />;
  return <group position={[0.08, 0.4, 0]}>
    <mesh geometry={sump} material={shell} castShadow />
    {BANKS[layout].map((b, i) => <BankMesh key={layout + i} b={b} m={m} open={open} run={run} crank={!i} tall={tall} />)}
    {open && [0.035, 0.065, 0.045].map((r, i) => <Cyl key={i} p={[-0.06 - i * 0.055, -i * 0.02, 0.03 * i - 0.04]} r={r} d={0.014} mat={i % 2 ? m.gold : m.steel} s={28} />)}
    {[-1, 1].map(s => <group key={s}><Cyl p={[-0.11, -0.01, s * 0.138]} r={0.075} d={0.03} mat={shell} /><Cyl p={[-0.11, -0.01, s * 0.156]} r={0.05} d={0.012} mat={open ? m.ghost : tall ? m.chrome : m.gold} />
      {Array.from({ length: 8 }, (_, i) => <Cyl key={i} p={[-0.11 + Math.cos(i * 0.785) * 0.064, -0.01 + Math.sin(i * 0.785) * 0.064, s * 0.155]} r={0.005} d={0.008} mat={m.steel} s={6} />)}
      <Cyl p={[0.06, -0.02, s * 0.132]} r={0.052} d={0.03} mat={shell} /></group>)}
  </group>;
}

// Where the rider touches each body style: grip, seat, footpeg.
export const POSE: Record<Kind, { grip: V3; seat: [number, number]; peg: V3 }> = {
  sport: { grip: [0.33, 0.92, 0.3], seat: [-0.27, 0.86], peg: [-0.29, 0.44, 0.21] }, electric: { grip: [0.33, 0.96, 0.3], seat: [-0.27, 0.86], peg: [-0.29, 0.44, 0.21] }, naked: { grip: [0.3, 1, 0.34], seat: [-0.27, 0.86], peg: [-0.24, 0.42, 0.21] },
  adventure: { grip: [0.26, 1.12, 0.38], seat: [-0.26, 0.9], peg: [-0.18, 0.4, 0.21] }, cruiser: { grip: [0.14, 1, 0.38], seat: [-0.3, 0.7], peg: [0.36, 0.34, 0.24] }, classic: { grip: [0.28, 1, 0.34], seat: [-0.27, 0.86], peg: [-0.12, 0.4, 0.21] },
  tourer: { grip: [0.18, 1.02, 0.36], seat: [-0.28, 0.77], peg: [0.02, 0.36, 0.25] }, mx: { grip: [0.32, 1.14, 0.38], seat: [-0.22, 0.95], peg: [-0.18, 0.42, 0.2] },
};
const arc = (r: number, w: number, a: number, len: number) => new THREE.LatheGeometry(Array.from({ length: 21 }, (_, i) => { const k = (i / 20) * Math.PI; return new THREE.Vector2(r + Math.sin(k) ** 0.6 * 0.03, -Math.cos(k) * w); }), 48, a, len).rotateX(Math.PI / 2);
const SHROUD: [number, number][] = [[0.47, 0.88], [0.5, 0.72], [0.34, 0.55], [0.18, 0.64], [0.08, 0.8], [0.2, 0.88]];

function shapes(kind: Kind) {
  const low = kind === 'cruiser', S = {
    tank: loft([[-0.17, 0.84, 0.05, 0.02], [-0.13, 0.84, 0.1, 0.055], [0.0, 0.87, 0.15, 0.09], [0.16, 0.9, 0.165, 0.1], [0.29, 0.9, 0.125, 0.075], [0.35, 0.89, 0.07, 0.04]], 2.5),
    seat: loft([[-0.53, 0.89, 0.06, 0.012], [-0.48, 0.872, 0.118, 0.032], [-0.32, 0.832, 0.134, 0.042], [-0.18, 0.826, 0.1, 0.044], [-0.09, 0.84, 0.07, 0.03]], 3),
    tail: loft([[-0.9, 0.96, 0.014, 0.008], [-0.84, 0.945, 0.052, 0.026], [-0.68, 0.895, 0.1, 0.055], [-0.5, 0.835, 0.128, 0.062], [-0.3, 0.785, 0.122, 0.055], [-0.1, 0.785, 0.095, 0.045], [0.02, 0.8, 0.05, 0.02]], 2.8),
  };
  if (kind === 'naked') { S.tank = loft([[-0.17, 0.85, 0.05, 0.02], [-0.12, 0.86, 0.1, 0.06], [0.02, 0.9, 0.155, 0.1], [0.18, 0.93, 0.18, 0.11], [0.32, 0.92, 0.15, 0.08], [0.4, 0.9, 0.09, 0.04]], 2.9); S.tail = loft([[-0.76, 0.96, 0.03, 0.012], [-0.68, 0.93, 0.075, 0.035], [-0.5, 0.855, 0.115, 0.05], [-0.3, 0.79, 0.12, 0.055], [-0.1, 0.785, 0.095, 0.045], [0.02, 0.8, 0.05, 0.02]], 3); }
  if (kind === 'adventure') { S.tank = loft([[-0.16, 0.88, 0.05, 0.02], [-0.1, 0.9, 0.1, 0.06], [0.04, 0.94, 0.165, 0.11], [0.2, 0.96, 0.2, 0.13], [0.34, 0.95, 0.17, 0.09], [0.42, 0.93, 0.1, 0.05]], 2.8); S.seat = loft([[-0.62, 0.95, 0.07, 0.015], [-0.56, 0.945, 0.12, 0.035], [-0.4, 0.93, 0.14, 0.045], [-0.3, 0.885, 0.14, 0.045], [-0.17, 0.87, 0.11, 0.045], [-0.08, 0.88, 0.07, 0.03]], 3); S.tail = loft([[-0.78, 0.93, 0.05, 0.012], [-0.7, 0.915, 0.09, 0.03], [-0.5, 0.87, 0.115, 0.045], [-0.3, 0.82, 0.11, 0.05], [-0.05, 0.8, 0.07, 0.03]], 3); }
  if (kind === 'classic') { S.tank = loft([[-0.12, 0.86, 0.04, 0.02], [-0.08, 0.865, 0.085, 0.055], [0.04, 0.885, 0.115, 0.08], [0.18, 0.9, 0.14, 0.088], [0.3, 0.895, 0.135, 0.078], [0.38, 0.885, 0.09, 0.05], [0.41, 0.88, 0.03, 0.02]], 2.2); S.seat = loft([[-0.68, 0.875, 0.05, 0.02], [-0.64, 0.875, 0.105, 0.042], [-0.4, 0.862, 0.128, 0.046], [-0.2, 0.855, 0.115, 0.046], [-0.09, 0.86, 0.08, 0.034]], 3.4); }
  if (low) { S.tank = loft([[-0.17, 0.77, 0.03, 0.015], [-0.1, 0.785, 0.075, 0.045], [0.04, 0.83, 0.125, 0.085], [0.18, 0.87, 0.155, 0.1], [0.3, 0.885, 0.14, 0.085], [0.38, 0.88, 0.08, 0.05], [0.41, 0.875, 0.02, 0.015]], 2.1); S.seat = loft([[-0.74, 0.715, 0.05, 0.015], [-0.68, 0.72, 0.1, 0.035], [-0.52, 0.735, 0.13, 0.055], [-0.44, 0.72, 0.16, 0.06], [-0.28, 0.69, 0.17, 0.06], [-0.16, 0.725, 0.11, 0.05], [-0.08, 0.76, 0.06, 0.025]], 2.8); }
  if (kind === 'tourer') { S.tank = loft([[-0.14, 0.82, 0.07, 0.03], [-0.08, 0.84, 0.13, 0.07], [0.06, 0.88, 0.17, 0.11], [0.2, 0.91, 0.19, 0.12], [0.34, 0.92, 0.18, 0.09], [0.42, 0.92, 0.12, 0.05]], 2.8); S.seat = loft([[-0.72, 0.88, 0.1, 0.03], [-0.62, 0.87, 0.16, 0.05], [-0.44, 0.85, 0.17, 0.055], [-0.36, 0.77, 0.17, 0.055], [-0.2, 0.745, 0.15, 0.055], [-0.08, 0.79, 0.09, 0.04]], 3); S.tail = loft([[-0.95, 0.72, 0.1, 0.05], [-0.85, 0.75, 0.16, 0.09], [-0.6, 0.76, 0.17, 0.09], [-0.3, 0.72, 0.15, 0.07], [-0.05, 0.72, 0.1, 0.04]], 3); }
  if (kind === 'mx') { S.tank = loft([[-0.08, 0.93, 0.045, 0.02], [0, 0.93, 0.08, 0.05], [0.14, 0.92, 0.1, 0.07], [0.28, 0.93, 0.09, 0.05], [0.34, 0.93, 0.05, 0.02]], 2.8); S.seat = loft([[-0.62, 0.985, 0.05, 0.015], [-0.55, 0.98, 0.075, 0.032], [-0.3, 0.955, 0.08, 0.045], [-0.05, 0.955, 0.07, 0.045], [0.12, 0.985, 0.055, 0.03], [0.2, 1, 0.03, 0.012]], 3.2); S.tail = loft([[-1, 1.02, 0.05, 0.005], [-0.92, 1.005, 0.085, 0.012], [-0.7, 0.96, 0.095, 0.022], [-0.5, 0.915, 0.085, 0.05], [-0.3, 0.86, 0.075, 0.06], [-0.1, 0.83, 0.05, 0.04]], 3); }
  return S;
}
function headers(kind: Kind, layout: Layout) {
  if (layout === 'ev') return [];
  if (layout === 'v2') return [tube([[0.24, 0.62, 0.03], [0.34, 0.56, 0.1], [0.3, 0.36, 0.17], [0.1, 0.27, 0.19], [-0.2, 0.25, 0.19]], 0.024), tube([[-0.06, 0.66, 0.04], [0.02, 0.6, 0.15], [0.02, 0.46, 0.18], [-0.1, 0.38, 0.19], [-0.2, 0.36, 0.19]], 0.024)];
  if (layout === 'f6') return [-1, 1].flatMap(s => [-0.01, 0.08, 0.17].map(x => tube([[x, 0.42, s * 0.25], [x - 0.02, 0.33, s * 0.25], [x - 0.12, 0.26, s * 0.2], [-0.28, 0.25, s * 0.19]], 0.016)));
  if (kind === 'classic') return [-1, 1].map(s => tube([[0.22, 0.6, s * 0.06], [0.31, 0.55, s * 0.09], [0.31, 0.38, s * 0.13], [0.2, 0.27, s * 0.16], [0, 0.25, s * 0.175], [-0.3, 0.26, s * 0.18]], 0.021));
  if (kind === 'mx' || kind === 'adventure') return BANKS[layout][0].zs.map(z => tube([[0.2, 0.6, z], [0.31, 0.56, z + 0.03], [0.3, 0.42, 0.13], [0.1, 0.42, 0.165], [-0.12, 0.52, 0.15], [-0.3, 0.62, 0.15]], 0.019));
  return BANKS[layout][0].zs.map(z => tube([[0.29, 0.57, z], [0.38, 0.5, z], [0.38, 0.32, z * 0.95], [0.27, 0.215, z * 0.7], [0.06, 0.2, z * 0.3 + 0.02]], 0.017));
}

export type BikeProps = { color?: string; kind?: Kind; layout?: Layout; rim?: string; bodywork?: boolean; open?: boolean; run?: boolean; spin?: number; lights?: boolean; onPart?: (id: string) => void };
export default function Bike({ color = '#c1121f', kind = 'sport', layout = 'i4', rim, bodywork = true, open = false, run = true, spin = 0, lights = true, onPart }: BikeProps) {
  const m = useMats(color, rim);
  m.lamp.emissiveIntensity = lights ? 5 : 0.05;
  const sporty = kind === 'sport' || kind === 'electric', low = kind === 'cruiser', old = low || kind === 'classic', big = kind === 'tourer', dirt = kind === 'mx' || kind === 'adventure';
  const v = useMemo(() => ({ ...shapes(kind), heads: headers(kind, layout) }), [kind, layout]);
  const g = useMemo(() => ({
    nose: loft([[0.85, 0.815, 0.012, 0.012], [0.82, 0.832, 0.05, 0.04], [0.74, 0.865, 0.1, 0.078], [0.62, 0.9, 0.142, 0.1], [0.5, 0.92, 0.162, 0.095], [0.4, 0.915, 0.168, 0.06]], 2.3),
    screen: loft([[0.72, 0.955, 0.03, 0.008], [0.62, 1.0, 0.1, 0.045], [0.5, 1.055, 0.125, 0.06], [0.42, 1.09, 0.115, 0.055]], 2.2),
    sides: [-1, 1].map(s => ({ s, panel: fairing(s), mark: fairing(s, 0.12, 0.9, 0.42, 0.56, 0.002), vent: fairing(s, 0.62, 0.93, 0.18, 0.36, 0.0015), low: fairing(s, 0, 1, 0.78, 1, 0.0015) })),
    belly: loft([[0.42, 0.27, 0.05, 0.03], [0.34, 0.235, 0.14, 0.06], [0.1, 0.205, 0.15, 0.05], [-0.16, 0.2, 0.11, 0.035], [-0.24, 0.205, 0.05, 0.015]], 3),
    frame: poly([[0.44, 0.88], [0.36, 0.76], [0.05, 0.62], [-0.16, 0.36], [-0.25, 0.37], [-0.2, 0.62], [0.02, 0.74], [0.36, 0.9]], 0.022),
    arm: poly([[-0.17, 0.46], [-0.45, 0.44], [-0.73, 0.35], [-0.76, 0.29], [-0.66, 0.28], [-0.42, 0.33], [-0.17, 0.38]], 0.026),
    sub: poly([[-0.12, 0.7], [-0.6, 0.87], [-0.62, 0.84], [-0.18, 0.62]], 0.014),
    pipe: tube([[0.08, 0.2, 0.02], [-0.14, 0.215, 0.05], [-0.3, 0.26, 0.13], [-0.4, 0.34, 0.165]], 0.028),
    spring: new THREE.TubeGeometry(new (class extends THREE.Curve<THREE.Vector3> { getPoint(t: number) { return new THREE.Vector3(Math.cos(t * 44) * 0.034, t * 0.17, Math.sin(t * 44) * 0.034); } })(), 200, 0.0055, 8),
    chain: tube([[-0.7, 0.405, 0.1], [-0.45, 0.42, 0.1], [-0.17, 0.42, 0.1], [-0.14, 0.38, 0.1], [-0.18, 0.355, 0.1], [-0.45, 0.25, 0.1], [-0.7, 0.216, 0.1]], 0.006, 80),
    fender: arc(0.305, 0.07, 2.65, 1.5), fendF: arc(0.315, 0.085, 2.25, 2.1), fendR: arc(0.325, 0.115, 2.5, 2.35),
    cradle: [-1, 1].map(s => tube([[0.42, 0.84, s * 0.03], [0.34, 0.6, s * 0.1], [0.28, 0.28, s * 0.12], [0.1, 0.24, s * 0.12], [-0.18, 0.26, s * 0.12], [-0.24, 0.5, s * 0.115], [-0.22, 0.74, s * 0.09], [-0.05, 0.79, s * 0.05], [0.42, 0.86, s * 0.03]], 0.014, 90)),
    rails: [-1, 1].map(s => tube([[-0.15, 0.74, s * 0.09], [-0.45, 0.79, s * 0.095], [-0.72, 0.82, s * 0.09]], 0.012)),
    shroud: poly(SHROUD, 0.012, 0.01), panel: poly([[-0.05, 0.76], [0, 0.6], [-0.18, 0.54], [-0.27, 0.66], [-0.24, 0.77]], 0.014, 0.01), plate: poly([[-0.1, 0.84], [-0.12, 0.66], [-0.5, 0.74], [-0.66, 0.9], [-0.4, 0.88]], 0.008),
    beak: loft([[1.0, 0.8, 0.02, 0.006], [0.9, 0.83, 0.06, 0.014], [0.72, 0.87, 0.085, 0.025], [0.55, 0.9, 0.11, 0.05], [0.44, 0.91, 0.12, 0.05]], 2.6), mudF: loft([[1.06, 0.84, 0.035, 0.004], [0.95, 0.875, 0.07, 0.01], [0.7, 0.88, 0.07, 0.014], [0.5, 0.83, 0.055, 0.01], [0.38, 0.76, 0.05, 0.006]], 3),
    mask: loft([[0.71, 0.82, 0.02, 0.02], [0.69, 0.84, 0.075, 0.06], [0.6, 0.88, 0.1, 0.085], [0.5, 0.91, 0.09, 0.06], [0.45, 0.92, 0.05, 0.03]], 2.8), tallScreen: loft([[0.66, 0.96, 0.05, 0.006], [0.59, 1.08, 0.13, 0.03], [0.52, 1.22, 0.14, 0.03], [0.48, 1.31, 0.1, 0.012]], 2.4),
    cowl: loft([[0.86, 0.76, 0.05, 0.03], [0.82, 0.79, 0.16, 0.1], [0.7, 0.84, 0.24, 0.16], [0.56, 0.88, 0.27, 0.17], [0.44, 0.9, 0.27, 0.12], [0.4, 0.9, 0.25, 0.08]], 2.8), lowers: [-1, 1].map(s => loft([[0.5, 0.62, 0.03, 0.12], [0.42, 0.6, 0.055, 0.2], [0.3, 0.6, 0.05, 0.19], [0.18, 0.66, 0.02, 0.1]], 3).translate(0, 0, s * 0.215)),
    bag: loft([[-1.0, 0.58, 0.04, 0.06], [-0.94, 0.58, 0.085, 0.13], [-0.7, 0.59, 0.095, 0.15], [-0.48, 0.6, 0.085, 0.13], [-0.42, 0.61, 0.03, 0.06]], 3.6), trunk: loft([[-1.04, 1.0, 0.14, 0.05], [-0.98, 1.0, 0.23, 0.11], [-0.82, 1.0, 0.245, 0.125], [-0.66, 1.0, 0.22, 0.1], [-0.62, 1.0, 0.16, 0.06]], 3.6),
  }), []);
  const { grip } = POSE[kind];
  const bar = useMemo(() => { const [x, y, z] = grip; return tube([[x, y, -z], [x + 0.05, y + 0.01, -z * 0.55], [0.41, y - 0.03, -0.06], [0.41, y - 0.03, 0.06], [x + 0.05, y + 0.01, z * 0.55], [x, y, z]], 0.0125, 60); }, [grip]);
  const P = (id: string) => onPart ? { onClick: (e: ThreeEvent<MouseEvent>) => { if (e.delta < 5) { e.stopPropagation(); onPart(id); } } } : {};
  const front: V3 = [0.7, 0.31, 0], rear: V3 = [-0.7, 0.31, 0], wt: WheelType = low ? 'disc' : kind === 'classic' || dirt ? 'wire' : 'cast', pipeMat = old || big ? m.chrome : m.ti;
  const lamp = (x: number, y: number, r: number) => <group {...P('headlight')}><mesh position={[x - 0.05, y, 0]} rotation={[0, 0, Math.PI / 2]} material={old ? m.chrome : m.dark} castShadow><cylinderGeometry args={[r * 0.8, r * 1.08, 0.11, 40]} /></mesh><mesh position={[x + 0.007, y, 0]} rotation={[0, 0, Math.PI / 2]} material={m.lamp}><cylinderGeometry args={[r * 0.94, r * 0.94, 0.008, 40]} /></mesh></group>;
  const silencer = (a: V3, b: V3, r: number, mat = pipeMat) => <><Rod a={a} b={b} r={r * 0.82} r2={r} mat={mat} /><Rod a={b} b={[b[0] - 0.02, b[1] + (b[1] - a[1]) * 0.06, b[2]]} r={r * 0.6} mat={m.rubber} /></>;
  return <group>
    <group {...P('wheels')}><Wheel key={'f' + kind} x={front[0]} w={low ? 0.075 : dirt ? 0.045 : 0.056} m={m} front spin={spin} type={wt} knob={dirt} /><Wheel key={'r' + kind} x={rear[0]} w={low ? 0.1 : big ? 0.09 : old || dirt ? 0.062 : 0.085} m={m} spin={spin} type={wt} knob={dirt} /></group>
    <group {...P('forks')}>{[-1, 1].map(s => <group key={s}>
      <Rod a={[0.7, 0.31, s * 0.105]} b={[0.585, 0.57, s * 0.105]} r={old ? 0.03 : 0.021} mat={old ? m.chrome : m.steel} /><Rod a={[0.6, 0.535, s * 0.105]} b={[0.425, 0.93, s * 0.105]} r={low ? 0.036 : old ? 0.022 : 0.028} mat={old ? m.chrome : m.gold} />
      <mesh position={[0.695, 0.32, s * 0.105]} material={m.dark}><boxGeometry args={[0.06, 0.08, 0.04]} /></mesh></group>)}
      {[[0.51, 0.74], [0.44, 0.9]].map(([x, y]) => <mesh key={x} position={[x, y, 0]} rotation={[0, 0, -0.41]} material={m.dark} castShadow><boxGeometry args={[0.075, 0.026, 0.28]} /></mesh>)}
      <Cyl p={[0.7, 0.31, 0]} r={0.013} d={0.26} mat={m.steel} /></group>
    {kind === 'mx' ? <mesh geometry={g.mudF} material={m.paint} castShadow /> : <mesh geometry={low || big || old ? g.fendF : g.fender} material={low || big ? m.paint : old ? m.chrome : m.carbon} position={front} castShadow />}
    {(low || big || old) && <mesh geometry={g.fendR} material={old && !low ? m.chrome : m.paint} position={rear} castShadow />}
    {[-1, 1].map((s, i) => <group key={s}>
      {old ? <><mesh geometry={g.cradle[i]} material={open ? m.ghost : m.dark} castShadow />{!low && <mesh geometry={g.rails[i]} material={m.dark} />}</> : <><mesh geometry={g.frame} material={open ? m.ghost : m.alloy} position={[0, 0, s * 0.125 - 0.011]} castShadow /><mesh geometry={g.sub} material={m.dark} position={[0, 0, s * 0.075 - 0.007]} /></>}
      <mesh geometry={g.arm} material={old ? m.dark : m.alloy} position={[0, 0, s * 0.125 - 0.013]} castShadow />
      <Rod a={[POSE[kind].peg[0], POSE[kind].peg[1], s * 0.13]} b={[POSE[kind].peg[0], POSE[kind].peg[1], s * 0.25]} r={0.011} mat={m.alloy} />
    </group>)}
    <mesh position={[-0.33, 0.4, 0]} material={m.alloy}><boxGeometry args={[0.12, 0.06, 0.25]} /></mesh><Cyl p={[-0.7, 0.31, 0]} r={0.014} d={0.32} mat={m.steel} />
    <mesh geometry={g.chain} material={m.gold} />
    <group {...P('shock')}>{(kind === 'classic' ? [-0.135, 0.135] : [0]).map(z => <group key={z} position={kind === 'classic' ? [-0.62, 0.42, z] : [-0.27, 0.44, 0]} rotation={[0, 0, kind === 'classic' ? -0.32 : -0.42]}><mesh geometry={g.spring} material={old ? m.chrome : m.gold} position={[0, 0.06, 0]} scale={kind === 'classic' ? [0.8, 1.35, 0.8] : 1} /><Rod a={[0, 0, 0]} b={kind === 'classic' ? [0, 0.38, 0] : [0, 0.24, 0]} r={0.016} mat={m.steel} /></group>)}</group>
    <group {...P('engine')}><Engine m={m} open={open} run={run} layout={layout} tall={old} /></group>
    {!old && kind !== 'mx' && <mesh position={[0.42, 0.56, 0]} rotation={[0, 0, 0.18]} material={m.dark} visible={!open}><boxGeometry args={[0.03, 0.27, 0.27]} /></mesh>}
    {kind !== 'electric' && <group {...P('exhaust')}>{v.heads.map((h, i) => <mesh key={i} geometry={h} material={pipeMat} castShadow />)}
      {(sporty || kind === 'naked') && <mesh geometry={g.pipe} material={m.ti} castShadow />}
      {sporty && <><Rod a={[-0.38, 0.325, 0.168]} b={[-0.66, 0.5, 0.185]} r={0.045} r2={0.056} mat={m.ti} /><Rod a={[-0.655, 0.497, 0.185]} b={[-0.69, 0.519, 0.187]} r={0.057} r2={0.046} mat={m.carbon} /><Rod a={[-0.68, 0.512, 0.187]} b={[-0.7, 0.525, 0.188]} r={0.03} mat={m.rubber} /></>}
      {kind === 'naked' && silencer([-0.3, 0.28, 0.15], [-0.54, 0.4, 0.19], 0.055, m.carbon)}
      {dirt && silencer([-0.28, 0.61, 0.15], kind === 'mx' ? [-0.66, 0.83, 0.13] : [-0.72, 0.76, 0.17], kind === 'mx' ? 0.045 : 0.062, m.alloy)}
      {kind === 'classic' && [-1, 1].map(s => <group key={s}>{silencer([-0.28, 0.26, s * 0.18], [-0.86, 0.3, s * 0.185], 0.04)}</group>)}
      {low && [0.25, 0.36].map(y => <group key={y}>{silencer([-0.18, y, 0.19], [-0.92, y + 0.03, 0.19], 0.043)}</group>)}
      {big && [-1, 1].map(s => <group key={s}>{silencer([-0.26, 0.25, s * 0.19], [-0.95, 0.29, s * 0.21], 0.05)}</group>)}</group>}
    <mesh {...P('tank')} geometry={v.tank} material={m.paint} castShadow />
    {kind !== 'electric' && kind !== 'mx' && <mesh position={[0.15, kind === 'adventure' ? 1.085 : kind === 'naked' || big ? 1.035 : low ? 0.965 : old ? 0.985 : 1.003, 0]} rotation={[0, 0, 0.04]} material={old ? m.chrome : m.steel}><cylinderGeometry args={[0.036, 0.036, 0.012, 40]} /></mesh>}
    <mesh {...P('seat')} geometry={v.seat} material={old ? m.leather : m.seat} castShadow />
    <group {...P('tail')}>{!old && <mesh geometry={v.tail} material={kind === 'adventure' ? m.dark : m.paint} castShadow />}
      {kind !== 'mx' && <mesh position={old ? [-0.985, 0.55, 0] : big ? [-0.955, 0.72, 0] : kind === 'naked' ? [-0.755, 0.95, 0] : kind === 'adventure' ? [-0.785, 0.925, 0] : [-0.875, 0.95, 0]} material={m.tail}><boxGeometry args={old ? [0.05, 0.05, 0.07] : big ? [0.02, 0.05, 0.16] : [0.02, 0.014, 0.075]} /></mesh>}</group>
    <group {...P('bars')}>{sporty ? [-1, 1].map(s => <group key={s}><Rod a={[0.42, 0.915, s * 0.12]} b={[0.32, 0.9, s * 0.33]} r={0.012} mat={m.alloy} /><Rod a={[0.375, 0.908, s * 0.215]} b={[0.32, 0.9, s * 0.335]} r={0.018} mat={m.rubber} /><Rod a={[0.44, 0.912, s * 0.17]} b={[0.38, 0.895, s * 0.33]} r={0.005} mat={m.steel} /></group>)
      : <><mesh geometry={bar} material={old ? m.chrome : m.dark} castShadow />{[-1, 1].map(s => <group key={s}><Rod a={[0.42, 0.91, s * 0.05]} b={[0.41, grip[1] - 0.03, s * 0.05]} r={0.014} mat={old ? m.chrome : m.dark} /><Rod a={[grip[0] + 0.028, grip[1] + 0.006, s * (grip[2] - 0.12)]} b={[grip[0] - 0.002, grip[1], s * (grip[2] + 0.005)]} r={0.019} mat={m.rubber} /><Rod a={[grip[0] + 0.09, grip[1], s * (grip[2] - 0.14)]} b={[grip[0] + 0.06, grip[1] - 0.012, s * grip[2]]} r={0.005} mat={m.steel} />
        {dirt && bodywork && <mesh position={[grip[0] + 0.085, grip[1], s * (grip[2] - 0.03)]} rotation={[0, -s * 0.25, 0]} material={m.carbon}><boxGeometry args={[0.012, 0.075, 0.17]} /></mesh>}</group>)}</>}</group>
    {kind !== 'mx' && (old ? <group {...P('dash')}><mesh position={[0.45, 0.985, 0]} rotation={[0, 0, 0.5]} material={m.chrome}><cylinderGeometry args={[0.05, 0.045, 0.04, 40]} /></mesh><mesh position={[0.44, 1.005, 0]} rotation={[0, 0, 0.5]} material={m.dash}><cylinderGeometry args={[0.043, 0.043, 0.006, 40]} /></mesh></group>
      : <mesh {...P('dash')} position={[0.475, kind === 'adventure' ? 1.08 : big ? 1.02 : kind === 'naked' ? 1.0 : 0.985, 0]} rotation={[0, -Math.PI / 2, 0]} material={m.dash}><boxGeometry args={[big ? 0.26 : 0.13, kind === 'adventure' || big ? 0.1 : 0.075, 0.012]} /></mesh>)}
    {sporty && (bodywork ? <>
      <group {...P('headlight')}><mesh geometry={g.nose} material={m.paint} castShadow />{[-1, 1].map(s => <mesh key={s} position={[0.782, 0.856, s * 0.066]} rotation={[s * 0.25, -s * 0.95, 0]} material={m.lamp}><boxGeometry args={[0.014, 0.018, 0.09]} /></mesh>)}
        <mesh position={[0.835, 0.818, 0]} material={m.rubber}><boxGeometry args={[0.02, 0.02, 0.05]} /></mesh></group>
      <mesh geometry={g.screen} material={m.glass} />
      {g.sides.map(x => <group key={x.s}><mesh geometry={x.panel} material={m.paint} castShadow receiveShadow /><mesh geometry={x.vent} material={m.carbon} /><mesh geometry={x.low} material={m.carbon} /><mesh geometry={x.mark} material={m.mark} /></group>)}
      <mesh geometry={g.belly} material={m.carbon} castShadow />
    </> : lamp(0.655, 0.85, 0.075))}
    {kind === 'naked' && <group {...P('headlight')}><mesh geometry={g.mask} material={m.carbon} castShadow />{[-1, 1].map(s => <mesh key={s} position={[0.7, 0.855, s * 0.042]} rotation={[0, -s * 0.35, s * 0.3]} material={m.lamp}><boxGeometry args={[0.014, 0.026, 0.055]} /></mesh>)}</group>}
    {old && lamp(0.64, 0.88, low ? 0.1 : 0.088)}
    {(kind === 'naked' || dirt) && bodywork && [-1, 1].map(s => <mesh key={s} geometry={g.shroud} material={m.paint} position={[0, kind === 'mx' ? 0.03 : kind === 'adventure' ? 0.05 : 0, s * (kind === 'mx' ? 0.135 : 0.18) - 0.006]} rotation={[0, s * 0.12, 0]} castShadow />)}
    {kind === 'naked' && bodywork && <mesh geometry={g.belly} material={m.carbon} castShadow />}
    {kind === 'adventure' && <><group {...P('headlight')}><mesh geometry={g.mask} material={m.carbon} position={[0.02, 0.04, 0]} scale={[1, 1, 1.25]} castShadow />{[-1, 1].map(s => <mesh key={s} position={[0.72, 0.9, s * 0.05]} rotation={[0, -s * 0.3, 0]} material={m.lamp}><cylinderGeometry args={[0.032, 0.032, 0.02, 30]} /></mesh>)}</group>
      {bodywork && <><mesh geometry={g.beak} material={m.paint} castShadow /><mesh geometry={g.tallScreen} material={m.glass} />{[-1, 1].map(s => <group key={s}><mesh position={[-0.68, 0.62, s * 0.29]} material={m.alloy} castShadow><boxGeometry args={[0.38, 0.3, 0.16]} /></mesh><mesh position={[-0.68, 0.775, s * 0.29]} material={m.dark}><boxGeometry args={[0.39, 0.025, 0.17]} /></mesh></group>)}</>}
      <mesh position={[0.1, 0.27, 0]} material={m.alloy}><boxGeometry args={[0.44, 0.03, 0.26]} /></mesh></>}
    {kind === 'mx' && bodywork && <><mesh position={[0.6, 0.94, 0]} rotation={[0, 0, 0.35]} material={m.paint} castShadow><boxGeometry args={[0.014, 0.2, 0.18]} /></mesh>{[-1, 1].map(s => <mesh key={s} geometry={g.plate} material={m.paint} position={[0, 0.03, s * 0.095 - 0.004]} castShadow />)}</>}
    {kind === 'classic' && bodywork && [-1, 1].map(s => <mesh key={s} geometry={g.panel} material={m.paint} position={[0, 0, s * 0.12 - 0.007]} castShadow />)}
    {big && <><group {...P('headlight')}>{bodywork && <mesh geometry={g.cowl} material={m.paint} castShadow />}{[-1, 1].map(s => <mesh key={s} position={[bodywork ? 0.815 : 0.68, 0.81, s * 0.1]} rotation={[0, -s * 0.55, s * 0.2]} material={m.lamp}><boxGeometry args={[0.03, 0.035, 0.12]} /></mesh>)}</group>
      {bodywork && <><mesh geometry={g.tallScreen} material={m.glass} scale={[1, 1, 1.5]} />{g.lowers.map((x, i) => <mesh key={i} geometry={x} material={m.paint} castShadow />)}{[-1, 1].map(s => <mesh key={s} geometry={g.bag} material={m.paint} position={[0, 0, s * 0.26]} castShadow />)}<mesh geometry={g.trunk} material={m.paint} castShadow /><mesh position={[-0.61, 1.0, 0]} rotation={[0, 0, 0.15]} material={m.seat}><boxGeometry args={[0.05, 0.2, 0.32]} /></mesh></>}</>}
    {kind !== 'mx' && bodywork && <group {...P('mirrors')}>{[-1, 1].map(s => sporty || big ? <group key={s}><Rod a={[0.6, 0.96, s * 0.15]} b={[0.56, 1.06, s * 0.3]} r={0.007} mat={m.dark} /><mesh position={[0.55, 1.075, s * 0.335]} scale={[0.3, 0.55, 1]} material={big ? m.paint : m.carbon}><sphereGeometry args={[0.065, 24, 16]} /></mesh></group>
      : <group key={s}><Rod a={[grip[0] + 0.05, grip[1], s * grip[2] * 0.6]} b={[grip[0] + 0.08, grip[1] + 0.13, s * grip[2] * 0.85]} r={0.006} mat={old ? m.chrome : m.dark} /><mesh position={[grip[0] + 0.08, grip[1] + 0.15, s * grip[2] * 0.88]} scale={[0.25, 0.7, 1]} material={old ? m.chrome : m.dark}><sphereGeometry args={[0.055, 24, 16]} /></mesh></group>)}</group>}
  </group>;
}