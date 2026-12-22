'use client';
import { useEffect, useRef, useState } from 'react';
import type { Song } from '@/lib/song';

const KEY = 'velora-music';
/** Background music. Browsers only allow sound after a click or key press, so it begins with the visitor's first one unless they turned it off. */
export function Music({ track }: { track: string | null }) {
  const [on, setOn] = useState(false), song = useRef<Song | null>(null), file = useRef<HTMLAudioElement | null>(null), want = useRef(false);
  const run = async (v: boolean) => {
    want.current = v; setOn(v);
    if (track) { const a = file.current ??= Object.assign(new Audio(track), { loop: true, volume: 0.55 }); if (v) await a.play().catch(() => { if (want.current) { want.current = false; setOn(false); } }); else a.pause(); return; }
    if (!v) { song.current?.stop(); return; }
    const { Song } = await import('@/lib/song'); song.current ??= new Song(); if (want.current) song.current.start();
  };
  const go = useRef(run); go.current = run;
  useEffect(() => {
    let off = false; try { off = localStorage.getItem(KEY) === 'off'; } catch { /* storage blocked */ }
    const first = (e: Event) => { if ((e.target as Element | null)?.closest?.('[data-music]')) return stop(); if (e instanceof KeyboardEvent && ['Tab', 'Shift', 'Control', 'Alt', 'Escape'].includes(e.key)) return; stop(); void go.current(true); };
    const stop = () => { removeEventListener('click', first, true); removeEventListener('keydown', first, true); };
    if (!off) { addEventListener('click', first, true); addEventListener('keydown', first, true); }
    const vis = () => { if (!want.current) return; if (document.hidden) { song.current?.stop(); file.current?.pause(); } else if (file.current) void file.current.play().catch(() => {}); else song.current?.start(); };
    document.addEventListener('visibilitychange', vis);
    return () => { stop(); document.removeEventListener('visibilitychange', vis); want.current = false; song.current?.stop(); file.current?.pause(); };
  }, []);
  return <button data-music type="button" aria-pressed={on} aria-label={on ? 'Turn music off' : 'Turn music on'} onClick={() => { try { localStorage.setItem(KEY, on ? 'off' : 'on'); } catch { /* storage blocked */ } void run(!on); }} className="glass fixed right-4 bottom-4 z-[60] group flex h-12 min-w-12 items-center justify-center px-3.5 font-display text-sm text-platinum">
    <span className={'bars ' + (on ? 'on' : '')} aria-hidden><i /><i /><i /><i /></span><span className="max-w-0 overflow-hidden whitespace-nowrap transition-all duration-300 group-hover:ml-3 group-hover:max-w-24 group-focus-visible:ml-3 group-focus-visible:max-w-24">{on ? 'Music on' : 'Music off'}</span></button>;
}