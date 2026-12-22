'use client';
import { Component, Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Html, Lightformer, OrbitControls, PerformanceMonitor, useGLTF } from '@react-three/drei';
import gsap from 'gsap';
import Bike, { POSE, type BikeProps } from './Bike';
import LiveBike, { type Stand } from './RealBike';
import { lookFor, type Kind } from '@/lib/looks';

type V3 = [number, number, number];
class Guard extends Component<{ children: ReactNode; fallback: ReactNode }, { bad: boolean }> {
  state = { bad: false }; static getDerivedStateFromError() { return { bad: true }; }
  render() { return this.state.bad ? this.props.fallback : this.props.children; }
}
const Fallback = () => <div className="grid h-full place-items-center p-8 text-center text-titanium">This device cannot show the 3D view. The specifications and photographs on this site still work.</div>;

let webgl: boolean | null = null; // asked once per visit
export function Stage({ children, camera = [2.2, 1.2, 2.6], fov = 35, className = '', fallback = <Fallback />, poster }: { poster?: string; children: ReactNode; camera?: V3; fov?: number; className?: string; fallback?: ReactNode }) {
  const [gl, setGl] = useState<boolean | null>(null);
  useEffect(() => { if (webgl !== null) { setGl(webgl); return; } try { const x = document.createElement('canvas').getContext('webgl2'); setGl(webgl = !!x); x?.getExtension('WEBGL_lose_context')?.loseContext(); } catch { setGl(webgl = false); } }, []);
  const box = useRef<HTMLDivElement>(null), [seen, setSeen] = useState(false), [keep, setKeep] = useState(false), [dpr, setDpr] = useState(1.5), [warm, setWarm] = useState(false), [scrolled, setScrolled] = useState(false), [lost, setLost] = useState(0);
  useEffect(() => { const o = new IntersectionObserver(e => { setScrolled(scrollY > 0); setSeen(e[0].isIntersecting); }, { rootMargin: '120px' }); if (box.current) o.observe(box.current); return () => o.disconnect(); }, []);
  useEffect(() => { if (!seen) { const t = setTimeout(() => setKeep(false), 40000); return () => clearTimeout(t); }
    let t = setTimeout(() => setKeep(true), scrolled ? 260 : 0); const wait = () => { clearTimeout(t); t = setTimeout(() => setKeep(true), 260); }; // a 3D view opens only once the page has stopped scrolling
    addEventListener('scroll', wait, { passive: true }); return () => { clearTimeout(t); removeEventListener('scroll', wait); }; }, [seen, scrolled]); // off screen: pause at once, free the memory later
  return <div ref={box} className={'relative h-full w-full ' + className}>{gl !== false && !warm && <div className="absolute inset-0 z-10 grid place-items-center bg-[#0b0d11]">{poster ? <img src={poster} alt="" className="max-h-[60%] max-w-[70%] object-contain" /> : <span className="loader" />}</div>}{gl === null || (gl && !keep) ? null : !gl || lost > 2 ? fallback : <Guard fallback={fallback}>
    <Canvas key={lost} shadows="percentage" frameloop={seen && warm ? 'always' : 'never'} dpr={Math.min(dpr, typeof devicePixelRatio === 'number' ? devicePixelRatio : 1)} onCreated={({ gl }) => { gl.debug.checkShaderErrors = false; const c = gl.domElement; c.addEventListener('webglcontextlost', () => setTimeout(() => { if (c.isConnected) setLost(n => n + 1); }, 400), { once: true }); }} camera={{ position: camera, fov, near: 0.05, far: 60 }} gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping }}>
      <PerformanceMonitor ms={400} iterations={8} bounds={() => [46, 200]} onDecline={() => setDpr(d => Math.max(1, d - 0.25))} />
      <Suspense fallback={<Html center><span className="loader" /></Html>}>{children}<Warm done={setWarm} /></Suspense>
    </Canvas></Guard>}</div>;
}
function Warm({ done }: { done: (v: boolean) => void }) { // materials are prepared in the background, so a 3D view never freezes the page when it appears
  const { gl, scene, camera } = useThree();
  useEffect(() => { let on = true; const ok = () => { if (on) { on = false; done(true); } }, t = setTimeout(ok, 6000); gl.compileAsync(scene, camera).then(ok, ok); return () => { on = false; clearTimeout(t); done(false); }; }, [gl, scene, camera, done]); return null;
}
export function Studio({ k = 1, shadow = true, spots = true }: { k?: number; shadow?: boolean; spots?: boolean }) {
  return <>
    <ambientLight intensity={0.15 * k} />
    {spots && <><spotLight position={[2.5, 5, 3]} angle={0.5} penumbra={0.8} intensity={70 * k} castShadow={shadow} shadow-mapSize={[1024, 1024]} shadow-bias={-0.0004} />
    <spotLight position={[-3, 4, -3]} angle={0.6} penumbra={1} intensity={45 * k} color="#dfe8f5" /></>}
    <Environment resolution={128} frames={1} environmentIntensity={1.35}>
      <color attach="background" args={['#1b2026']} />
      <Lightformer intensity={6} position={[0, 4, 0]} rotation-x={Math.PI / 2} scale={[8, 1.6, 1]} /><Lightformer intensity={2.5} position={[0, 4, 2]} rotation-x={Math.PI / 2} scale={[7, 0.4, 1]} />
      <Lightformer intensity={4} position={[-5, 1.8, 1]} rotation-y={Math.PI / 2} scale={[6, 1.4, 1]} /><Lightformer intensity={4} position={[5, 1.8, -1]} rotation-y={-Math.PI / 2} scale={[6, 1.4, 1]} />
      <Lightformer intensity={3.4} position={[0, 2.2, 6]} rotation-y={Math.PI} scale={[9, 1.5, 1]} /><Lightformer intensity={1} color="#d9b878" position={[0, 1, -6]} scale={[6, 0.5, 1]} />
    </Environment></>;
}
const PlainFloor = ({ size = 30 }: { size?: number }) => <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[size, size]} /><meshLambertMaterial color="#23282f" /></mesh>; // the photographs carry their own reflection

