import { redirect } from 'next/navigation';
import { Admin } from '@/components/admin';
import { currentUser } from '@/lib/db';
export const metadata = { title: 'Admin' };
export default async function Page() { const u = await currentUser(); if (!u) redirect('/admin/login'); return <Admin me={u} />; }
