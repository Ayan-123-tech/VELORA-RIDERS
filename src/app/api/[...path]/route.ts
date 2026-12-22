import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { randomBytes } from 'node:crypto';
import { cp, mkdir, readFile, rename, rm, stat, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { q, sha, hash, verify, currentUser, log, DATA, IMG, files, getBikes, HOSTED, SHOW_ONLY, type User } from '@/lib/db';

type Ctx = { params: Promise<{ path: string[] }> };
const ok = (d: unknown = { ok: true }) => NextResponse.json(d);
const err = (m: string, s = 400) => NextResponse.json({ error: m }, { status: s });
const SLUG = /^[a-z0-9-]{1,100}$/;
const slugify = (s: string) => s.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 80);

const txt = (n = 200) => z.string().trim().max(n);
const req = (n = 200) => txt(n).min(1);
const num = z.preprocess(v => (v === '' || v == null ? null : Number(v)), z.number().min(0).max(1e9).nullable());
const year = z.coerce.number().int().min(1885).max(2100);
const url = z.union([z.literal(''), z.url({ protocol: /^https?$/ })]).nullable().optional();
const person = { name: req(), email: z.email(), phone: txt(40).optional() };

const Inquiry = z.object({ kind: z.enum(['Quote', 'Viewing', 'Dealer contact', 'Purchase', 'Contact']), bike: txt().optional(), date: txt(40).optional(), message: txt(3000).optional(), ...person });
const Submission = z.object({ brand: req(), model: req(), year, cc: num, mileage: txt(60).optional(), condition: z.enum(['New', 'Excellent', 'Good', 'Fair']), price: z.coerce.number().positive().max(1e9), description: req(4000), ...person });
const Password = z.string().min(10, 'Password needs at least 10 characters').max(200);

const status = z.enum(['Available', 'On request', 'Sold']);
const TABLES: Record<string, z.ZodObject<any>> = {
  bikes: z.object({ slug: z.string().regex(SLUG).optional(), brand: req(), model: req(), year, category: req(), cc: num, hp: num, price: num, fuel: req(40), status, published: z.boolean(), source: url, description: txt(5000), spec: z.record(z.string().max(40), z.string().max(400).nullable()) }),
  brands: z.object({ name: req(), description: txt(2000) }),
  categories: z.object({ name: req(), description: txt(2000) }),
  accessories: z.object({ name: req(), category: req(), price: num, description: txt(3000), source: url, status, published: z.boolean() }),
  inquiries: z.object({ status: z.enum(['New', 'In progress', 'Closed']) }),
};

const hits = new Map<string, number[]>();
function limited(key: string, max: number, ms = 600000) {
  const now = Date.now(), a = (hits.get(key) ?? []).filter(t => now - t < ms);
  a.push(now); hits.set(key, a);
  if (hits.size > 5000) hits.clear();
  return a.length > max;
}
const kind = (b: Buffer) => b[0] === 0xff && b[1] === 0xd8 ? 'jpg' : b.subarray(1, 4).toString() === 'PNG' ? 'png' : b.subarray(0, 4).toString() === 'RIFF' && b.subarray(8, 12).toString() === 'WEBP' ? 'webp' : b.subarray(4, 12).toString() === 'ftypavif' ? 'avif' : null;
const NO_DISK = 'Uploads are not available on this hosted site yet';
async function readPhotos(list: File[], max: number) {
  if (HOSTED && list.length) throw new Error(NO_DISK);
  if (list.length > max) throw new Error(`At most ${max} photos`);
  return Promise.all(list.map(async f => {
    if (f.size > 8e6) throw new Error('Each photo must be under 8 MB');
    const b = Buffer.from(await f.arrayBuffer()), k = kind(b);
    if (!k) throw new Error('Photos must be JPG, PNG, WebP or AVIF');
    return { b, k };
  }));
}
async function savePhotos(dir: string, ph: { b: Buffer; k: string }[]) {
  if (!ph.length) return;
  const d = path.join(DATA, 'photos', dir); await mkdir(d, { recursive: true });
  await Promise.all(ph.map((p, i) => writeFile(path.join(d, `u${Date.now()}-${i}.${p.k}`), p.b)));
}