/* ---------- cinematic entrance ---------- */
export function LogoMark({ color = '#c4c8cc' }: { color?: string }) {
  const geo = useMemo(() => {
    const mk = (p: number[][]) => new THREE.ExtrudeGeometry(new THREE.Shape(p.map(([x, y]) => new THREE.Vector2(x, y))), { depth: 0.07, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.015, bevelSegments: 4 });
    return [mk([[-0.5, 0.4], [-0.32, 0.4], [0.02, -0.22], [-0.06, -0.4]]), mk([[0.5, 0.4], [0.28, 0.4], [0.0, -0.1], [0.09, -0.3]])];
  }, []);
  return <group>{geo.map((g, i) => <mesh key={i} geometry={g}><meshPhysicalMaterial color={i ? '#c1121f' : color} metalness={1} roughness={0.2} clearcoat={1} /></mesh>)}</group>;
}
function Door({ side, r }: { side: number; r: (g: THREE.Group | null) => void }) {
  const steel = <meshStandardMaterial color="#b9bec4" metalness={1} roughness={0.25} />;
  return <group ref={r} position={[side * 1.55, 0, 0]}><group position={[-side * 0.775, 1.5, 0]}>
    <mesh><boxGeometry args={[1.5, 2.94, 0.03]} /><meshStandardMaterial color="#9fb4c4" transparent opacity={0.18} roughness={0.05} metalness={0.3} depthWrite={false} /></mesh>
    {[-1, 1].map(s => <group key={s}><mesh position={[s * 0.755, 0, 0]}><boxGeometry args={[0.04, 3, 0.07]} />{steel}</mesh><mesh position={[0, s * 1.48, 0]}><boxGeometry args={[1.54, 0.05, 0.07]} />{steel}</mesh></group>)}
    <mesh position={[-side * 0.66, 0, 0.08]}><cylinderGeometry args={[0.016, 0.016, 1.1, 20]} />{steel}</mesh>
  </group></group>;
}
type Intro = { play: boolean; onDone: () => void; onLogo: (v: boolean) => void; stand: Stand };
function Entrance({ play, onDone, onLogo, stand }: Intro) {
  const { camera, pointer, size, scene, gl } = useThree();
  const L = useRef<THREE.Group>(null), R = useRef<THREE.Group>(null), logo = useRef<THREE.Group>(null);
  const key = useRef<THREE.SpotLight>(null), rim = useRef<THREE.SpotLight>(null), head = useRef<THREE.SpotLight>(null), wash = useRef<THREE.PointLight>(null);
  const live = useRef(!play), shine = useRef({ v: play ? 0 : 1 });
  const env = useRef({ v: play ? 0.02 : 1.35 }), s = useRef({ x: 0, y: 1.5, z: 9, tx: 0, ty: 1.3 });
  const target = useMemo(() => new THREE.Object3D(), []);
  const cb = useRef({ onDone, onLogo }); cb.current = { onDone, onLogo };
  useEffect(() => {
    const c = s.current, far = size.width < 768 ? 6.2 : 4.1, end = { x: 1.3, y: 1.05, z: far - 3.2, tx: size.width < 768 ? 0 : -0.55, ty: size.width < 768 ? 0.1 : 0.6 };
    live.current = !play; shine.current.v = play ? 0 : 1;
    if (!play) {
      Object.assign(c, end); L.current!.rotation.y = 1.75; R.current!.rotation.y = -1.75; env.current.v = 1.35; key.current!.intensity = 150; rim.current!.intensity = 110; head.current!.intensity = 45; wash.current!.intensity = 6; logo.current!.visible = false; return;
    }
    env.current.v = 0.02; Object.assign(c, { x: 0, y: 1.5, z: 9, tx: 0, ty: 1.3 }); logo.current!.visible = true;
    [key, rim, head, wash].forEach(l => { l.current!.intensity = 0; }); L.current!.rotation.y = R.current!.rotation.y = 0;
    const t = gsap.timeline({ paused: true, onComplete: () => { live.current = true; cb.current.onDone(); } });
    t.fromTo(logo.current!.scale, { x: 0.001, y: 0.001, z: 0.001 }, { x: 1, y: 1, z: 1, duration: 1.6, ease: 'power3.out' }, 0.3)
      .fromTo(logo.current!.rotation, { y: -2.6 }, { y: 0, duration: 2, ease: 'power3.out' }, 0.3)
      .to(wash.current, { intensity: 9, duration: 1.6 }, 0.2).call(() => cb.current.onLogo(true), [], 1).to(c, { z: 7.4, duration: 3, ease: 'sine.inOut' }, 0.3)
      .call(() => cb.current.onLogo(false), [], 3).to(logo.current!.position, { y: 3.6, duration: 1, ease: 'power2.in' }, 3)
      .to(L.current!.rotation, { y: 1.75, duration: 2.6, ease: 'power2.inOut' }, 3.4).to(R.current!.rotation, { y: -1.75, duration: 2.6, ease: 'power2.inOut' }, 3.4)
      .to(env.current, { v: 0.45, duration: 2.4 }, 0.4).to(env.current, { v: 1.35, duration: 2.6 }, 5).to(rim.current, { intensity: 110, duration: 2 }, 4).to(shine.current, { v: 1, duration: 1.8, ease: 'power2.in' }, 4.6)
      .to(head.current, { intensity: 260, duration: 0.12, yoyo: true, repeat: 3 }, 5.4).to(head.current, { intensity: 45, duration: 1.4 }, 6)
      .to(key.current, { intensity: 150, duration: 2 }, 5.8).to(c, { z: 1.6, y: 1.1, ty: 0.7, duration: 3.2, ease: 'power2.inOut' }, 4.4).to(c, { ...end, duration: 2.2, ease: 'power2.inOut' }, 7.2);
    let dead = false; const go = () => { if (!dead) t.play(); }; // prepare every material first, so the doors open without a stutter
    const wait = setTimeout(go, 3500); gl.compileAsync(scene, camera).then(() => requestAnimationFrame(() => requestAnimationFrame(go)), go);
    return () => { dead = true; clearTimeout(wait); t.kill(); };
  }, [play]); // eslint-disable-line react-hooks/exhaustive-deps
  useFrame((_, dt) => {
    scene.environmentIntensity = env.current.v; const c = s.current, p = live.current ? 1 : 0;
    camera.position.lerp(new THREE.Vector3(c.x + pointer.x * 0.45 * p, c.y - pointer.y * 0.2 * p, c.z), Math.min(1, dt * 5));
    camera.lookAt(c.tx, c.ty, camera.position.z > 3.5 ? 0 : -3.2);
  });
  return <>
    <color attach="background" args={['#080A0D']} /><fog attach="fog" args={['#080A0D', 7, 17]} />
    <Studio k={0.02} spots={false} /><PlainFloor />
    <pointLight ref={wash} position={[0, 2.6, 2.4]} color="#cfd8e2" /><spotLight ref={key} position={[1.5, 4.4, -0.8]} angle={0.6} penumbra={0.9} target={target} />
    <spotLight ref={rim} position={[-2.6, 3.6, -5.6]} angle={0.7} penumbra={1} color="#e7d3a6" target={target} /><primitive object={target} position={[0, 0.5, -3.2]} />
    <spotLight ref={head} position={[-1.8, 3.4, -1]} angle={0.5} penumbra={0.8} color="#eaf2ff" target={target} /><LiveBike stand={stand} at={[0, 0.06, -3.2]} light={shine} />
    <Hall z={-7} />
    <Door side={-1} r={e => { L.current = e; }} /><Door side={1} r={e => { R.current = e; }} />
    {[-1, 1].map(k => <mesh key={k} position={[k * 3.6, 1.75, 0]}><boxGeometry args={[4, 3.5, 0.24]} /><meshLambertMaterial color="#121519" /></mesh>)}
    <mesh position={[0, 3.3, 0]}><boxGeometry args={[3.2, 0.5, 0.24]} /><meshLambertMaterial color="#121519" /></mesh>
    <group ref={logo} position={[0, 1.65, 0.6]}><LogoMark /></group>
  </>;
}
function Hall({ z }: { z: number }) {
  return <group position={[0, 0, z]}><mesh position={[0, 2.2, 0]}><planeGeometry args={[16, 4.4]} /><meshLambertMaterial color="#2a2f36" /></mesh>
    {Array.from({ length: 11 }, (_, i) => <mesh key={i} position={[(i - 5) * 1.3, 2.2, 0.05]}><boxGeometry args={[0.018, 4.4, 0.03]} /><meshBasicMaterial color={i % 2 ? '#4a4f55' : '#8a7549'} /></mesh>)}</group>;
}
export function EntranceScene(p: Intro) { return <Stage camera={[0, 1.5, 9]} fov={38}><Entrance {...p} /></Stage>; }

