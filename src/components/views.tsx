'use client';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import type { Bike } from '@/lib/db';
import { SPEC_LABELS } from '@/lib/seed';
import { DEFAULTS, KIND_NAMES, LAYOUT_NAMES, lookFor, type Kind, type Look } from '@/lib/looks';
import type { Stand } from './three/RealBike';
import { Card, Logo, money, Photo, useFavs } from './ui';

const load = () => <div className="grid h-full place-items-center"><span className="loader" /></div>;
const EntranceScene = dynamic(() => import('./three/Scenes').then(m => m.EntranceScene), { ssr: false, loading: load });
const InspectorScene = dynamic(() => import('./three/Scenes').then(m => m.InspectorScene), { ssr: false, loading: load });
const PodiumScene = dynamic(() => import('./three/Scenes').then(m => m.PodiumScene), { ssr: false, loading: load });
const RiderScene = dynamic(() => import('./three/Scenes').then(m => m.RiderScene), { ssr: false, loading: load });
const ShowroomScene = dynamic(() => import('./three/Scenes').then(m => m.ShowroomScene), { ssr: false, loading: load });

const standOf = (b: Bike): Stand => ({ slug: b.slug, brand: b.brand, model: b.model, photo: b.photos[0] ?? null, cut: b.cut, look: lookFor(b) });
function useStands(bikes: Bike[]) { const key = JSON.stringify(bikes.map(b => [b.slug, b.cut.length, b.photos[0]])); return useMemo(() => bikes.map(standOf), [key]); } // eslint-disable-line react-hooks/exhaustive-deps

let introSeen = false; // plays on every fresh visit or reload, not when returning from another page
export function Hero({ title, text, bikes }: { title: string; text: string; bikes: Bike[] }) {
  const stands = useStands(bikes), [n, setN] = useState(0), [hold, setHold] = useState(false), now = stands[n % stands.length];
  const [play, setPlay] = useState<boolean | null>(null), [done, setDone] = useState(false), [logo, setLogo] = useState(false);
  useEffect(() => { const skip = introSeen; setPlay(!skip); setDone(skip); }, []);
  const finish = () => { introSeen = true; setDone(true); setPlay(false); setLogo(false); };
  useEffect(() => { if (!play || done) return; const t = setTimeout(finish, 20000); return () => clearTimeout(t); }, [play, done]); // never strand a slow device in the intro
  useEffect(() => { if (!done || hold || stands.length < 2) return; const t = setInterval(() => { if (!document.hidden && scrollY < innerHeight * 0.7) setN(x => (x + 1) % stands.length); }, 9000); return () => clearInterval(t); }, [done, hold, stands.length]);
  const step = (d: number) => { setHold(true); setN(x => (x + d + stands.length) % stands.length); };
  useEffect(() => { document.body.style.overflow = play && !done ? 'hidden' : ''; return () => { document.body.style.overflow = ''; }; }, [play, done]);
  return <section className={(play && !done ? 'fixed inset-0 z-50' : 'relative') + ' h-[100svh] min-h-[620px] overflow-hidden bg-obsidian'}>
    <div className="absolute inset-0">{play !== null && now && <EntranceScene play={play} onDone={finish} onLogo={setLogo} stand={now} />}</div>
    <motion.div aria-hidden initial={false} animate={{ opacity: logo ? 1 : 0, letterSpacing: logo ? '0.12em' : '0.3em' }} transition={{ duration: 1.1 }} className="pointer-events-none absolute inset-x-0 top-[66%] text-center font-display text-2xl text-platinum md:text-5xl">VÉLORA RIDES</motion.div>
    {play && !done ? <button onClick={finish} className="btn absolute bottom-4 left-4">Skip intro</button> : done && <>
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-obsidian via-transparent to-transparent md:bg-gradient-to-r md:from-obsidian/85 md:via-obsidian/20" />
      <div className="wrap pointer-events-none absolute inset-x-0 bottom-12 md:bottom-20"><motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9 }} className="max-w-xl"><h1>{title}</h1><p className="mt-5 max-w-md text-lg">{text}</p>
        <div className="pointer-events-auto mt-8 flex flex-wrap gap-3"><Link href="/motorcycles" className="btn btn-red">Explore motorcycles</Link><Link href="/brands" className="btn">Discover the collection</Link></div>
        <button onClick={() => { setDone(false); setPlay(true); scrollTo(0, 0); }} className="pointer-events-auto mt-6 text-sm text-silver underline underline-offset-4 hover:text-platinum">Replay the entrance</button></motion.div>
        {now && <div className="pointer-events-auto mt-6 flex items-center gap-4 md:absolute md:right-10 md:bottom-10"><button className="btn btn-sm" aria-label="Previous motorcycle" onClick={() => step(-1)}>‹</button><Link href={`/motorcycles/${now.slug}`} className="min-w-40 text-center"><span className="block text-sm text-gold">{now.brand}</span><span className="block font-display text-xl text-platinum">{now.model}</span></Link><button className="btn btn-sm" aria-label="Next motorcycle" onClick={() => step(1)}>›</button></div>}</div></>}
  </section>;
}

