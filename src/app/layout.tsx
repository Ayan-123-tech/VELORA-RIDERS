import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { Shell } from '@/components/ui';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { DATA } from '@/lib/db';
import './globals.css';
export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: { default: 'VÉLORA RIDES', template: '%s | VÉLORA RIDES' }, description: 'Engineered to move. Designed to inspire. A 3D motorcycle showroom and marketplace.' };
export default function Layout({ children }: { children: ReactNode }) { return <html lang="en"><body><Shell track={existsSync(path.join(DATA, 'music', 'song.mp3')) ? '/api/music' : null}>{children}</Shell></body></html>; }