/* ---------- one motorcycle on the podium ---------- */
export function PodiumScene({ stand, auto, fallback }: { stand: Stand; auto: boolean; fallback: ReactNode }) {
  return <Stage camera={[0, 1.15, 4.4]} fov={29} fallback={fallback} poster={stand.cut[0]}><color attach="background" args={['#0b0d11']} /><fog attach="fog" args={['#0b0d11', 6, 14]} /><Studio shadow={false} /><group position={[0, -0.06, 0]}><PlainFloor size={24} /></group><group position={[0, -0.06, 0]}><Hall z={-4.6} /></group>
    <LiveBike stand={stand} auto={auto} zoom={4.05} /><Fit /><WheelPass max={4.46} /><OrbitControls makeDefault enablePan={false} zoomSpeed={0.6} target={[0, 0.52, 0]} minDistance={2.3} maxDistance={4.5} minPolarAngle={1.2} maxPolarAngle={1.52} enableDamping /></Stage>;
}
function WheelPass({ max }: { max: number }) { // once zoomed fully out, the wheel scrolls the page again
  const { gl, camera, controls } = useThree();
  useEffect(() => { const f = (e: WheelEvent) => { const t = (controls as any)?.target; if (t && e.deltaY > 0 && gl.domElement.contains(e.target as Node) && camera.position.distanceTo(t) >= max) e.stopPropagation(); }; addEventListener('wheel', f, { capture: true, passive: true }); return () => removeEventListener('wheel', f, { capture: true }); }, [gl, camera, controls, max]); return null;
}
function Fit() { // step back on narrow screens so the whole motorcycle stays in view
  const { camera, size } = useThree(); const a = size.width / size.height;
  useEffect(() => { const c = camera as THREE.PerspectiveCamera; c.fov = a < 1.35 ? Math.min(62, (2 * Math.atan(Math.tan((29 * Math.PI) / 360) * (1.35 / a)) * 180) / Math.PI) : 29; c.updateProjectionMatrix(); }, [a, camera]); return null;
}