export async function GET(r: NextRequest, { params }: Ctx) {
  const p = (await params).path;
  if (p[0] === 'photo') {
    const f = p.at(-1)!, dirs = p.slice(1, -1);
    if (!IMG.test(f) || !dirs.length || dirs.length > 2 || !dirs.every(d => SLUG.test(d))) return err('Not found', 404);
    if (dirs[0].startsWith('submission-') && !(await currentUser())) return err('Not found', 404);
    try {
      const ext = f.split('.').pop()!.toLowerCase();
      const w = Number(r.nextUrl.searchParams.get('w')), src = path.join(DATA, 'photos', ...dirs, f);
      if ((w === 640 || w === 1280) && !dirs[0].startsWith('submission-')) { // smaller copy for cards and walls, made once
        const st = await stat(src), dir = path.join(DATA, 'cache'), small = path.join(dir, `${dirs.join('_')}_${f}_${w}_${Math.round(st.mtimeMs)}.webp`); let b: Buffer;
        try { b = await readFile(small); } catch { b = await sharp(src).rotate().resize({ width: w, withoutEnlargement: true }).webp({ quality: 82 }).toBuffer(); await mkdir(dir, { recursive: true }); const tmp = small + randomBytes(4).toString('hex'); await writeFile(tmp, b); await rename(tmp, small); }
        return new NextResponse(new Uint8Array(b), { headers: { 'content-type': 'image/webp', 'cache-control': 'public, max-age=3600', 'x-content-type-options': 'nosniff' } });
      }
      return new NextResponse(new Uint8Array(await readFile(src)), { headers: { 'content-type': 'image/' + (ext === 'jpg' ? 'jpeg' : ext), 'cache-control': dirs[0].startsWith('submission-') ? 'private, no-store' : 'public, max-age=3600', 'x-content-type-options': 'nosniff' } });
    } catch { return err('Not found', 404); }
  }
  if (p[0] === 'music' && p.length === 1) {
    try {
      const b = new Uint8Array(await readFile(path.join(DATA, 'music', 'song.mp3'))), g = /^bytes=(\d+)-(\d*)$/.exec(r.headers.get('range') ?? ''), h: Record<string, string> = { 'content-type': 'audio/mpeg', 'accept-ranges': 'bytes', 'cache-control': 'no-cache', 'x-content-type-options': 'nosniff' };
      if (!g) return new NextResponse(b, { headers: h });
      const from = +g[1], to = Math.min(g[2] ? +g[2] : b.length - 1, b.length - 1); if (from > to) return new NextResponse(null, { status: 416, headers: { 'content-range': `bytes */${b.length}` } });
      return new NextResponse(b.slice(from, to + 1), { status: 206, headers: { ...h, 'content-range': `bytes ${from}-${to}/${b.length}` } });
    } catch { return err('Not found', 404); }
  }
  if (p[0] === 'model' && SLUG.test(p[1] ?? '')) {
    try { return new NextResponse(new Uint8Array(await readFile(path.join(DATA, 'models', p[1] + '.glb'))), { headers: { 'content-type': 'model/gltf-binary' } }); } catch { return err('Not found', 404); }
  }
  if (p[0] === 'admin') {
    if (!(await currentUser())) return err('Sign in required', 401);
    if (p[1] === 'all') {
      const [bikes, brands, categories, accessories, inquiries, submissions, settings, activity, users] = await Promise.all([getBikes(true), ...['brands order by name', 'categories order by id', 'accessories order by id', 'inquiries order by id desc', 'submissions order by id desc', 'settings order by key', 'activity order by id desc limit 20'].map(t => q('select * from ' + t)), q('select id,email,role from users order by id')]);
      return ok({ bikes, brands, categories, accessories, inquiries, submissions: submissions.map((s: any) => ({ ...s, photos: files('submission-' + s.id) })), settings, activity, users });
    }
  }
  return err('Not found', 404);
}

