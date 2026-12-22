'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { AnimatePresence, motion, MotionConfig } from 'framer-motion';
import type { Bike } from '@/lib/db';
import { money } from '@/lib/money';
import { Music } from './music';

export { money };
export const Logo = ({ s = 34 }: { s?: number }) => <svg width={s} height={s * 0.82} viewBox="0 0 100 82" aria-hidden><defs><linearGradient id="vm" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#fff" /><stop offset=".45" stopColor="#8d9399" /><stop offset="1" stopColor="#e4e6e8" /></linearGradient></defs><path d="M0 0h18l34 62-8 18z" fill="url(#vm)" /><path d="M100 0H78L50 50l9 20z" fill="#C1121F" /></svg>;

const NAV = [['Motorcycles', '/motorcycles'], ['Brands', '/brands'], ['Showroom', '/showroom'], ['Compare', '/compare'], ['Sell', '/sell'], ['Contact', '/contact']];
const MORE = [['Categories', '/categories'], ['3D exterior', '/experience'], ['Component explorer', '/components'], ['Riding position', '/riding-position'], ['Buy', '/buy'], ['Accessories', '/accessories'], ['About', '/about']];
export function Shell({ children, track }: { children: ReactNode; track: string | null }) {
  const path = usePathname(), [open, setOpen] = useState(false), [solid, setSolid] = useState(false);
  useEffect(() => { const f = () => setSolid(scrollY > 20); f(); addEventListener('scroll', f, { passive: true }); return () => removeEventListener('scroll', f); }, []);
  useEffect(() => setOpen(false), [path]);
  useEffect(() => { const k = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false); addEventListener('keydown', k); return () => removeEventListener('keydown', k); }, []);
  if (path.startsWith('/admin')) return <>{children}</>;
  return <MotionConfig reducedMotion="never">
    <header className={"fixed inset-x-0 top-0 z-40 transition-colors duration-300 " + (solid || open || path === "/showroom" ? "bg-obsidian" : "bg-gradient-to-b from-obsidian/80 to-transparent")}><div className="wrap flex h-20 items-center justify-between">
      <Link href="/" className="flex items-center gap-3 font-display text-lg text-platinum" aria-label="VÉLORA RIDES home"><Logo /><span>VÉLORA RIDES</span></Link>
      <nav className="hidden gap-7 lg:flex" aria-label="Main">{NAV.map(([t, h]) => <Link key={h} href={h} aria-current={path.startsWith(h) ? 'page' : undefined} className={'nav-link ' + (path.startsWith(h) ? '!text-platinum underline decoration-racing decoration-2 underline-offset-8' : '')}>{t}</Link>)}</nav>
      <button className="btn btn-sm" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? 'Close' : 'Menu'}</button></div></header>
    <AnimatePresence>{open && <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-30 overflow-y-auto bg-obsidian/[.98] pt-28 pb-10"><nav className="wrap grid gap-x-10 sm:grid-cols-2" aria-label="All pages">{[...NAV, ...MORE].map(([t, h]) => <Link key={h} href={h} onClick={() => setOpen(false)} className="border-b border-silver/10 py-3 font-display text-2xl text-platinum hover:text-gold">{t}</Link>)}</nav></motion.div>}</AnimatePresence>
    <motion.main key={path} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.45 }} className="min-h-screen">{children}</motion.main>
    <footer className="border-t border-silver/10 bg-carbon"><div className="wrap grid gap-8 py-12 md:grid-cols-[2fr_1fr_1fr]">
      <div className="max-w-md"><p className="font-display text-xl text-platinum">VÉLORA RIDES</p><p className="mt-2">Engineered to move. Designed to inspire.</p><p className="mt-5 text-sm text-titanium">Demonstration site. Not affiliated with any manufacturer. Brand names and photographs belong to their owners.</p></div>
      <div className="grid content-start gap-2">{MORE.slice(0, 4).map(([t, h]) => <Link key={h} href={h} className="nav-link">{t}</Link>)}</div><div className="grid content-start gap-2">{MORE.slice(4).map(([t, h]) => <Link key={h} href={h} className="nav-link">{t}</Link>)}<Link href="/admin" className="nav-link">Admin</Link></div></div></footer>
    <Music track={track} />
  </MotionConfig>;
}
export const Rise = ({ children, className }: { children: ReactNode; className?: string }) => <motion.div className={className} initial={{ y: 28 }} whileInView={{ y: 0 }} viewport={{ once: true, margin: '-60px' }} transition={{ duration: 0.7, ease: [0.2, 0.8, 0.2, 1] }}>{children}</motion.div>;

