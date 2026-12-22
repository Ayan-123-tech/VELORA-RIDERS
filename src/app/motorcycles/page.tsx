import { Catalog } from '@/components/views';
import { getBikes, q } from '@/lib/db';
export const metadata = { title: 'Motorcycles' };
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const sp = await searchParams, [bikes, br, ca] = await Promise.all([getBikes(), q('select name from brands order by name'), q('select name from categories order by id')]);
  const initial = Object.fromEntries(['brand', 'category', 'q'].filter(k => typeof sp[k] === 'string').map(k => [k, sp[k]]));
  return <div className="page"><h1>Motorcycles</h1><p className="mt-4 max-w-2xl text-lg">Specifications come from manufacturer pages, linked on every motorcycle. Where a figure could not be confirmed, the page says so.</p><Catalog key={JSON.stringify(initial)} bikes={bikes} brands={br.map(x => x.name)} categories={ca.map(x => x.name)} initial={initial} /></div>;
}