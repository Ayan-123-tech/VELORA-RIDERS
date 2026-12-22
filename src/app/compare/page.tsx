import { Compare } from '@/components/views';
import { getBikes } from '@/lib/db';
export const metadata = { title: 'Compare' };
export default async function Page({ searchParams }: { searchParams: Promise<{ b?: string }> }) { const b = (await searchParams).b; return <div className="page"><h1>Compare</h1><p className="mt-4 max-w-xl text-lg">Put two or three motorcycles side by side.</p><Compare bikes={await getBikes()} initial={typeof b === 'string' ? b.split(',') : []} /></div>; }