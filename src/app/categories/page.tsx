import Link from 'next/link';
import { Photo } from '@/components/ui';
import { getBikes, q } from '@/lib/db';
export const metadata = { title: 'Categories' };
export default async function Page() {
  const [bikes, cats] = await Promise.all([getBikes(), q('select * from categories order by id')]);
  return <div className="page"><h1>Categories</h1><div className="mt-12 grid gap-5 md:grid-cols-2">{cats.map(c => { const l = bikes.filter(b => b.category === c.name); return <Link key={c.id} href={`/motorcycles?category=${encodeURIComponent(c.name)}`} className="group border border-silver/10 bg-carbon transition-colors hover:border-gold"><div className="aspect-[16/8] overflow-hidden">{l[0] && <Photo bike={l.find(x => x.photos.length) ?? l[0]} />}</div><div className="flex items-baseline justify-between p-6"><h2 className="!text-3xl">{c.name}</h2><span>{l.length} listed</span></div>{c.description && <p className="px-6 pb-6">{c.description}</p>}</Link>; })}</div></div>;
}