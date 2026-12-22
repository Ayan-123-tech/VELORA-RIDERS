'use client';
// Stands the manufacturer's own photographs on a 3D podium. The camera angle picks the photograph, so 360 sets turn like the real motorcycle.
import { useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { anglesFor, type Look } from '@/lib/looks';
import Bike from './Bike';

export type Stand = { slug: string; brand: string; model: string; photo: string | null; cut: string[]; look: Look };
const RAD = Math.PI / 180, LENGTH = 2.05, wrap = (d: number) => ((((d + 180) % 360) + 360) % 360) - 180;
type Box = { l: number; r: number; t: number; b: number };
type Shot = { tex: THREE.Texture; box: Box; body: Float32Array; w: number; h: number };

/** Downloads, decodes off the main thread and uploads one photograph. It then lives on the graphics card, so turning costs nothing. */
async function load(gl: THREE.WebGLRenderer, src: string): Promise<Shot> {
  const r = await fetch(src); if (!r.ok) throw new Error(src);
  const bmp = await createImageBitmap(await r.blob(), { imageOrientation: 'flipY', premultiplyAlpha: 'premultiply' });
  const w = 160, h = Math.max(1, Math.round((w * bmp.height) / bmp.width)), c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d', { willReadFrequently: true })!; x.translate(0, h); x.scale(1, -1); x.drawImage(bmp, 0, 0, w, h);
  const d = x.getImageData(0, 0, w, h).data, body = new Float32Array(w * h); let l = w, rt = 0, t = h, b = 0;
  for (let y = 0; y < h; y++) for (let i = 0; i < w; i++) { const a = d[(y * w + i) * 4 + 3]; body[y * w + i] = a / 255; if (a > 200) { l = Math.min(l, i); rt = Math.max(rt, i + 1); t = Math.min(t, y); b = y + 1; } }
  const tex = new THREE.Texture(bmp); tex.flipY = false; tex.colorSpace = THREE.NoColorSpace; tex.anisotropy = 8; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.needsUpdate = true;
  const shot = { tex, box: rt > l ? { l: l / w, r: rt / w, t: t / h, b: b / h } : { l: 0, r: 1, t: 0, b: 1 }, body, w: bmp.width, h: bmp.height };
  gl.initTexture(tex); bmp.close(); return shot;
}
function relief(geo: THREE.PlaneGeometry, s: Shot) { // gives single photographs body, so they turn with real perspective
  const w = 160, h = s.body.length / w, p = geo.attributes.position, u = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) { const X = u.getX(i) * (w - 1), Y = (1 - u.getY(i)) * (h - 1); let a = 0; for (let j = -2; j <= 2; j++) for (let k = -2; k <= 2; k++) a += s.body[Math.max(0, Math.min(h - 1, Math.round(Y + j * 2))) * w + Math.max(0, Math.min(w - 1, Math.round(X + k * 2)))]; p.setZ(i, 0.2 * (a / 25) ** 2); }
  p.needsUpdate = true;
}
const VERT = 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }';
const FRAG = 'uniform sampler2D a; uniform sampler2D b; uniform float f; uniform float e; uniform float l; varying vec2 u; void main(){ vec4 c=mix(texture2D(a,u),texture2D(b,u),f)*e; ';

