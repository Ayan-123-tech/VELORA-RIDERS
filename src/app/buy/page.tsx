import Link from 'next/link';
import { Card, InquiryForm } from '@/components/ui';
import { getBikes } from '@/lib/db';
export const metadata = { title: 'Buy a motorcycle' };
export default async function Page() { const all = (await getBikes()).filter(b => b.status !== 'Sold'), priced = all.filter(b => b.price != null);
  return <div className="page"><h1>Buy a motorcycle</h1><div className="mt-10 grid gap-12 lg:grid-cols-2"><p className="max-w-lg text-lg">Pick a motorcycle and send an inquiry. The showroom replies with availability and a price. No payment is taken on this site.</p><InquiryForm kind="Purchase" bikes={all.map(b => `${b.brand} ${b.model}`)} /></div>
    <div className="mt-20 mb-8 flex flex-wrap items-end justify-between gap-4"><h2>With a listed price</h2><Link className="btn" href="/motorcycles">Browse everything</Link></div><div className="grid gap-5 md:grid-cols-3">{priced.map(b => <Card key={b.id} b={b} />)}</div></div>; }