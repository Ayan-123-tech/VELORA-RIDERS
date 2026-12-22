import { ShowroomTool } from '@/components/views';
import { getBikes } from '@/lib/db';
export const metadata = { title: '3D showroom' };
export default async function Page() { return <ShowroomTool bikes={(await getBikes()).sort((a, b) => Math.min(b.cut.length, 9) - Math.min(a.cut.length, 9) || Number(!!b.photos.length) - Number(!!a.photos.length))} />; }