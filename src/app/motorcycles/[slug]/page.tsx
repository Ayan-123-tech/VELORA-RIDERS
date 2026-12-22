import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Inspector, Podium } from '@/components/views';
import { Actions, Card, FavButton, money, Photo } from '@/components/ui-server';
import { getBike, getBikes } from '@/lib/db';
import { SPEC_LABELS } from '@/lib/seed';
type P = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: P) { const b = await getBike((await params).slug); return { title: b ? `${b.brand} ${b.model}` : 'Not found' }; }
export default async function Page({ params }: P) {
  const b = await getBike((await params).slug); if (!b) notFound();
  const all = (await getBikes()).filter(x => x.id !== b.id), rel = [...all.filter(x => x.category === b.category), ...all.filter(x => x.category !== b.category && x.brand === b.brand), ...all].filter((x, i, a) => a.indexOf(x) === i).slice(0, 3);
  const rows = [['Brand', b.brand], ['Model', b.model], ['Year', String(b.year)], ['Engine capacity', b.cc ? `${b.cc} cc` : b.fuel === 'Electric' ? 'Electric' : null], ['Fuel', b.fuel], ...SPEC_LABELS.map(([k, t]) => [t, b.spec[k] ?? null])];
  return <><section className="relative flex min-h-[86svh] flex-col bg-carbon pt-20"><Podium bike={b} tall />
    <div className="wrap flex flex-wrap items-end justify-between gap-6 py-8"><div><p className="text-lg text-gold">{b.brand}</p><h1>{b.model}</h1><p className="mt-3 max-w-xl">{b.description}</p></div><div className="grid gap-3"><p className="font-display text-3xl text-platinum tabular-nums">{money(b.price)}</p><p>{b.status}</p><div className="flex flex-wrap gap-2"><a href="#inquire" className="btn btn-red">Request a quote</a><FavButton slug={b.slug} full /><Link href={`/compare?b=${b.slug}`} className="btn">Compare</Link></div></div></div></section>
    <section className="wrap py-20"><h2 className="mb-8">Inspect it</h2><Inspector bike={b} /></section>
    <section className="wrap grid gap-10 pb-20 lg:grid-cols-[1fr_2fr]"><div><h2>Specifications</h2>{b.source && <p className="mt-4">Source: <a className="text-gold underline underline-offset-4" href={b.source} target="_blank" rel="noreferrer">{b.brand} official page</a></p>}<p className="mt-3 text-sm">“Not verified” means the figure was not confirmed from a manufacturer source.</p></div>
      <table className="data"><tbody>{rows.map(([t, v]) => <tr key={t}><th scope="row" className="w-2/5">{t}</th><td>{v || <span className="text-titanium">Not verified</span>}</td></tr>)}</tbody></table></section>
    {b.photos.length > 0 && <section className="wrap pb-20"><h2 className="mb-8">Gallery</h2><div className="grid gap-4 md:grid-cols-2">{b.photos.map((p, i) => <a key={p} href={p} target="_blank" className="aspect-[16/10] overflow-hidden"><Photo bike={b} i={i} big /></a>)}</div></section>}
    <section className="border-y border-silver/10 bg-carbon py-20"><div className="wrap"><Actions bike={`${b.brand} ${b.model}`} /></div></section>
    <section className="wrap py-20"><h2 className="mb-8">Related motorcycles</h2><div className="grid gap-5 md:grid-cols-3">{rel.map(x => <Card key={x.id} b={x} />)}</div></section></>;
}