async function handle(r: NextRequest, { params }: Ctx) {
  const p = (await params).path, m = r.method;
  const origin = r.headers.get('origin');
  if (origin && new URL(origin).host !== r.headers.get('host')) return err('Bad origin', 403);
  if (SHOW_ONLY) return err('This online demo has no database connected yet, so nothing can be sent or saved', 503);
  try {
    const u = await currentUser();
    if (p[0] === 'admin') {
      if (!u) return err('Sign in required', 401);
      return await admin(r, m, p.slice(1), u);
    }
    if (m !== 'POST') return err('Not allowed', 405);
    if (p[0] === 'inquiry') {
      if (limited('form', 60)) return err('Too many requests, try again later', 429);
      const d = Inquiry.parse(await r.json());
      if (d.kind === 'Viewing' && !(Date.parse(d.date ?? '') >= Date.now() - 864e5)) return err('Choose a date from today onwards');
      await q('insert into inquiries(kind,bike,name,email,phone,message,date) values($1,$2,$3,$4,$5,$6,$7)', [d.kind, d.bike, d.name, d.email, d.phone, d.message, d.date]);
      await log(`${d.kind} request received${d.bike ? ' for ' + d.bike : ''}`);
      return ok();
    }
    if (p[0] === 'sell') {
      if (limited('sell', 30)) return err('Too many requests, try again later', 429);
      const f = await r.formData();
      const d = Submission.parse(Object.fromEntries([...f].filter(([, v]) => typeof v === 'string')));
      const ph = await readPhotos((f.getAll('photos') as File[]).filter(x => x.size), 6);
      const [s] = await q('insert into submissions(brand,model,year,cc,mileage,condition,price,description,name,email,phone) values($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) returning id', [d.brand, d.model, d.year, d.cc, d.mileage, d.condition, d.price, d.description, d.name, d.email, d.phone]);
      await savePhotos('submission-' + s.id, ph);
      await log(`Listing submitted: ${d.brand} ${d.model}`);
      return ok();
    }
    if (p[0] === 'login') {
      const { email, password } = z.object({ email: txt(), password: z.string().max(200) }).parse(await r.json());
      if (limited('login:' + email.toLowerCase(), 8)) return err('Too many attempts, wait 10 minutes', 429);
      const [x] = await q('select * from users where email=$1', [email.toLowerCase()]);
      if (!verify(password, x?.pass ?? DUMMY) || !x) return err('Email or password is incorrect', 401);
      const t = randomBytes(32).toString('hex');
      await q('delete from sessions where expires<now()');
      await q("insert into sessions values($1,$2,now()+interval '12 hours')", [sha(t), x.id]);
      const res = ok(); res.cookies.set('velora_session', t, { httpOnly: true, sameSite: 'lax', path: '/', maxAge: 43200, secure: r.nextUrl.protocol === 'https:' });
      return res;
    }
    if (p[0] === 'logout') {
      const t = r.cookies.get('velora_session')?.value; if (t) await q('delete from sessions where token=$1', [sha(t)]);
      const res = ok(); res.cookies.delete('velora_session'); return res;
    }
    if (p[0] === 'reset-request') {
      if (limited('reset', 5)) return err('Too many requests, try again later', 429);
      const { email } = z.object({ email: z.email() }).parse(await r.json());
      const [x] = await q('select id from users where email=$1', [email.toLowerCase()]);
      if (x) { const t = randomBytes(24).toString('hex'); await q("insert into resets values($1,$2,now()+interval '30 minutes')", [sha(t), x.id]); console.log(`\n[VÉLORA] Password reset code for ${email}: ${t}\n`); }
      return ok();
    }
    if (p[0] === 'reset') {
      if (limited('reset-use', 10)) return err('Too many attempts', 429);
      const { token, password } = z.object({ token: z.string(), password: Password }).parse(await r.json());
      const [x] = await q('delete from resets where token=$1 and expires>now() returning user_id', [sha(token.trim())]);
      if (!x) return err('That code is invalid or has expired');
      await q('update users set pass=$1 where id=$2', [hash(password), x.user_id]);
      await q('delete from sessions where user_id=$1', [x.user_id]);
      return ok();
    }
    return err('Not found', 404);
  } catch (e: any) {
    if (e instanceof z.ZodError) return err(e.issues.map(i => `${i.path.join('.')}: ${i.message}`).join('; '));
    if (e?.code === '23505') return err('An entry with that name already exists', 409);
    if (e instanceof SyntaxError || /^(At most|Each photo|Photos must|Uploads are)/.test(e?.message)) return err(e.message);
    console.error(e); return err('Something went wrong on the server', 500);
  }
}
const DUMMY = hash('not-a-real-password');

