import Link from 'next/link';
import { Hero, Inspector, RealSpin } from '@/components/views';
import { Card, Rise } from '@/components/ui';
import { getBikes, getSettings, q } from '@/lib/db';
export default async function Home() {
  const [bikes, s, brands] = await Promise.all([getBikes(), getSettings(), q('select name from brands order by name')]);
  const pick = ['ducati-panigale-v4', 'honda-crf1100l-africa-twin', 'triumph-bonneville-t120'].map(x => bikes.find(b => b.slug === x)).filter(b => !!b);
  const turn = [...bikes].sort((a, b) => Math.min(b.cut.length, 9) - Math.min(a.cut.length, 9)), red = turn.findIndex(b => b.slug === 'ducati-panigale-v4'); if (red > 0) turn.unshift(...turn.splice(red, 1));
  return <><Hero title={s.hero_title} text={s.hero_text} bikes={turn} />
    <section className="wrap py-24"><Rise className="flex flex-wrap items-end justify-between gap-6"><h2 className="max-w-xl">Three ways to leave the city</h2><Link className="btn" href="/motorcycles">All motorcycles</Link></Rise><div className="mt-10 grid gap-5 md:grid-cols-3">{(pick.length ? pick : bikes.slice(0, 3)).map(b => <Card key={b.id} b={b} />)}</div></section>
    {turn.length > 0 && <section className="wrap pb-24"><Rise><h2 className="mb-8 max-w-2xl">Walk around the real thing</h2></Rise><RealSpin bikes={turn} /></section>}
    <section className="border-y border-silver/10 bg-carbon py-24"><div className="wrap"><Rise><h2 className="max-w-2xl">Take it apart without a spanner</h2><p className="mt-4 mb-8 max-w-xl text-lg">Pick a body style, lift off the bodywork, open the engine and watch the pistons move.</p></Rise><Inspector components /></div></section>
    <section className="wrap py-24"><Rise><h2>The marques</h2></Rise><div className="mt-10 grid border-t border-silver/10 sm:grid-cols-2 lg:grid-cols-3">{brands.map(b => <Link key={b.name} href={`/motorcycles?brand=${encodeURIComponent(b.name)}`} className="border-b border-silver/10 py-5 font-display text-2xl text-silver transition-colors hover:text-platinum">{b.name}</Link>)}</div></section>
    <section className="border-t border-silver/10"><div className="wrap flex flex-wrap items-center justify-between gap-8 py-20"><div><h2>Ready to pass yours on?</h2><p className="mt-3 max-w-lg">Send the details and photographs. Every listing is reviewed before it is published.</p></div><Link href="/sell" className="btn btn-red">Sell a motorcycle</Link></div></section></>;
}