type Props = { stand: Stand; at?: [number, number, number]; auto?: boolean; light?: RefObject<{ v: number }>; yawOut?: RefObject<number>; zoom?: number };
function Photographs({ stand, at = [0, 0, 0], auto = true, light, yawOut, zoom = 0 }: Props) {
  const { slug, cut } = stand, n = cut.length, sparse = n < 8, { camera, gl } = useThree();
  const ang = useMemo(() => anglesFor(slug, n), [slug, n]);
  const [lo, hi] = useMemo(() => [Math.min(...ang), Math.max(...ang)], [ang]);
  const shots = useRef<(Shot | null)[]>([]), sharp = useRef<{ i: number; tex: THREE.Texture | null }>({ i: -1, tex: null }), mesh = useRef<THREE.Mesh>(null), mirror = useRef<THREE.Mesh>(null);
  const [fit, setFit] = useState<{ w: number; h: number; base: number } | null>(null);
  const st = useRef({ yaw: 0, set: false, t: 0, cur: -1, prev: -1, fade: 1, enter: 0, tilt: 0, still: 0, speed: 1 });
  const [mat, mat2] = useMemo(() => {
    const uniforms = { a: { value: null as THREE.Texture | null }, b: { value: null as THREE.Texture | null }, f: { value: 1 }, e: { value: 0 }, l: { value: 1 } }, o = { transparent: true, premultipliedAlpha: true, depthWrite: false, toneMapped: false, uniforms, vertexShader: VERT };
    return [new THREE.ShaderMaterial({ ...o, fragmentShader: FRAG + 'gl_FragColor=vec4(c.rgb*l,c.a); }' }), new THREE.ShaderMaterial({ ...o, uniforms, depthTest: false, side: THREE.DoubleSide, fragmentShader: FRAG + 'float k=.3*l*pow(max(0.,1.-u.y*2.2),1.6); gl_FragColor=vec4(c.rgb*.7,c.a)*k; }' })];
  }, []);
  useEffect(() => () => { mat.dispose(); mat2.dispose(); }, [mat, mat2]);
  useEffect(() => {
    let dead = false; const mine: (Shot | null)[] = shots.current = Array(n).fill(null), hd = sharp.current;
    const off = (a: number) => Math.min(Math.abs(wrap(a)), Math.abs(wrap(a - 180))), side = ang.reduce((b, a, i) => (off(a) < off(ang[b]) ? i : b), 0);
    const put = async (k: number) => { const s = await load(gl, cut[k]); if (dead) s.tex.dispose(); else mine[k] = s; return s; };
    (async () => {
      const s = await put(side); if (dead) return; const tilt = off(ang[side]) > 20, w = tilt ? Math.min(LENGTH / (s.box.r - s.box.l), (1.24 / (s.box.b - s.box.t)) * (s.w / s.h)) : LENGTH / (s.box.r - s.box.l); setFit({ w, h: (w * s.h) / s.w, base: 1 - s.box.b });
      const rest = cut.map((_, i) => i).filter(i => i !== side).sort((a, b) => (a % 4) - (b % 4)); // every fourth angle first, then fill in
      await Promise.all([0, 1, 2].map(async () => { while (rest.length && !dead) { try { await put(rest.shift()!); } catch { /* keep the neighbouring angle */ } } }));
    })().catch(() => {});
    return () => { dead = true; mine.forEach(s => s?.tex.dispose()); hd.tex?.dispose(); hd.tex = null; hd.i = -1; };
  }, [cut, n, ang, gl]);
  const geo = useMemo(() => fit && new THREE.PlaneGeometry(fit.w, fit.h, sparse ? 48 : 1, sparse ? 30 : 1).translate(0, fit.h * (0.5 - fit.base), 0), [fit, sparse]);
  const flip = useMemo(() => fit && new THREE.PlaneGeometry(fit.w, fit.h).translate(0, fit.h * (0.5 - fit.base), 0), [fit]);
  useEffect(() => () => { geo?.dispose(); flip?.dispose(); }, [geo, flip]);
  const v = useMemo(() => ({ p: new THREE.Vector3(), c: new THREE.Vector3(), r: new THREE.Vector3() }), []);
  const refine = (i: number) => { // full-resolution photograph for the angle being looked at
    const h = sharp.current; h.tex?.dispose(); h.tex = null; h.i = i;
    load(gl, cut[i].replace('/cut/', '/hd/')).then(s => { if (sharp.current.i === i && shots.current[i]) { sharp.current.tex = s.tex; } else s.tex.dispose(); }, () => {});
  };
  useFrame((_, raw) => {
    const s = st.current, dt = Math.min(raw, 0.1), U = mat.uniforms; if (!fit || !mesh.current || !mirror.current) return;
    v.p.set(...at); camera.getWorldPosition(v.c); const dx = v.c.x - v.p.x, dz = v.c.z - v.p.z, az = Math.atan2(dx, dz) / RAD, mid = (lo + hi) / 2, d = v.c.distanceTo(v.p), near = d < zoom;
    if (!s.set) { s.set = true; s.yaw = sparse ? az - mid : az - 8; }
    s.speed += ((auto && !near ? 1 : 0) - s.speed) * Math.min(1, dt * 5); if (s.speed < 0.01) s.speed = 0; // zooming in eases the turntable to a stop
    if (sparse) { const amp = n === 1 ? 27 : (hi - lo) / 2 + 12, w = n === 1 ? 0.62 : 0.24, a = Math.sin(s.t * w); s.t += dt * s.speed; s.yaw += (Math.sin(s.t * w) - a) * amp; } else s.yaw -= dt * 30 * s.speed;
    if (yawOut) yawOut.current = s.yaw * RAD;
    let phi = az - s.yaw; if (sparse) phi = Math.max(lo - 40, Math.min(hi + 40, mid + wrap(phi - mid)));
    const all = shots.current, gap = (i: number) => (sparse ? phi - ang[i] : wrap(phi - ang[i]));
    let best = -1, bd = 1e9; for (let i = 0; i < n; i++) if (all[i]) { const g = Math.abs(gap(i)); if (g < bd - (i === s.cur ? 0 : 0.6)) { bd = g; best = i; } }
    if (best < 0) return; const B = all[best]!;
    if (best !== s.cur) { s.prev = s.cur; s.cur = best; s.still = 0; const A = all[s.prev]; s.fade = !A || (!sparse && Math.abs(wrap(ang[s.prev] - ang[best])) > 32) ? 1 : 0; U.a.value = (A ?? B).tex; U.b.value = B.tex; if (sparse && geo) relief(geo, B); s.enter ||= 0.0001; if (sharp.current.i !== best) { sharp.current.tex?.dispose(); sharp.current.tex = null; sharp.current.i = -1; } }
    else { s.fade = Math.min(1, s.fade + dt / (sparse ? 0.4 : 0.12)); s.still += dt; }
    if (!sparse && zoom && s.fade === 1) { if (s.still > 0.25 && !s.speed && sharp.current.i !== best) refine(best); const h = sharp.current; U.b.value = h.i === best && h.tex ? h.tex : B.tex; }
    U.f.value = s.fade;
    // Between two photographs the outline is stretched from one towards the other, so the turn flows instead of ticking from picture to picture.
    let sx = 1, sy = 1, ox = 0, oy = 0; const own = B.box;
    if (!sparse) {
      const g = gap(best); let o = -1, od = 1e9; for (let i = 0; i < n; i++) if (all[i] && i !== best) { const q = wrap(ang[i] - ang[best]); if (q * g > 0 && Math.abs(q) < od) { od = Math.abs(q); o = i; } }
      if (o >= 0 && od < 40) { const q = Math.min(1, Math.abs(g) / od), O = all[o]!.box, m = (a: number, b: number) => a + (b - a) * q, T = { l: m(own.l, O.l), r: m(own.r, O.r), t: m(own.t, O.t), b: m(own.b, O.b) }; sx = (T.r - T.l) / (own.r - own.l); sy = (T.b - T.t) / (own.b - own.t); ox = fit.w * ((T.l + T.r) / 2 - 0.5 - sx * ((own.l + own.r) / 2 - 0.5)); oy = fit.h * (1 - T.b - fit.base - sy * (1 - own.b - fit.base)); }
    } else oy = fit.h * (own.b - (1 - fit.base)) - 0.16 * Math.abs(Math.sin(ang[best] * RAD));
    s.tilt += ((sparse ? gap(best) : 0) - s.tilt) * Math.min(1, dt * 9);
    s.enter = Math.min(1, s.enter + dt / 1.1); const e = 1 - (1 - s.enter) ** 3;
    // Draw the photograph slightly nearer the camera at the same apparent size, so the podium never cuts through the front wheel.
    const k = Math.max(0.3, 1 - 0.95 / d); v.r.set(dz, 0, -dx).normalize(); v.p.addScaledVector(v.r, -(1 - e) * 2.4);
    for (const o of [mesh.current, mirror.current]) { const y = o === mirror.current ? -1 : 1; o.position.copy(v.c).lerp(v.p, k).addScaledVector(v.r, ox * k); o.position.y += oy * k * y; o.rotation.set(0, (az - s.tilt) * RAD, 0); o.scale.set(k * sx, k * sy * y, k); }
    U.e.value = e; U.l.value = light?.current ? light.current.v : 1;
  });
  if (!fit) return null;
  const only = (o: THREE.Object3D | null) => { o?.layers.set(1); }; // layer 1 keeps the cut-outs out of the floor mirror; they carry their own reflection
  return <><Layer /><mesh ref={o => { mirror.current = o; only(o); }} geometry={flip!} material={mat2} renderOrder={1} frustumCulled={false} /><mesh ref={o => { mesh.current = o; only(o); }} geometry={geo!} material={mat} renderOrder={2} frustumCulled={false} /></>;
}
function Layer() { const { camera } = useThree(); useEffect(() => { camera.layers.enable(1); }, [camera]); return null; }

