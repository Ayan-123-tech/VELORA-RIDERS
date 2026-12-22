import { RiderTool } from '@/components/views';
import { getBikes } from '@/lib/db';
export const metadata = { title: 'Riding position' };
export default async function Page() { return <div className="page"><h1>Riding position</h1><p className="mt-4 mb-8 max-w-xl text-lg">Set your height, choose a motorcycle and see how its seat height is likely to suit you.</p><RiderTool bikes={await getBikes()} /></div>; }