async function admin(r: NextRequest, m: string, p: string[], u: User) {
  const [t, ids] = p, id = Number(ids);
  const boss = u.role === 'admin';
  if (t === 'settings' && m === 'PUT') {
    if (!boss) return err('Admins only', 403);
    const d = z.record(z.string(), txt(1000)).parse(await r.json());
    for (const [k, v] of Object.entries(d)) {
      if (['maps_url', 'instagram', 'youtube'].includes(k) && v && !/^https?:\/\//.test(v)) return err(`${k} must start with https://`);
      await q('update settings set value=$2 where key=$1', [k, v]);
    }
    await log('Website settings updated'); return ok();
  }
  if (t === 'music') {
    if (!boss) return err('Admins only', 403);
    const dir = path.join(DATA, 'music');
    if (m === 'DELETE') { await rm(path.join(dir, 'song.mp3'), { force: true }); await log('Uploaded song removed'); return ok(); }
    if (m === 'POST') {
      if (HOSTED) return err(NO_DISK);
      const f = (await r.formData()).get('song') as File | null; if (!f || typeof f === 'string' || !f.size || f.size > 2e7) return err('Choose an MP3 under 20 MB');
      const b = Buffer.from(await f.arrayBuffer()); if (b.subarray(0, 3).toString() !== 'ID3' && !(b[0] === 0xff && (b[1] & 0xe6) === 0xe2)) return err('That file is not an MP3');
      await mkdir(dir, { recursive: true }); await writeFile(path.join(dir, 'song.mp3'), b); await log('Background song changed'); return ok();
    }
  }
  if (t === 'users') {
    if (!boss) return err('Admins only', 403);
    if (m === 'POST') { const d = z.object({ email: z.email(), password: Password, role: z.enum(['admin', 'editor']) }).parse(await r.json()); await q('insert into users(email,pass,role) values($1,$2,$3)', [d.email.toLowerCase(), hash(d.password), d.role]); return ok(); }
    if (m === 'DELETE') { if (id === u.id) return err('You cannot delete your own account'); await q('delete from users where id=$1', [id]); return ok(); }
  }
  if (t === 'photo' && SLUG.test(ids ?? '')) {
    if (m === 'POST') { const f = await r.formData(); await savePhotos(ids, await readPhotos(f.getAll('photos') as File[], 20)); return ok(); }
    if (m === 'DELETE' && IMG.test(p[2] ?? '')) { if (!boss) return err('Admins only', 403); await unlink(path.join(DATA, 'photos', ids, p[2])); return ok(); }
  }
  if (t === 'model' && m === 'POST' && SLUG.test(ids ?? '')) {
    if (HOSTED) return err(NO_DISK);
    const f = (await r.formData()).get('model') as File | null;
    if (!f || f.size > 8e7) return err('Choose a GLB under 80 MB');
    const b = Buffer.from(await f.arrayBuffer()); if (b.subarray(0, 4).toString() !== 'glTF') return err('That file is not a GLB model');
    await mkdir(path.join(DATA, 'models'), { recursive: true }); await writeFile(path.join(DATA, 'models', ids + '.glb'), b); return ok();
  }
  if (t === 'submissions' && m === 'PATCH' && id) {
    const { status: st } = z.object({ status: z.enum(['Approved', 'Rejected']) }).parse(await r.json());
    const [s] = await q("update submissions set status=$2 where id=$1 and status='Pending' returning *", [id, st]);
    if (!s) return err('Already reviewed', 409);
    if (st === 'Approved') {
      const slug = `${slugify(`${s.brand} ${s.model}`) || 'listing'}-s${s.id}`;
      await q("insert into bikes(slug,brand,model,year,category,cc,price,status,description,spec) values($1,$2,$3,$4,'Street',$5,$6,'Available',$7,$8)", [slug, s.brand, s.model, s.year, s.cc, s.price, `Private seller listing. Condition: ${s.condition}. ${s.description}`, JSON.stringify({ mileage: s.mileage ? `${s.mileage} (odometer, stated by seller)` : null })]);
      if (files('submission-' + id).length) await cp(path.join(DATA, 'photos', 'submission-' + id), path.join(DATA, 'photos', slug), { recursive: true });
    }
    await log(`Submission ${st.toLowerCase()}: ${s.brand} ${s.model}`); return ok();
  }
  const schema = Object.hasOwn(TABLES, t) ? TABLES[t] : undefined;
  if (!schema) return err('Not found', 404);
  if (m === 'DELETE') { if (!boss) return err('Admins only', 403); await q(`delete from ${t} where id=$1`, [id]); await log(`Deleted from ${t}`); return ok(); }
  const d: Record<string, any> = (m === 'PATCH' ? schema.partial() : schema).parse(await r.json());
  if (t === 'bikes' && m === 'POST') d.slug ||= slugify(`${d.brand} ${d.model} ${d.year}`);
  if (d.spec) d.spec = JSON.stringify(d.spec);
  const k = Object.keys(d).filter(x => d[x] !== undefined), v = k.map(x => d[x]);
  if (!k.length) return err('Nothing to save');
  if (m === 'POST' && t !== 'inquiries') await q(`insert into ${t}(${k}) values(${k.map((_, i) => '$' + (i + 1))})`, v);
  else if (m === 'PATCH' && id) await q(`update ${t} set ${k.map((x, i) => `${x}=$${i + 1}`)} where id=$${k.length + 1}`, [...v, id]);
  else return err('Not allowed', 405);
  await log(`${m === 'POST' ? 'Added to' : 'Updated'} ${t}${d.model || d.name ? ': ' + (d.model || d.name) : ''}`);
  return ok();
}
export { handle as POST, handle as PUT, handle as PATCH, handle as DELETE };
