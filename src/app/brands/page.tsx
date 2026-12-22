import Link from 'next/link';
import { Photo, Rise } from '@/components/ui';
import { getBikes, q } from '@/lib/db';
export const metadata = { title: 'Brands' };
export default async function Page() {
  const [bikes, brands] = await Promise.all([getBikes(), q('select * from brands order by name')]);
  return <div className="page"><h1>Brands</h1><div className="mt-14 grid gap-16">{brands.map(b => { const l = bikes.filter(x => x.brand === b.name); return <Rise key={b.id}><section className="grid items-center gap-8 border-t border-silver/10 pt-8 lg:grid-cols-[1fr_2fr]"><div><h2>{b.name}</h2>{b.description && <p className="mt-3">{b.description}</p>}<p className="mt-3">{l.length ? l.map(x => x.model).join(', ') : 'Nothing listed right now.'}</p><Link className="btn mt-6" href={`/motorcycles?brand=${encodeURIComponent(b.name)}`}>View {b.name}</Link></div>
    <div className={'grid gap-4 ' + (l.length > 1 ? 'sm:grid-cols-2' : '')}>{l.slice(0, 2).map(x => <Link key={x.id} href={`/motorcycles/${x.slug}`} className="aspect-[16/9] overflow-hidden"><Photo bike={x} /></Link>)}</div></section></Rise>; })}</div></div>;
}