export function Photo({ bike, i = 0, className = '', big }: { big?: boolean; bike: Pick<Bike, 'brand' | 'model' | 'photos' | 'source'>; i?: number; className?: string }) {
  const src = bike.photos[i];
  return src ? <img src={src + (big ? '?w=1280' : '?w=640')} decoding="async" alt={`${bike.brand} ${bike.model}`} loading="lazy" className={'h-full w-full bg-[#e8e9ea] object-contain ' + className} />
    : <div className={'flex h-full w-full flex-col justify-end bg-gradient-to-br from-[#23282e] to-carbon p-5 ' + className}><span className="font-display text-2xl text-silver/80">{bike.model}</span><span className="text-sm text-titanium">Official photograph not loaded yet</span></div>;
}

const KEY = 'velora-favs';
export function useFavs() {
  const [f, set] = useState<string[]>([]);
  useEffect(() => { const r = () => { try { set(JSON.parse(localStorage.getItem(KEY) || '[]')); } catch { set([]); } }; r(); addEventListener('velora-favs', r); return () => removeEventListener('velora-favs', r); }, []);
  return { favs: f, toggle: (s: string) => { localStorage.setItem(KEY, JSON.stringify(f.includes(s) ? f.filter(x => x !== s) : [...f, s])); dispatchEvent(new Event('velora-favs')); } };
}
export function FavButton({ slug, full }: { slug: string; full?: boolean }) {
  const { favs, toggle } = useFavs(), on = favs.includes(slug);
  return <button className={full ? 'btn' : 'btn btn-sm'} aria-pressed={on} onClick={() => toggle(slug)}>{on ? 'Saved' : full ? 'Save to favourites' : 'Save'}</button>;
}
function Turn({ b }: { b: Bike }) { // plays the photographs of this motorcycle while the pointer is on its card
  const [i, set] = useState(0), n = b.cut.length;
  useEffect(() => { if (n < 8) return; const im = b.cut.map(s => Object.assign(new Image(), { src: s })); let k = 0; const t = setInterval(() => { if (im[(k + 1) % n].complete) set(k = (k + 1) % n); }, 1900 / Math.min(n, 24)); return () => clearInterval(t); }, [b.cut, n]);
  return <span className="absolute inset-0 block bg-gradient-to-b from-[#e8e9ea] to-[#b9bdc2] p-3"><img src={b.cut[i]} alt="" className={'h-full w-full object-contain ' + (n < 8 ? 'sway' : '')} /></span>;
}
export function Card({ b }: { b: Bike }) {
  const [hot, setHot] = useState(false), a = { onPointerEnter: () => setHot(true), onPointerLeave: () => setHot(false), onFocus: () => setHot(true), onBlur: () => setHot(false) };
  return <article {...a} className="group flex flex-col overflow-hidden border border-silver/10 bg-carbon transition-colors hover:border-silver/35" style={{ borderRadius: 4 }}>
    <Link href={`/motorcycles/${b.slug}`} className="relative block aspect-[16/10] overflow-hidden"><Photo bike={b} />{hot && b.cut.length > 0 && <Turn b={b} />}</Link>
    <div className="flex flex-1 flex-col p-5"><p className="text-sm text-gold">{b.brand}</p><h3 className="mt-1"><Link href={`/motorcycles/${b.slug}`}>{b.model}</Link></h3>
      <p className="mt-2 text-sm">{[b.year, b.cc && `${b.cc} cc`, b.hp && `${b.hp} hp`, b.category].filter(Boolean).join(', ')}</p>
      <div className="mt-auto flex items-center justify-between pt-5"><div><p className="text-platinum tabular-nums">{money(b.price)}</p><p className="text-sm text-titanium">{b.status}</p></div><FavButton slug={b.slug} /></div></div></article>;
}