export function Catalog({ bikes, brands, categories, initial = {} }: { bikes: Bike[]; brands: string[]; categories: string[]; initial?: Record<string, string> }) {
  const blank = { q: '', brand: '', category: '', fuel: '', trans: '', year: '', cc: '', price: '', sort: 'brand' };
  const [f, set] = useState({ ...blank, ...initial }), [saved, setSaved] = useState(false), { favs } = useFavs();
  const up = (k: string) => (e: { target: { value: string } }) => set({ ...f, [k]: e.target.value });
  const list = useMemo(() => bikes.filter(b => {
    const t = (b.spec.transmission || '').toLowerCase(), [lo, hi] = f.cc.split('-').map(Number), [pl, ph] = f.price.split('-').map(Number);
    return f.q.toLowerCase().split(/\s+/).every(w => `${b.brand} ${b.model} ${b.category} ${b.year}`.toLowerCase().includes(w)) && (!f.brand || b.brand === f.brand) && (!f.category || b.category === f.category) && (!f.fuel || b.fuel === f.fuel)
      && (!f.year || b.year === +f.year) && (!f.trans || (f.trans === 'Not verified' ? !t : t.includes(f.trans.toLowerCase()))) && (!f.cc || (b.cc != null && b.cc >= lo && b.cc < hi))
      && (!f.price || (f.price === 'ask' ? b.price == null : b.price != null && b.price >= pl && b.price < ph)) && (!saved || favs.includes(b.slug));
  }).sort((a, b) => f.sort === 'brand' ? (a.brand + a.model).localeCompare(b.brand + b.model) : f.sort === 'price' ? (a.price ?? Infinity) - (b.price ?? Infinity) || 0 : ((b as any)[f.sort] ?? -1) - ((a as any)[f.sort] ?? -1)), [bikes, f, saved, favs]);
  const S = ({ k, t, o }: { k: keyof typeof blank; t: string; o: (string | [string, string])[] }) => <label className="label">{t}<select className="field" value={f[k]} onChange={up(k)}>{k !== 'sort' && <option value="">Any</option>}{o.map(x => { const [v, l] = Array.isArray(x) ? x : [x, x]; return <option key={v} value={v}>{l}</option>; })}</select></label>;
  return <div className="mt-10"><div className="grid grid-cols-2 gap-3 md:grid-cols-4 lg:grid-cols-5">
    <label className="label col-span-2 md:col-span-4 lg:col-span-2">Search brand or model<input className="field" type="search" value={f.q} onChange={up('q')} placeholder="Panigale, Honda, adventure" /></label>
    {S({ k: 'brand', t: 'Brand', o: brands })}{S({ k: 'category', t: 'Category', o: categories })}{S({ k: 'year', t: 'Year', o: [...new Set(bikes.map(b => String(b.year)))].sort().reverse() })}
    {S({ k: 'cc', t: 'Engine', o: [['0-500', 'Under 500 cc'], ['500-900', '500 to 899 cc'], ['900-1200', '900 to 1,199 cc'], ['1200-9999', '1,200 cc and over']] })}{S({ k: 'price', t: 'Price', o: [['0-10000', 'Under $10,000'], ['10000-20000', '$10,000 to $20,000'], ['20000-1000000000', '$20,000 and over'], ['ask', 'On request']] })}
    {S({ k: 'fuel', t: 'Fuel', o: ['Petrol', 'Electric'] })}{S({ k: 'trans', t: 'Transmission', o: ['5-speed', '6-speed', 'DCT', 'Not verified'] })}{S({ k: 'sort', t: 'Sort by', o: [['brand', 'Brand'], ['price', 'Lowest price'], ['hp', 'Most power'], ['cc', 'Largest engine'], ['year', 'Newest']] })}</div>
    <div className="my-6 flex flex-wrap items-center gap-4"><p role="status" className="text-platinum">{list.length} {list.length === 1 ? 'motorcycle' : 'motorcycles'}</p><button className="btn btn-sm" aria-pressed={saved} onClick={() => setSaved(!saved)}>{saved ? 'Show all' : `Saved (${favs.length})`}</button><button className="btn btn-sm" onClick={() => { set(blank); setSaved(false); }}>Clear filters</button></div>
    {list.length ? <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{list.map(b => <Card key={b.id} b={b} />)}</div> : <p className="border-y border-silver/10 py-16 text-center">{saved ? 'Nothing saved yet. Press Save on a motorcycle to keep it here.' : 'No motorcycle matches these filters. Clear one and try again.'}</p>}</div>;
}