const shade = () => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d')!, g = x.createRadialGradient(64, 64, 4, 64, 64, 64); g.addColorStop(0, 'rgba(0,0,0,.9)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); };
/** Podium with the real photographs, or with the style model when a motorcycle has no usable official photograph. */
export default function LiveBike({ stand, at = [0, 0, 0], auto = true, light, zoom }: Omit<Props, 'yawOut'>) {
  const g = useRef<THREE.Group>(null), yaw = useRef(0), sh = useMemo(shade, []), real = stand.cut.length > 0;
  useFrame((_, dt) => { if (!g.current) return; if (real) g.current.rotation.y = yaw.current; else if (auto) g.current.rotation.y += Math.min(dt, 0.05) * 0.35; });
  return <><group position={at}>
    <mesh position={[0, -0.03, 0]} receiveShadow><cylinderGeometry args={[1.3, 1.34, 0.06, 96]} /><meshStandardMaterial color="#20252b" metalness={0.8} roughness={0.36} /></mesh>
    <group ref={g}>
      <mesh position={[0, 0.003, 0]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[1.255, 1.275, 96]} /><meshBasicMaterial color="#B89B62" /></mesh>
      {Array.from({ length: 24 }, (_, i) => <mesh key={i} position={[Math.cos(i * 0.2618) * 1.18, 0.003, Math.sin(i * 0.2618) * 1.18]} rotation={[-Math.PI / 2, 0, -i * 0.2618]}><planeGeometry args={[i % 6 ? 0.05 : 0.12, 0.008]} /><meshBasicMaterial color={i % 6 ? '#5b6168' : '#c1121f'} /></mesh>)}
      <mesh position={[0, 0.005, 0]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[2.3, 0.7]} /><meshBasicMaterial map={sh} transparent depthWrite={false} /></mesh>{!real && <Bike {...stand.look} spin={3} />}
    </group></group>
    {real && <Photographs key={stand.slug} stand={stand} at={at} auto={auto} light={light} yawOut={yaw} zoom={zoom} />}</>;
}