/* ---------- inspector ---------- */
const HIDE: Partial<Record<Kind, string[]>> = { electric: ['exhaust', 'tank'], mx: ['headlight', 'tail', 'mirrors', 'dash'] };
export const partsFor = (k: Kind = 'sport') => Object.entries(PARTS).filter(([id]) => !HIDE[k]?.includes(id)).map(([id, p]) => {
  const g = POSE[k].grip, o: Record<string, V3> = k === 'sport' ? {} : { bars: [g[0], g[1], g[2]], seat: [POSE[k].seat[0], POSE[k].seat[1], 0], ...(k === 'electric' ? {} : { mirrors: [g[0] + 0.08, g[1] + 0.15, g[2] * 0.88] as V3 }) };
  if (k === 'cruiser' || k === 'classic') { o.headlight = [0.68, 0.88, 0]; o.tail = [-1, 0.55, 0]; o.exhaust = [-0.6, 0.3, 0.22]; o.tank = [0.15, 0.94, 0.1]; } if (k === 'tourer') { o.tail = [-0.97, 0.72, 0]; o.exhaust = [-0.7, 0.28, 0.24]; o.headlight = [0.84, 0.82, 0.1]; } if (k === 'naked') { o.headlight = [0.72, 0.86, 0]; o.tail = [-0.77, 0.95, 0]; o.exhaust = [-0.5, 0.39, 0.24]; } if (k === 'adventure') { o.headlight = [0.74, 0.92, 0]; o.tail = [-0.8, 0.93, 0]; o.exhaust = [-0.5, 0.7, 0.23]; } if (k === 'mx') o.exhaust = [-0.55, 0.77, 0.18];
  const ev = k === 'electric' && id === 'engine' ? { name: 'Electric motor', text: 'The battery pack feeds the motor, which drives the rear wheel. Use “Open engine” to see the cells and the rotor turning.', spec: ['engine', 'power', 'torque', 'cooling'] } : {};
  return [id, { ...p, ...ev, at: o[id] ?? p.at }] as const;
});
export const PARTS: Record<string, { name: string; text: string; at: V3; cam: V3; spec?: string[] }> = {
  engine: { name: 'Engine', at: [0.08, 0.42, 0.2], cam: [0.55, 0.72, 0.95], text: 'Converts combustion or electrical energy into rotation at the rear wheel. Use “Open engine” to see pistons, crankshaft, camshaft and gears moving.', spec: ['engine', 'power', 'torque', 'cooling'] },
  tank: { name: 'Fuel tank', at: [0.1, 1.0, 0.08], cam: [0.7, 1.6, 1], text: 'Holds the fuel and gives the rider knee grip under braking.', spec: ['tank'] },
  bars: { name: 'Handlebars', at: [0.33, 0.92, 0.33], cam: [-0.5, 1.4, 0.9], text: 'Steering, throttle, clutch and front brake controls.' },
  dash: { name: 'Instrument cluster', at: [0.45, 1.02, 0], cam: [-0.35, 1.35, 0.12], text: 'Shows speed, engine speed, gear and warnings.' },
  forks: { name: 'Front forks', at: [0.58, 0.58, 0.14], cam: [1.4, 0.7, 1], text: 'Hold the front wheel and absorb bumps and braking load.', spec: ['frontSusp'] },
  shock: { name: 'Rear suspension', at: [-0.24, 0.55, 0.06], cam: [-0.7, 0.8, 1.1], text: 'Spring and damper that control the swingarm.', spec: ['rearSusp'] },
  brakes: { name: 'Brake discs', at: [0.7, 0.45, 0.09], cam: [1.15, 0.5, 0.9], text: 'Calipers clamp these discs to slow the wheel.', spec: ['frontBrakes', 'rearBrakes', 'abs'] },
  wheels: { name: 'Wheels and tyres', at: [-0.7, 0.55, 0.09], cam: [-1.3, 0.5, 1.2], text: 'The tyres carry every braking, cornering and drive force.' },
  exhaust: { name: 'Exhaust', at: [-0.62, 0.52, 0.25], cam: [-1.1, 0.7, 1.1], text: 'Headers join into a collector and feed the silencer.' },
  seat: { name: 'Seat', at: [-0.3, 0.86, 0], cam: [-0.9, 1.4, 0.8], text: 'Its height decides how easily the rider reaches the ground.', spec: ['seat'] },
  headlight: { name: 'Headlight', at: [0.8, 0.9, 0.08], cam: [1.9, 1, 0.45], text: 'Lights the road and makes the motorcycle visible.' },
  tail: { name: 'Taillight', at: [-0.88, 0.98, 0], cam: [-1.9, 1.1, 0.4], text: 'Rear light and brake signal.' },
  mirrors: { name: 'Mirrors', at: [0.55, 1.1, 0.33], cam: [-0.1, 1.4, 1.2], text: 'Rear visibility for the rider.' },
};
export const VIEWS: Record<string, V3> = { Hero: [1.9, 1.1, 2.2], Left: [0, 0.8, -2.9], Right: [0, 0.8, 2.9], Front: [2.9, 0.8, 0.01], Rear: [-2.9, 0.9, 0.01], Top: [0.05, 3.1, 0.6], Rider: [-0.55, 1.5, 0.01] };
function Rig({ to, look, auto, id, max = 5 }: { to: V3; look: V3; auto: boolean; id: string; max?: number }) {
  const c = useRef<any>(null), first = useRef(true), { camera } = useThree();
  useEffect(() => {
    const t = c.current?.target; if (!t) return;
    if (first.current) { first.current = false; camera.position.set(...to); t.set(...look); c.current.update(); return; }
    const a = [gsap.to(camera.position, { x: to[0], y: to[1], z: to[2], duration: 1.4, ease: 'power3.inOut' }), gsap.to(t, { x: look[0], y: look[1], z: look[2], duration: 1.4, ease: 'power3.inOut' })];
    return () => a.forEach(x => x.kill());
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps
  return <OrbitControls ref={c} makeDefault enablePan={false} minDistance={0.6} maxDistance={max} zoomSpeed={0.6} maxPolarAngle={1.55} autoRotate={auto} autoRotateSpeed={0.9} enableDamping />;
}
function Glb({ url }: { url: string }) {
  const { scene } = useGLTF(url, false);
  const { k, p } = useMemo(() => { const b = new THREE.Box3().setFromObject(scene), s = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3()), k = 2 / Math.max(s.x, s.y, s.z); return { k, p: [-c.x * k, -b.min.y * k, -c.z * k] as V3 }; }, [scene]);
  return <primitive object={scene} scale={k} position={p} />;
}
export function InspectorScene({ part, view, onPart, hotspots, glb, auto = false, ...b }: BikeProps & { part: string | null; view: string; onPart: (id: string) => void; hotspots: boolean; glb?: string | null; auto?: boolean }) {
  const list = partsFor(b.kind), P = list.find(([id]) => id === part)?.[1];
  return <Stage camera={VIEWS.Hero}><color attach="background" args={['#0b0d11']} /><fog attach="fog" args={['#0b0d11', 5, 12]} /><Studio /><PlainFloor size={24} />
    {glb ? <Glb url={glb} /> : <Bike {...b} onPart={onPart} />}
    {!glb && hotspots && list.filter(([id]) => b.bodywork !== false || id !== 'mirrors').map(([id, h]) => <Html key={id} position={h.at} center zIndexRange={[20, 0]}><button aria-label={h.name} title={h.name} onClick={() => onPart(id)} className={'hotspot ' + (part === id ? 'on' : '')} /></Html>)}
    <Rig id={part ? 'p' + part : 'v' + view} to={P ? P.cam : VIEWS[view]} look={P ? P.at : [0, 0.55, 0]} auto={auto && !part} max={3.3} /><WheelPass max={3.1} /></Stage>;
}

/* ---------- riding position ---------- */
export function RiderScene({ view, height, seat, bike }: { view: string; height: number; seat: number; bike: { slug: string; category: string } }) {
  const look = lookFor(bike), pose = POSE[look.kind], lean = look.kind === 'sport' ? 0.36 : look.kind === 'naked' || look.kind === 'electric' ? 0.27 : look.kind === 'classic' ? 0.2 : 0.12, tall = Math.sqrt(0.26 - lean * lean);
  const k = height / 175, dy = (seat - 830) / 1000;
  const hip: V3 = [pose.seat[0], pose.seat[1] + 0.07, 0], sh: V3 = [hip[0] + lean * k, hip[1] + tall * k, 0];
  const mat = <meshStandardMaterial color="#c4c8cc" metalness={0.2} roughness={0.55} />;
  const joint = (a: V3, b: V3, up: number, l1: number, l2: number, fwd: number): V3 => { // two-bone IK in the side plane
    const dx = b[0] - a[0], y = b[1] - a[1], d = Math.min(Math.hypot(dx, y), (l1 + l2) * 0.999), co = (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), an = Math.atan2(y, dx) + fwd * Math.acos(Math.max(-1, Math.min(1, co)));
    return [a[0] + Math.cos(an) * l1, a[1] + Math.sin(an) * l1, (a[2] + b[2]) / 2 + up];
  };
  const Limb = ({ a, b, r }: { a: V3; b: V3; r: number }) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), l = d.length(); return <mesh castShadow position={A.clone().add(B).multiplyScalar(0.5)} quaternion={new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())}><capsuleGeometry args={[r, l, 8, 20]} />{mat}</mesh>; };
  return <Stage camera={VIEWS.Right}><color attach="background" args={['#0b0d11']} /><Studio /><PlainFloor size={24} /><Bike {...look} />
    <Limb a={hip} b={sh} r={0.11 * k} /><mesh position={[sh[0] + 0.13 * k, sh[1] + 0.2 * k, 0]} castShadow><sphereGeometry args={[0.125 * k, 32, 24]} />{mat}</mesh>
    {[-1, 1].map(s => { const S: V3 = [sh[0], sh[1], s * 0.17 * k], H: V3 = [pose.grip[0], pose.grip[1] + 0.02, s * pose.grip[2]], E = joint(S, H, s * 0.05, 0.3 * k, 0.27 * k, -1), Q: V3 = [hip[0], hip[1], s * 0.1], F: V3 = [pose.peg[0], pose.peg[1] + 0.06, s * pose.peg[2]], K = joint(Q, F, s * 0.04, 0.43 * k, 0.42 * k, 1); return <group key={s}><Limb a={S} b={E} r={0.042 * k} /><Limb a={E} b={H} r={0.034 * k} /><Limb a={Q} b={K} r={0.066 * k} /><Limb a={K} b={F} r={0.046 * k} /><Limb a={F} b={[pose.peg[0] + 0.17, pose.peg[1], s * pose.peg[2]]} r={0.035 * k} /></group>; })}
    <mesh position={[pose.seat[0], 0.83 + dy, 0.45]}><boxGeometry args={[0.5, 0.006, 0.3]} /><meshBasicMaterial color="#c1121f" /></mesh>
    <Rig id={view} to={VIEWS[view]} look={[0, 0.8, 0]} auto={false} /></Stage>;
}