const PAINTS = [['Racing red', '#c1121f'], ['Obsidian', '#14161a'], ['Silver', '#b4b9be'], ['Platinum', '#ecece8'], ['Gold', '#a9843f'], ['Deep blue', '#12356e']];
const VIEW_NAMES = ['Hero', 'Left', 'Right', 'Front', 'Rear', 'Top', 'Rider'];
const Chip = ({ on, set, children }: { on: boolean; set: () => void; children: React.ReactNode }) => <button aria-pressed={on} onClick={set} className={'btn btn-sm ' + (on ? '!border-gold bg-gold/15' : '')}>{children}</button>;

function Flat({ frames, name }: { frames: string[]; name: string }) { // shown when the device has no WebGL
  const [i, set] = useState(0), n = frames.length;
  if (!n) return <div className="grid h-full place-items-center p-8 text-center text-titanium">This device cannot show the 3D view. The specifications on this page still work.</div>;
  return <div className="grid h-full grid-rows-[1fr_auto] gap-3 p-4"><img src={frames[i]} alt={name} className={'h-full min-h-0 w-full object-contain ' + (n < 8 ? 'sway' : '')} />{n > 1 && <input type="range" aria-label={`Rotate ${name}`} min={0} max={n - 1} value={i} onChange={e => set(+e.target.value)} className="w-full accent-racing" />}</div>;
}
const about = (b: Bike) => b.cut.length >= 8 ? `Official ${b.brand} photographs from ${b.cut.length} angles. Drag to turn it yourself, scroll or pinch to zoom.` : b.cut.length > 1 ? `Official ${b.brand} photographs from ${b.cut.length} angles, all that ${b.brand} publishes. Drag to move around it.` : b.cut.length ? `An official ${b.brand} photograph given depth. ${b.brand} does not publish a full 360° set, so it swings instead of turning right round.` : `No official photograph of the ${b.brand} ${b.model} is loaded, so this is an illustrative ${KIND_NAMES[lookFor(b).kind].toLowerCase()} model, not the exact motorcycle.`;
export function Podium({ bike, note = true, tall }: { bike: Bike; note?: boolean; tall?: boolean }) {
  const [auto, setAuto] = useState(true), [s] = useStands([bike]), name = `${bike.brand} ${bike.model}`;
  return <div><div role="group" aria-label={`${name} on a 3D podium`} className={(tall ? 'h-[62svh]' : 'h-[62vh] border border-silver/10') + ' min-h-[380px] overflow-hidden bg-[#0b0d11]'} style={{ borderRadius: tall ? 0 : 4 }}><PodiumScene stand={s} auto={auto} fallback={<Flat frames={bike.cut} name={name} />} /></div>
    {note && <div className={'mt-4 flex flex-wrap items-center justify-between gap-4 ' + (tall ? 'wrap' : '')}><p className="max-w-2xl text-sm">{about(bike)}</p><div className="flex gap-2"><button className="btn btn-sm" onClick={() => setAuto(!auto)}>{auto ? 'Pause' : 'Play'}</button>{!tall && <Link className="btn btn-sm" href={`/motorcycles/${bike.slug}`}>View {bike.model}</Link>}</div></div>}</div>;
}
export function RealSpin({ bikes }: { bikes: Bike[] }) {
  const [i, set] = useState(0), b = bikes[i]; if (!b) return null;
  return <div><div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="Motorcycle">{bikes.map((x, k) => <Chip key={x.slug} on={k === i} set={() => set(k)}>{x.brand} {x.model}</Chip>)}</div><Podium bike={b} /></div>;
}
export function Inspector({ bike, components = false }: { bike?: Bike; components?: boolean }) {
  const [look, setLook] = useState<Look>(bike ? lookFor(bike) : DEFAULTS.sport), [color, setColor] = useState(look.color);
  const [part, setPart] = useState<string | null>(null), [view, setView] = useState('Hero'), [body, setBody] = useState(true), [open, setOpen] = useState(false), [run, setRun] = useState(true), [spin, setSpin] = useState(true);
  const [parts, setParts] = useState<Record<string, { name: string; text: string; spec?: string[] }>>({});
  useEffect(() => { let on = true; import('./three/Scenes').then(m => { if (on) setParts(Object.fromEntries(m.partsFor(look.kind))); }); return () => { on = false; }; }, [look.kind]);
  const P = part ? parts[part] : null, labels = Object.fromEntries(SPEC_LABELS), kind = KIND_NAMES[look.kind].toLowerCase(), paints = PAINTS.some(p => p[1] === look.color) ? PAINTS : [[bike ? `${bike.model} colour` : 'Original', look.color], ...PAINTS];
  const pick = (id: string) => { setPart(id); setSpin(false); };
  const style = (k: Kind) => { setLook(DEFAULTS[k]); setColor(DEFAULTS[k].color); setPart(null); setView('Hero'); setSpin(true); setBody(true); setOpen(false); };
  return <div>
    <p className="mb-4 max-w-3xl border-l-2 border-gold pl-4">{bike?.glb ? `3D model supplied for the ${bike.brand} ${bike.model}.` : bike ? `An illustrative ${kind} model in the ${bike.model}'s colour with ${/^[aeiou]/.test(LAYOUT_NAMES[look.layout]) ? 'an' : 'a'} ${LAYOUT_NAMES[look.layout]}${look.layout === 'ev' ? '' : ' engine'}. It is not an exact copy of the ${bike.brand}: it shows where each component sits. The figures are the real ones for the ${bike.model}.` : 'VÉLORA style models, drawn for this site. They show how each type of motorcycle is built and are not real production models.'}</p>
    {!bike && <div className="mb-3 flex flex-wrap gap-2" role="group" aria-label="Body style">{(Object.keys(KIND_NAMES) as Kind[]).map(k => <Chip key={k} on={look.kind === k} set={() => style(k)}>{KIND_NAMES[k]}</Chip>)}</div>}
    <div className="relative h-[62vh] min-h-[420px] overflow-hidden border border-silver/10 bg-[#0b0d11]" style={{ borderRadius: 4 }}>
      <InspectorScene part={part} view={view} onPart={pick} hotspots={components || !!bike} glb={bike?.glb} auto={spin} {...look} color={color} bodywork={body} open={open} run={run} spin={spin && !part ? 3 : 0} />
      {P && <aside className="glass absolute inset-x-3 bottom-3 p-5 md:right-auto md:w-80" aria-live="polite"><h3>{P.name}</h3><p className="mt-2 text-[.95rem]">{P.text}</p>{bike && P.spec && <dl className="mt-3 grid gap-1 text-sm">{P.spec.map(s => <div key={s}><dt className="inline text-titanium">{labels[s]}: </dt><dd className="inline text-platinum">{bike.spec[s] || 'Not verified'}</dd></div>)}</dl>}<button className="btn btn-sm mt-4" onClick={() => setPart(null)}>Close</button></aside>}</div>
    <div className="mt-4 grid gap-4">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Camera">{VIEW_NAMES.map(v => <Chip key={v} on={!part && view === v} set={() => { setPart(null); setSpin(false); setView(v); }}>{v}</Chip>)}<Chip on={spin} set={() => { setPart(null); setSpin(!spin); }}>Auto rotate</Chip></div>
      {!bike?.glb && <><div className="flex flex-wrap gap-2" role="group" aria-label="Bodywork"><Chip on={!body} set={() => setBody(!body)}>Remove bodywork</Chip><Chip on={open} set={() => { const o = !open; setOpen(o); if (o) { setBody(false); pick('engine'); } }}>Open engine</Chip>{open && <Chip on={!run} set={() => setRun(!run)}>Pause engine</Chip>}
        <span className="flex items-center gap-1 pl-2" role="group" aria-label="Paint">{paints.map(([n, c]) => <button key={c} title={n} aria-label={n} aria-pressed={color === c} onClick={() => setColor(c)} className={'size-9 rounded-full border-2 ' + (color === c ? 'border-gold' : 'border-silver/25')} style={{ background: c }} />)}</span></div>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Components">{Object.entries(parts).map(([id, p]) => <Chip key={id} on={part === id} set={() => { if (id === 'mirrors') { setBody(true); setOpen(false); } pick(id); }}>{p.name}</Chip>)}</div></>}</div>
  </div>;
}
export function RiderTool({ bikes }: { bikes: Bike[] }) {
  const list = bikes.filter(b => b.spec.seat), [slug, setSlug] = useState(list[0]?.slug), [h, setH] = useState(175), [view, setView] = useState('Right');
  const b = list.find(x => x.slug === slug), seat = parseInt(b?.spec.seat || '830'), inseam = Math.round(h * 0.45 * 10);
  const gap = seat - inseam;
  return <div className="grid gap-6 lg:grid-cols-[2fr_1fr]"><div><div className="h-[62vh] min-h-[420px] overflow-hidden border border-silver/10" style={{ borderRadius: 4 }}><RiderScene view={view} height={h} seat={seat} bike={b ?? { slug: '', category: '' }} /></div><div className="mt-4 flex flex-wrap gap-2">{['Right', 'Left', 'Front', 'Rear', 'Top', 'Hero'].map(v => <Chip key={v} on={view === v} set={() => setView(v)}>{v}</Chip>)}</div></div>
    <div className="grid content-start gap-6"><label className="label">Motorcycle<select className="field" value={slug} onChange={e => setSlug(e.target.value)}>{list.map(x => <option key={x.slug} value={x.slug}>{x.brand} {x.model}</option>)}</select></label>
      <label className="label">Rider height: {h} cm<input type="range" min={150} max={200} value={h} onChange={e => setH(+e.target.value)} className="accent-racing" /></label>
      <table className="data"><tbody><tr><th>Seat height</th><td>{b?.spec.seat}</td></tr><tr><th>Weight</th><td>{b?.spec.weight || 'Not verified'}</td></tr><tr><th>Estimated inseam</th><td>{inseam} mm</td></tr></tbody></table>
      <p className="text-lg text-platinum">{gap <= 0 ? 'Likely flat-footed at a stop.' : gap <= 70 ? 'Likely on the balls of the feet at a stop.' : 'Likely tiptoe or one foot at a stop.'}</p>
      <p className="text-sm">The estimate takes inseam as 45% of height and ignores seat width and suspension sag. The red bar marks the selected seat height. The 3D motorcycle is an illustrative {b ? KIND_NAMES[lookFor(b).kind].toLowerCase() : ''} model, not the exact {b?.model}, so handlebar and footpeg positions will differ on the real one.</p></div></div>;
}

export function ShowroomTool({ bikes }: { bikes: Bike[] }) {
  const [sel, set] = useState<number | null>(null), b = sel === null ? null : bikes[sel];
  const stands = useStands(bikes), [tour, setTour] = useState(0);
  useEffect(() => { if (sel !== null) { setTour(sel); return; } const t = setInterval(() => { if (!document.hidden) setTour(x => (x + 1) % bikes.length); }, 9000); return () => clearInterval(t); }, [sel, bikes.length]);
  const go = (d: number) => set(s => s === null ? 0 : (s + d + bikes.length) % bikes.length);
  return <div className="relative h-[100svh] min-h-[600px]"><ShowroomScene stands={stands} sel={sel} live={sel ?? tour} pick={set} />
    <div className="pointer-events-none absolute inset-x-0 bottom-0 p-5 md:p-10"><div className="glass pointer-events-auto max-w-md p-6">{b ? <><p className="text-gold">{b.brand}</p><h2 className="mt-1 !text-3xl">{b.model}</h2><p className="mt-2">{b.description}</p></> : <><h1 className="!text-4xl">The showroom</h1><p className="mt-2">Drag to look around, or pick a wall to bring that motorcycle to the centre. Now turning: {bikes[tour].brand} {bikes[tour].model}.</p></>}
      <div className="mt-5 flex flex-wrap gap-2"><button className="btn btn-sm" onClick={() => go(-1)}>Previous</button><button className="btn btn-sm" onClick={() => go(1)}>Next</button>{b && <><Link className="btn btn-sm btn-red" href={`/motorcycles/${b.slug}`}>Inspect</Link><button className="btn btn-sm" onClick={() => set(null)}>Whole room</button></>}</div></div></div></div>;
}

export function Compare({ bikes, initial }: { bikes: Bike[]; initial: string[] }) {
  const [s, set] = useState<string[]>([0, 1, 2].map(i => initial[i] ?? (initial.length ? '' : [bikes[0]?.slug, bikes[1]?.slug, ''][i] ?? '')));
  const sel = s.map(x => bikes.find(b => b.slug === x)), on = sel.filter(Boolean) as Bike[];
  const n = (v?: string | null) => (v ? parseFloat(v) : NaN);
  const rows: [string, (b: Bike) => string | null, ((b: Bike) => number)?, boolean?][] = [['Engine capacity', b => b.cc ? `${b.cc} cc` : null, b => b.cc ?? NaN], ['Horsepower', b => b.hp ? `${b.hp} hp` : null, b => b.hp ?? NaN], ['Price (USD)', b => money(b.price), b => b.price ?? NaN, true],
    ...SPEC_LABELS.filter(([k]) => !['power', 'colors'].includes(k)).map(([k, t]) => [t, (b: Bike) => b.spec[k] ?? null, k === 'torque' || k === 'tank' ? (b: Bike) => n(b.spec[k]) : undefined] as any)];
  return <div className="mt-10 overflow-x-auto"><table className="data min-w-[720px] table-fixed"><thead><tr><th className="w-44"><span className="sr-only">Specification</span></th>{s.map((v, i) => <th key={i}><select aria-label={`Motorcycle ${i + 1}`} className="field" value={v} onChange={e => set(s.map((x, j) => j === i ? e.target.value : x))}><option value="">Choose a motorcycle</option>{bikes.map(b => <option key={b.slug} value={b.slug} disabled={s.includes(b.slug) && v !== b.slug}>{b.brand} {b.model}</option>)}</select><div className="mt-3 aspect-[16/10] overflow-hidden">{sel[i] && <Photo bike={sel[i]!} />}</div></th>)}</tr></thead>
    <tbody>{rows.map(([t, get, num, low]) => { const vals = num ? on.map(num).filter(x => !isNaN(x)) : [], best = vals.length > 1 && new Set(vals).size > 1 ? (low ? Math.min : Math.max)(...vals) : null; return <tr key={t}><th>{t}</th>{sel.map((b, i) => <td key={i} className={b && best !== null && num!(b) === best ? '!text-gold font-semibold' : ''}>{b ? get(b) || <span className="text-titanium">Not verified</span> : ''}</td>)}</tr>; })}</tbody></table>
    <p className="mt-5 max-w-3xl text-sm">Gold marks the highest figure, or the lowest for price. Weight is not ranked because manufacturers measure it differently: dry, without fuel, or ready to ride.</p></div>;
}
export { Logo };
