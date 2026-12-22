import { Inspector, RealSpin } from '@/components/views';
import { getBikes } from '@/lib/db';
export const metadata = { title: '3D exterior' };
export default async function Page() {
  const real = (await getBikes()).sort((a, b) => Math.min(b.cut.length, 9) - Math.min(a.cut.length, 9));
  return <div className="page"><h1>Walk around the machine</h1><p className="mt-4 mb-8 max-w-xl text-lg">Every motorcycle in the collection, turning on the podium. Further down, take a style model apart and click any component.</p>{!!real.length && <section className="mb-20"><RealSpin bikes={real} /></section>}<h2 className="mb-6">Eight body styles in 3D</h2><Inspector components /></div>;
}