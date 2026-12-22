import 'server-only';
import { PGlite } from '@electric-sql/pglite';
import { Pool } from 'pg';
import { randomBytes, scryptSync, timingSafeEqual, createHash } from 'node:crypto';
import { mkdirSync, existsSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { cookies } from 'next/headers';
import { BIKES, BRANDS, CATEGORIES, type Spec } from './seed';

const URL_ = process.env.DATABASE_URL || process.env.POSTGRES_URL;
/** Hosts such as Vercel have no lasting disk: only /tmp can be written, and it is wiped at any time. */
export const HOSTED = !!process.env.VERCEL;
/** Hosted without an online database: the catalogue can be shown, but nothing sent by a visitor could be kept. */
export const SHOW_ONLY = HOSTED && !URL_;
export const DATA = process.env.VELORA_DATA || (HOSTED ? '/tmp/velora' : path.join(process.cwd(), 'data'));
export type Bike = { id: number; slug: string; brand: string; model: string; year: number; category: string; cc: number | null; hp: number | null; price: number | null; fuel: string; status: string; published: boolean; source: string | null; description: string; spec: Spec; photos: string[]; spin: string[]; cut: string[]; glb: string | null };
export type User = { id: number; email: string; role: string };

export const hash = (p: string) => { const s = randomBytes(16); return s.toString('hex') + ':' + scryptSync(p, s, 64).toString('hex'); };
export const verify = (p: string, h: string) => { const [s, k] = h.split(':'); return timingSafeEqual(scryptSync(p, Buffer.from(s, 'hex'), 64), Buffer.from(k, 'hex')); };
export const sha = (t: string) => createHash('sha256').update(t).digest('hex');

const SCHEMA = `
create table if not exists users(id serial primary key,email text unique not null,pass text not null,role text not null default 'editor');
create table if not exists sessions(token text primary key,user_id int references users(id) on delete cascade,expires timestamptz not null);
create table if not exists resets(token text primary key,user_id int references users(id) on delete cascade,expires timestamptz not null);
create table if not exists bikes(id serial primary key,slug text unique not null,brand text not null,model text not null,year int not null,category text not null,cc float8,hp float8,price float8,fuel text not null default 'Petrol',status text not null default 'On request',published boolean not null default true,source text,description text not null default '',spec jsonb not null default '{}');
create table if not exists brands(id serial primary key,name text unique not null,description text not null default '');
create table if not exists categories(id serial primary key,name text unique not null,description text not null default '');
create table if not exists accessories(id serial primary key,name text not null,category text not null,price float8,description text not null default '',source text,status text not null default 'On request',published boolean not null default true);
create table if not exists inquiries(id serial primary key,kind text not null,bike text,name text not null,email text not null,phone text,message text,date text,status text not null default 'New',created timestamptz not null default now());
create table if not exists submissions(id serial primary key,brand text not null,model text not null,year int not null,cc float8,mileage text,condition text not null,price float8 not null,description text not null,name text not null,email text not null,phone text,status text not null default 'Pending',created timestamptz not null default now());
create table if not exists settings(key text primary key,value text not null);
create table if not exists activity(id serial primary key,text text not null,created timestamptz not null default now());`;

type Run = { query: (sql: string, args?: unknown[]) => Promise<{ rows: any[] }> };
type Db = Run & { exec: (sql: string) => Promise<unknown>; transaction: (f: (tx: Run) => Promise<void>) => Promise<unknown> };
function online(url: string): Db {
  const pool = new Pool({ connectionString: url, max: 3, idleTimeoutMillis: 10000, connectionTimeoutMillis: 15000 }); pool.on('error', e => console.error('Database connection lost:', e.message));
  return { query: (t, a) => pool.query(t, a as any[]), exec: t => pool.query(t), transaction: async f => {
    const c = await pool.connect();
    try { await c.query('begin'); await c.query('select pg_advisory_xact_lock(7203200)'); await f({ query: (t, a) => c.query(t, a as any[]) }); await c.query('commit'); } catch (e) { await c.query('rollback').catch(() => {}); throw e; } finally { c.release(); }
  } };
}
async function init(): Promise<Db> {
  let db: Db;
  if (URL_) db = online(URL_); else { mkdirSync(DATA, { recursive: true }); db = new PGlite(path.join(DATA, 'pg')) as unknown as Db; }
  if (URL_) await db.transaction(async tx => { await tx.query(SCHEMA); }); else await db.exec(SCHEMA); // the lock keeps two starting servers from creating tables at once
  const n = async (t: string) => Number((await db.query(`select count(*)::int n from ${t}`)).rows[0].n);
  if (!(await n('settings'))) {
    await db.transaction(async tx => {
      for (const b of BIKES) await tx.query('insert into bikes(slug,brand,model,year,category,cc,hp,price,fuel,source,description,spec) values($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) on conflict do nothing', [b.slug, b.brand, b.model, b.year, b.category, b.cc, b.hp, b.price, b.fuel, b.source, b.description, JSON.stringify(b.spec)]);
      for (const b of BRANDS) await tx.query('insert into brands(name) values($1) on conflict do nothing', [b]);
      for (const c of CATEGORIES) await tx.query('insert into categories(name) values($1) on conflict do nothing', [c]);
      for (const [k, v] of Object.entries({ hero_title: 'Unleash the machine', hero_text: 'Experience engineering, performance, and freedom in every ride.', email: '', phone: '', whatsapp: '', address: '', maps_url: '', instagram: '', youtube: '' })) await tx.query('insert into settings values($1,$2) on conflict do nothing', [k, v]);
    });
  }
  if (!(await n('users'))) {
    const { ADMIN_EMAIL: e, ADMIN_PASSWORD: p } = process.env;
    if (e && p) await db.query("insert into users(email,pass,role) values($1,$2,'admin') on conflict do nothing", [e.toLowerCase(), hash(p)]);
    else console.warn('No admin created: set ADMIN_EMAIL and ADMIN_PASSWORD in .env.local');
  }
  return db;
}
const g = globalThis as unknown as { __db?: Promise<Db> };
export async function q<T = any>(sql: string, args: unknown[] = []): Promise<T[]> {
  g.__db ??= init().catch(e => { g.__db = undefined; throw e; });
  return (await (await g.__db).query(sql, args)).rows as T[];
}
export const log = (t: string) => q('insert into activity(text) values($1)', [t]);

export const IMG = /^[\w-]+\.(jpe?g|png|webp|avif)$/i;
export function files(dir: string) {
  const d = path.join(DATA, 'photos', dir);
  return existsSync(d) ? readdirSync(d).filter(f => IMG.test(f)).sort((a, b) => a.localeCompare(b, 'en', { numeric: true })).map(f => `/api/photo/${dir}/${f}`) : [];
}
const stamped = (d: string) => { const f = files(d); return f.length ? f.map(u => `${u}?v=${Math.round(statSync(path.join(DATA, 'photos', d)).mtimeMs)}`) : f; }; // new cut-outs are never mixed with cached old ones
const deco = (b: any): Bike => { const photos = files(b.slug), spin = files(b.slug + '/360'); return { ...b, photos: photos.length ? photos : spin.slice(0, 1), spin, cut: stamped(b.slug + '/cut'), glb: existsSync(path.join(DATA, 'models', b.slug + '.glb')) ? `/api/model/${b.slug}` : null }; };
export const getBikes = async (all = false) => (await q(`select * from bikes ${all ? '' : 'where published'} order by brand,model`)).map(deco);
export const getBike = async (slug: string) => { const [b] = await q('select * from bikes where slug=$1 and published', [slug]); return b ? deco(b) : null; };
export const getSettings = async () => Object.fromEntries((await q('select * from settings')).map(r => [r.key, r.value])) as Record<string, string>;

export async function currentUser(): Promise<User | null> {
  const t = (await cookies()).get('velora_session')?.value;
  if (!t) return null;
  return (await q<User>('select u.id,u.email,u.role from sessions s join users u on u.id=s.user_id where s.token=$1 and s.expires>now()', [sha(t)]))[0] ?? null;
}
