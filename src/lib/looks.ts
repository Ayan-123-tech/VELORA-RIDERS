// How each motorcycle is shown: body style and colour for the illustrative 3D model, and the camera angle of each official photograph.
export type Kind = 'sport' | 'naked' | 'adventure' | 'cruiser' | 'classic' | 'tourer' | 'mx' | 'electric';
export type Layout = 'i4' | 'v4' | 'i3' | 'p2' | 's1' | 'v2' | 'f6' | 'ev';
export type Look = { kind: Kind; color: string; layout: Layout; rim?: string };
export const KIND_NAMES: Record<Kind, string> = { sport: 'Sport', naked: 'Naked', adventure: 'Adventure', cruiser: 'Cruiser', classic: 'Classic', tourer: 'Touring', mx: 'Motocross', electric: 'Electric' };
export const LAYOUT_NAMES: Record<Layout, string> = { i4: 'inline four', v4: 'V4', i3: 'inline three', p2: 'parallel twin', s1: 'single cylinder', v2: 'V-twin', f6: 'flat six', ev: 'electric motor' };
export const DEFAULTS: Record<Kind, Look> = {
  sport: { kind: 'sport', color: '#c1121f', layout: 'i4' }, naked: { kind: 'naked', color: '#a7abb0', layout: 'i3', rim: '#1f7fd0' }, adventure: { kind: 'adventure', color: '#c1121f', layout: 'p2', rim: '#a9843f' }, cruiser: { kind: 'cruiser', color: '#5a0f18', layout: 'v2' },
  classic: { kind: 'classic', color: '#8e1424', layout: 'p2' }, tourer: { kind: 'tourer', color: '#7a1020', layout: 'f6' }, mx: { kind: 'mx', color: '#2fbf26', layout: 's1' }, electric: { kind: 'electric', color: '#c3c8cc', layout: 'ev', rim: '#2fbf26' },
};
const LOOKS: Record<string, Look> = {
  'bmw-s-1000-rr': { kind: 'sport', color: '#17191d', layout: 'i4' }, 'ducati-panigale-v4': { kind: 'sport', color: '#d0101a', layout: 'v4' }, 'kawasaki-ninja-zx-10r': { kind: 'sport', color: '#2fbf26', layout: 'i4' },
  'suzuki-hayabusa': { kind: 'sport', color: '#1430a0', layout: 'i4', rim: '#1a2fb0' }, 'aprilia-rsv4-factory-1100': { kind: 'sport', color: '#17191d', layout: 'v4', rim: '#a3151d' }, 'yamaha-mt-09': DEFAULTS.naked,
  'mv-agusta-brutale-800-rr': { kind: 'naked', color: '#c9141b', layout: 'i3' }, 'ktm-390-duke': { kind: 'naked', color: '#e3600f', layout: 's1' }, 'honda-crf1100l-africa-twin': DEFAULTS.adventure, 'honda-gold-wing-tour': DEFAULTS.tourer,
  'harley-davidson-fat-boy': DEFAULTS.cruiser, 'triumph-bonneville-t120': DEFAULTS.classic, 'royal-enfield-continental-gt-650': { kind: 'classic', color: '#c9141b', layout: 'p2' }, 'kawasaki-ninja-e-1': DEFAULTS.electric, 'kawasaki-kx450': DEFAULTS.mx,
};
const BY_CATEGORY: Record<string, Kind> = { Naked: 'naked', Street: 'naked', Adventure: 'adventure', Touring: 'tourer', Cruiser: 'cruiser', Classic: 'classic', Electric: 'electric', 'Off-Road': 'mx' };
export const lookFor = (b: { slug: string; category: string }): Look => LOOKS[b.slug] ?? DEFAULTS[BY_CATEGORY[b.category] ?? 'sport'];

// [photograph number, camera angle in degrees]: 0 right side, 90 front, 180 left side, 270 rear. Numbers in between are interpolated.
const TURN = (from: number, dir = 1): [number, number][] => [[0, from], [1, from + 360 * dir]];
const KNOTS: Record<string, { rel?: boolean; k: [number, number][] }> = {
  'ducati-panigale-v4': { rel: true, k: TURN(50) }, 'kawasaki-kx450': { rel: true, k: TURN(90) }, 'kawasaki-ninja-zx-10r': { rel: true, k: TURN(90) }, 'kawasaki-ninja-e-1': { rel: true, k: TURN(90) },
  'triumph-bonneville-t120': { rel: true, k: TURN(360, -1) }, 'yamaha-mt-09': { rel: true, k: TURN(400, -1) },
  'royal-enfield-continental-gt-650': { k: [[0, 360], [3, 355], [6, 344], [9, 305], [12, 270], [15, 232], [18, 180], [21, 125], [24, 90], [27, 52], [30, 20], [33, 6], [35, 2]] },
  'harley-davidson-fat-boy': { k: [[0, 0], [5, 22], [10, 48], [13, 70], [16, 90], [17, 115], [18, 142], [19, 165], [20, 180], [21, 200], [22, 222], [23, 250], [24, 270], [25, 295], [26, 325], [27, 347]] },
  'ktm-390-duke': { k: [[0, -28], [1, 52], [2, 128], [3, 168], [4, 208]] }, 'bmw-s-1000-rr': { k: [[0, 142]] },
};
export function anglesFor(slug: string, n: number): number[] {
  if (n < 2) return [KNOTS[slug]?.k[0][1] ?? 0];
  const x = KNOTS[slug] ?? { rel: true, k: TURN(90) }, k = x.rel ? x.k.map(([a, b]) => [a * n, b]) : x.k;
  return Array.from({ length: n }, (_, i) => { const j = Math.max(1, k.findIndex(p => p[0] >= i)), [a, u] = k[j - 1], [b, v] = k[j]; return u + (v - u) * Math.min(1, (i - a) / (b - a)); });
}