export async function send(url: string, method: string, body?: unknown) {
  const form = body instanceof FormData;
  try {
    const r = await fetch(url, { method, headers: form || !body ? undefined : { 'content-type': 'application/json' }, body: form ? body : body ? JSON.stringify(body) : undefined });
    const d = await r.json().catch(() => ({})); return r.ok ? null : (d.error as string) || 'Request failed';
  } catch { return 'Could not reach the server'; }
}
type F = { n: string; t: string; type?: string; opts?: string[]; opt?: boolean; wide?: boolean; ph?: string };
export function Form({ fields, submit, done, action }: { fields: F[]; submit: string; done: string; action: (f: FormData) => Promise<string | null> }) {
  const [st, set] = useState<{ busy?: boolean; err?: string; ok?: boolean }>({}), msg = useRef<HTMLParagraphElement>(null);
  const go = async (e: FormEvent<HTMLFormElement>) => { e.preventDefault(); const el = e.currentTarget; set({ busy: true }); const er = await action(new FormData(el)); if (er) set({ err: er }); else { set({ ok: true }); el.reset(); } msg.current?.focus(); };
  return <form onSubmit={go} className="grid gap-4 sm:grid-cols-2">
    {fields.map(f => <label key={f.n} className={'label ' + (f.wide || f.type === 'area' ? 'sm:col-span-2' : '')}><span>{f.t}{f.opt && <span className="text-titanium"> (optional)</span>}</span>
      {f.opts ? <select name={f.n} className="field" required={!f.opt}>{f.opts.map(o => <option key={o}>{o}</option>)}</select> : f.type === 'area' ? <textarea name={f.n} rows={4} required={!f.opt} className="field" /> : <input name={f.n} type={f.type || 'text'} step="any" required={!f.opt} placeholder={f.ph} className="field" {...(f.type === 'file' ? { multiple: true, accept: 'image/jpeg,image/png,image/webp,image/avif' } : {})} />}</label>)}
    <div className="sm:col-span-2"><button className="btn btn-red" disabled={st.busy}>{st.busy ? 'Sending…' : submit}</button><p ref={msg} tabIndex={-1} role="status" className={'mt-3 min-h-6 outline-none ' + (st.err ? 'text-[#ff7c85]' : 'text-gold')}>{st.err || (st.ok && done)}</p></div></form>;
}
export function InquiryForm({ kind, bike, bikes }: { kind: string; bike?: string; bikes?: string[] }) {
  return <Form submit={{ Quote: 'Request a quote', Viewing: 'Book a viewing', Purchase: 'Send purchase inquiry' }[kind] ?? 'Send message'} done="Received. The showroom team can now see your request."
    fields={[...(bikes ? [{ n: 'bike', t: 'Motorcycle', opts: bikes, wide: true }] : []), { n: 'name', t: 'Name' }, { n: 'email', t: 'Email', type: 'email' }, { n: 'phone', t: 'Phone', type: 'tel', opt: true }, ...(kind === 'Viewing' ? [{ n: 'date', t: 'Preferred date', type: 'date' }] : []), { n: 'message', t: 'Message', type: 'area', opt: kind !== 'Contact' }]}
    action={f => send('/api/inquiry', 'POST', { ...Object.fromEntries(f), kind, ...(bike ? { bike } : {}) })} />;
}
export function Actions({ bike }: { bike: string }) {
  const [k, set] = useState('Quote');
  return <div id="inquire" className="grid gap-8 lg:grid-cols-[1fr_2fr]"><div><h2>Talk to the showroom</h2><div className="mt-6 grid gap-2" role="group" aria-label="Request type">{[['Quote', 'Request a quote'], ['Viewing', 'Book a viewing'], ['Dealer contact', 'Contact dealer'], ['Purchase', 'Buy this motorcycle']].map(([v, t]) => <button key={v} aria-pressed={k === v} onClick={() => set(v)} className={'btn !justify-start ' + (k === v ? '!border-gold bg-gold/10' : '')}>{t}</button>)}</div></div><InquiryForm key={k} kind={k} bike={bike} /></div>;
}
