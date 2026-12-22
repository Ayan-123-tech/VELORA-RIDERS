import { redirect } from 'next/navigation';
import { Login } from '@/components/admin';
import { currentUser } from '@/lib/db';
export const metadata = { title: 'Admin sign in' };
export default async function Page() { if (await currentUser()) redirect('/admin'); return <Login />; }
