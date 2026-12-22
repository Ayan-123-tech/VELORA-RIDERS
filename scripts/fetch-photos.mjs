// Downloads real photographs from each motorcycle's official manufacturer page into data/photos/<slug>/.
// For the local demo only: get the manufacturer's permission before publishing them.
// Usage: npm run photos            (all)   |   npm run photos -- ktm-390-duke   (one)
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

const src = await readFile('src/lib/seed.ts', 'utf8');
const bikes = [...src.matchAll(/slug: '([^']+)'.*?model: '([^']+)'.*?source: '([^']+)'/g)].map(([, slug, model, url]) => ({ slug, model, url })).filter(b => !process.argv[2] || b.slug === process.argv[2]);
// Pages whose images do not carry the model name, or whose best photos live on another official page.
const EXTRA = {
  'bmw-s-1000-rr': { not: /310/i },
  'ktm-390-duke': { url: 'https://www.ktm.com/en-us/models/naked-bike/2027-ktm-390-duke.html', re: /https:[^\s"'<>()\\,]*my27-duke-390[^\s"'<>()\\,]*\.png/gi },
  'suzuki-hayabusa': { re: /img\/(?:main_ph|gallery_ph\d+|detail_ph\d+)\.jpg/gi },
  'triumph-bonneville-t120': { url: 'https://www.triumphmotorcycles.co.uk/motorcycles/classic/bonneville/bonneville-t120', re: /https:[^\s"'<>\\]*w_1920[^\s"'<>\\]*T120[^\s"'<>\\]*\.(?:png|jpg)/gi, not: /T100|black_my/i },
  'kawasaki-ninja-zx-10r': { re: /https:[^\s"'<>()\\,?]*KMC\/Products\/9848\/[^\s"'<>()\\,?]*\.(?:jpg|webp|png)/gi },
  'kawasaki-kx450': { re: /https:[^\s"'<>()\\,?]*KMC\/Products\/9677\/[^\s"'<>()\\,?]*\.(?:jpg|webp|png)/gi },
  'kawasaki-ninja-e-1': { url: 'https://www.kawasaki.eu/en/Motorcycles/EV_HEV/ninja_e-1.html', re: /\/content\/dam[^\s"'<>()\\,]*Ninja_e-1_SL1_STU\.jpg\/jcr:content\/renditions\/cq5dam\.web\.1280\.1280\.png/gi },
  'honda-crf1100l-africa-twin': { not: /1150|adventure-sports/i },
  'ducati-panigale-v4': { url: 'https://www.ducati.com/ww/en/bikes/panigale/panigale-v4-2027', re: /https:[^\s"'<>()\\,?]*MY27-V24A-overview[^\s"'<>()\\,?]*\.jpg/gi },
};
const get1 = (u, accept) => fetch(u, { headers: { accept, 'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' }, signal: AbortSignal.timeout(25000) });
const get = async (u, a) => { for (let i = 1; ; i++) try { return await get1(u, a); } catch (e) { if (i >= 5) throw e; await new Promise(f => setTimeout(f, 1000 * i)); } };
const ext = b => b[0] === 0xff && b[1] === 0xd8 ? 'jpg' : b.subarray(1, 4).toString() === 'PNG' ? 'png' : b.subarray(8, 12).toString() === 'WEBP' ? 'webp' : b.subarray(4, 12).toString() === 'ftypavif' ? 'avif' : null;

async function one({ slug, model, url }) {
  const X = EXTRA[slug] || {}; url = X.url || url;
  const dir = path.join('data', 'photos', slug);
  if ((await readdir(dir).catch(() => [])).some(f => /\.(jpg|png|webp|avif)$/.test(f))) return `${slug}: already has photos`;
  try {
    const r = await get(url, 'text/html'); if (!r.ok) return `${slug}: page answered ${r.status}, add photos in the admin panel`;
    const html = (await r.text()).replace(/&amp;/g, '&').replace(/\\u002F|\\\//g, '/');
    const found = [...html.matchAll(X.re || /(?:https?:)?\/\/?[^\s"'<>()\\,]+?\.(?:jpe?g|png|webp|avif)(?:\?[^\s"'<>()\\,]*)?/gi)].map(m => { try { return new URL(m[0], url).href; } catch { return null; } });
    const og = html.match(/property=["']og:image["'][^>]*content=["']([^"']+)/i)?.[1];
    const words = model.toLowerCase().split(/[^a-z0-9]+/).filter(w => w.length > 1), joined = words.join('');
    const score = u => { const s = u.toLowerCase(), flat = s.replace(/[^a-z0-9]/g, ''); return (flat.includes(joined) ? 3 : 0) + words.filter(w => flat.includes(w)).length; };
    const urls = [...new Set([og && new URL(og, url).href, ...found])].filter(u => u && !/logo|icon|sprite|flag|favicon|thumb|placeholder|badge|avatar/i.test(u)).filter(u => (X.re ? found.includes(u) : u === og || score(u) > 0) && !(X.not && X.not.test(u))).sort((a, b) => score(b) - score(a)).slice(0, 25);
    let n = 0; const used = [], sizes = new Set();
    for (const u of urls) {
      if (n >= 6) break;
      try { const b = Buffer.from(await (await get(u, 'image/*')).arrayBuffer()), e = ext(b); if (!e || b.length < 40000 || sizes.has(b.length)) continue; sizes.add(b.length); await mkdir(dir, { recursive: true }); await writeFile(path.join(dir, `official-${++n}.${e}`), b); used.push(u); } catch { /* try the next image */ }
    }
    if (n) await writeFile(path.join(dir, 'SOURCE.txt'), [url, ...used].join('\n'));
    return `${slug}: ${n ? n + ' photos' : 'no usable photo found, add photos in the admin panel'}`;
  } catch (e) { return `${slug}: ${e.cause?.code || e.message}`; }
}
for (let i = 0; i < bikes.length; i += 5) for (const line of await Promise.all(bikes.slice(i, i + 5).map(one))) console.log(line);
console.log('Check every downloaded photo, and delete any that shows the wrong motorcycle in the admin panel.');