/* ---------- showroom ---------- */
function Panel({ s, i, n, pick, on }: { s: Stand; i: number; n: number; pick: () => void; on: boolean }) {
  const a = (i / n) * Math.PI * 2, R = 5.2;
  const [tex, setTex] = useState<THREE.Texture | null>(null);
  useEffect(() => {
    let dead = false, made: THREE.Texture | null = null;
    const c = document.createElement('canvas'); c.width = 512; c.height = 320; const x = c.getContext('2d')!; x.scale(0.5, 0.5);
    const draw = (img?: HTMLImageElement) => {
      x.fillStyle = img ? '#e8e9ea' : '#15181c'; x.fillRect(0, 0, 1024, 640);
      if (img) { const k = Math.min(1024 / img.width, 520 / img.height); x.drawImage(img, 512 - (img.width * k) / 2, 260 - (img.height * k) / 2, img.width * k, img.height * k); x.fillStyle = '#121519'; x.fillRect(0, 520, 1024, 120); }
      x.fillStyle = '#B89B62'; x.font = '30px Bahnschrift, Segoe UI, sans-serif'; x.fillText(s.brand, 48, img ? 565 : 270);
      x.fillStyle = '#F5F5F2'; x.font = `600 ${img ? 42 : 74}px Bahnschrift, Segoe UI, sans-serif`; x.fillText(s.model, 48, img ? 612 : 350, 928);
      if (!img) { x.fillStyle = '#777D84'; x.font = '28px Segoe UI, sans-serif'; x.fillText('Official photograph not loaded yet', 48, 410); }
      if (dead) return; made?.dispose(); made = new THREE.CanvasTexture(c); made.colorSpace = THREE.SRGBColorSpace; made.anisotropy = 8; setTex(made);
    };
    if (s.photo) { const im = new Image(); im.src = s.photo + '?w=640'; im.decode().then(() => { if (!dead) draw(im); }, () => { if (!dead) draw(); }); } else draw();
    return () => { dead = true; made?.dispose(); };
  }, [s]);
  return <group position={[Math.sin(a) * R, 0, Math.cos(a) * R]} rotation={[0, a + Math.PI, 0]}>
    <mesh position={[0, 1.45, 0]} onClick={e => { if (e.delta < 5) { e.stopPropagation(); pick(); } }}><planeGeometry args={[2, 1.25]} /><meshBasicMaterial key={tex?.uuid} map={tex} toneMapped={false} /></mesh>
    <mesh position={[0, 1.45, -0.03]}><boxGeometry args={[2.08, 1.33, 0.04]} /><meshStandardMaterial color={on ? '#c1121f' : '#b9bec4'} metalness={1} roughness={0.3} /></mesh></group>;
}
export function ShowroomScene({ stands, sel, live, pick }: { stands: Stand[]; sel: number | null; live: number; pick: (i: number) => void }) {
  const a = sel === null ? 0 : (sel / stands.length) * Math.PI * 2;
  return <Stage camera={[0, 1.6, 4.3]} fov={52}><color attach="background" args={['#080A0D']} /><Studio shadow={false} /><group position={[0, -0.06, 0]}><PlainFloor size={16} /></group>
    {stands.map((s, i) => <Panel key={s.slug} s={s} i={i} n={stands.length} on={i === sel} pick={() => pick(i)} />)}
    <LiveBike stand={stands[live]} />
    <mesh position={[0, 2.04, 0]}><cylinderGeometry args={[6.3, 6.3, 4.2, 48, 1, true]} /><meshLambertMaterial color="#1a2027" side={THREE.BackSide} /></mesh>
    {[3, 4.6].map(r => <mesh key={r} position={[0, 4, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[r, 0.02, 8, 100]} /><meshBasicMaterial color="#f1ead9" /></mesh>)}
    <Rig id={'s' + sel} to={sel === null ? [0, 1.6, 4.3] : [-Math.sin(a) * 3.1, 1.25, -Math.cos(a) * 3.1]} look={sel === null ? [0, 0.7, 0] : [0, 0.75, 0]} auto={sel === null} /></Stage>;
}