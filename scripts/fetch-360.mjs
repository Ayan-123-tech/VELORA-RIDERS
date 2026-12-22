// Downloads official 360-degree photo frames into data/photos/<slug>/360/. Local demo only: get permission before publishing.
// Usage: npm run photos360
import { mkdir, readdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const H = { 'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' };
const get = async (u, tries = 5) => {
  for (let i = 1; ; i++) try {
    const r = await fetch(u, { headers: H, signal: AbortSignal.timeout(45000) });
    if (!r.ok) throw Object.assign(new Error('HTTP ' + r.status), { stop: r.status < 500 });
    return Buffer.from(await r.arrayBuffer());
  } catch (e) {
    if (e.stop || i >= tries) throw Object.assign(new Error(e.cause?.code || e.message), { stop: e.stop });
    await new Promise(f => setTimeout(f, 800 * i));
  }
};
const page = async u => (await get(u)).toString('utf8').replace(/&amp;/g, '&').replace(/\\u002F|\\\//g, '/');
const ext = b => b[0] === 0xff && b[1] === 0xd8 ? 'jpg' : b.subarray(1, 4).toString() === 'PNG' ? 'png' : b.subarray(8, 12).toString() === 'WEBP' ? 'webp' : null;

// Kawasaki numbers its frames l_size/0_<n>.jpg; the count is not published, so read until the first missing one.
const kawasaki = url => async () => {
  const base = (await page(url)).match(/https:[^\s"'()]+Enhanced360\/\d+\/\w+\//)?.[0], out = [];
  if (!base) return [];
  for (let i = 0; i < 74; i += 6) {
    const got = await Promise.all([0, 1, 2, 3, 4, 5].map(k => get(`${base}l_size/0_${i + k}.jpg`).then(b => (ext(b) ? b : null), e => { if (!e.stop) throw e; return null; })));
    out.push(...got.filter(Boolean)); if (got.at(-1) === null) break;
  }
  return out;
};
const all = async urls => { const out = []; for (let i = 0; i < urls.length; i += 5) out.push(...await Promise.all(urls.slice(i, i + 5).map(u => get(u)))); return out; };

const SOURCES = {
  'ducati-panigale-v4': async () => {
    const h = await page('https://www.ducati.com/ww/en/bikes/panigale/panigale-v4-2027'), m = new Map();
    for (const [u, n] of h.matchAll(/https:\/\/images\.ctfassets\.net\/[^\s"'\\?]+Panigale-V4-MY27-360_(\d{4})_[^\s"'\\?]+\.png/g)) m.set(+n, u + '?fm=webp&q=85&w=1600');
    return all([...m].sort((a, b) => a[0] - b[0]).map(x => x[1]));
  },
  'yamaha-mt-09': async () => {
    const h = await page('https://yamahamotorsports.com/models/mt-09');
    const name = h.match(/product_360fileName\s*=\s*"([^"]+)"/)?.[1], dir = h.match(/folderName\s*=\s*"([^"]+)"/)?.[1], n = +(h.match(/imgCount\s*=\s*(\d+)/)?.[1] || 0);
    if (!name || !dir || !n) return [];
    const base = `https://yamahamotorsports.com/media/images_products/${dir}/1200px/${name}`, p2 = i => String(i).padStart(2, '0');
    for (const f of [i => `${i}.JPG.webp`, i => `${i}.jpg`, i => `${p2(i)}.jpg`, i => `${i}.png`, i => `${p2(i)}.png`, i => `${i}.webp`, i => `${p2(i)}.webp`]) {
      let hit = null; try { hit = ext(await get(base + f(1))); } catch (e) { if (!e.stop) throw e; }
      if (hit) return all(Array.from({ length: n }, (_, i) => base + f(i + 1)));
    }
    return [];
  },
  'kawasaki-ninja-zx-10r': kawasaki('https://www.kawasaki.com/en-us/motorcycle/ninja/supersport/ninja-zx-10r/2026-ninja-zx-10r'),
  'kawasaki-kx450': kawasaki('https://www.kawasaki.com/en-us/motorcycle/kx/full-size-mx/kx-450f/2026-kx450'),
  'kawasaki-ninja-e-1': kawasaki('https://www.kawasaki.com/en-us/motorcycle/ninja/sport/ninja-e-1/2027-ninja-e-1-abs'),
  'royal-enfield-continental-gt-650': () => all(Array.from({ length: 36 }, (_, i) => `https://www.royalenfield.com/content/dam/royal-enfield/motorcycles/continental-gt/revamp/color/360-images/rocker-red/rocker-red${i + 1}.png`)),
  'triumph-bonneville-t120': async () => { // one wide sprite sheet, 1100 px per angle
    const u = (await page('https://www.triumphmotorcycles.com/motorcycles/classic/bonneville/bonneville-t120')).match(/https:[^\s"'<>\\]*Cranberry%20Red_360_629px[^\s"'<>\\]*\.png/)?.[0]; if (!u) return [];
    const img = await get(u), { width, height } = await sharp(img, { limitInputPixels: false }).metadata(), out = [];
    for (let x = 0; x + 1100 <= width; x += 1100) out.push(await sharp(img, { limitInputPixels: false }).extract({ left: x, top: 0, width: 1100, height }).webp({ quality: 88 }).toBuffer());
    return out;
  },
  'harley-davidson-fat-boy': async () => {
    const h = await page('https://www.harley-davidson.com/us/en/motorcycles/fat-boy.html'), m = new Map();
    for (const [u, c, n] of h.matchAll(/https:\/\/[^\s"'\\?]+\/2027-fat-boy-(\w+)-motorcycle-(\d+)\.jpg/g)) { if (!m.has(c)) m.set(c, new Map()); m.get(c).set(+n, u); }
    const best = [...m.values()].sort((a, b) => b.size - a.size)[0];
    return best ? all([...best].sort((a, b) => a[0] - b[0]).map(x => x[1])) : [];
  },
};

async function one([slug, find]) {
  const dir = path.join('data', 'photos', slug, '360');
  try {
    if ((await readdir(dir).catch(() => [])).length) return `${slug}: 360 frames already present`;
    const out = await find();
    if (out.length < 8) return `${slug}: no 360 frames found on the page`;
    if (out.some(b => !ext(b))) return `${slug}: a frame was not an image, nothing saved`;
    await mkdir(dir, { recursive: true });
    try { await Promise.all(out.map((b, i) => writeFile(path.join(dir, `${String(i).padStart(3, '0')}.${ext(b)}`), b))); } catch (e) { await rm(dir, { recursive: true }); throw e; }
    return `${slug}: ${out.length} frames, ${(out.reduce((s, b) => s + b.length, 0) / 1e6).toFixed(1)} MB`;
  } catch (e) { return `${slug}: ${e.message}`; }
}
await Promise.all(Object.entries(SOURCES).filter(([k]) => !process.argv[2] || k === process.argv[2]).map(async s => console.log(await one(s))));
