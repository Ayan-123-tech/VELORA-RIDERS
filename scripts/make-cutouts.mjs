// Removes the studio background from the official photographs so they can stand on the 3D podium.
// Only the background is touched: the motorcycle's own pixels stay as photographed. Output: data/photos/<slug>/cut/NNN.webp for turning and, for 360 sets, hd/NNN.webp for zooming in
// Usage: node scripts/make-cutouts.mjs [slug]
import { mkdir, readdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
const ROOT = path.join(process.cwd(), 'data', 'photos'), W = 1920;
// Motorcycles without a 360 set: the stills to use, in the order of src/lib/angles.ts
const STILLS = { 'bmw-s-1000-rr': ['official-0.jpg'], 'suzuki-hayabusa': ['official-0.jpg'], 'honda-crf1100l-africa-twin': ['official-0.png'], 'honda-gold-wing-tour': ['official-1.png'], 'mv-agusta-brutale-800-rr': ['official-1.png'], 'ktm-390-duke': ['official-2.png', 'official-0.png', 'official-5.png', 'official-4.png', 'official-3.png'] };

const HAZE = { 'royal-enfield-continental-gt-650': 190 };
function unwhite(d, w, h) {
  const n = w * h, min = new Uint8Array(n), bg = new Uint8Array(n), st = [];
  for (let i = 0; i < n; i++) min[i] = Math.min(d[i * 4], d[i * 4 + 1], d[i * 4 + 2]);
  const neutral = i => Math.max(d[i * 4], d[i * 4 + 1], d[i * 4 + 2]) - min[i] < 14;
  let base = 0; for (let y = h - 1; y > 0 && !base; y--) for (let x = 0; x < w; x++) if (min[y * w + x] < 90) { base = y; break; } // lowest tyre row
  const ok = i => neutral(i) && min[i] >= (i / w > base - h * 0.05 ? 150 : 236);
  const fill = (s, test, v) => { const out = []; st.push(s); bg[s] = v; while (st.length) { const i = st.pop(), x = i % w; out.push(i); for (const j of [x ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) if (j >= 0 && j < n && !bg[j] && (test(j) || (v === 1 && j / w > base - h * 0.32 && min[j] >= 165 && neutral(j) && Math.abs(min[i] - min[j]) <= 4))) { bg[j] = v; st.push(j); } } return out; };
  for (let x = 0; x < w; x++) for (const i of [x, n - 1 - x]) if (!bg[i] && ok(i)) fill(i, ok, 1);
  for (let y = 0; y < h; y++) for (const i of [y * w, y * w + w - 1]) if (!bg[i] && ok(i)) fill(i, ok, 1);
  const pure = i => min[i] >= 250; // white seen through the wheels and frame
  for (let i = 0; i < n; i++) if (!bg[i] && pure(i)) { const c = fill(i, pure, 2); if (c.length < n * 0.00012) c.forEach(k => { bg[k] = 3; }); }
  for (let i = 0; i < n; i++) {
    if (bg[i] === 1 || bg[i] === 2) { d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = 0; d[i * 4 + 3] = Math.max(0, 250 - min[i]); continue; }
    let k = 0; const x = i % w; for (const j of [x ? i - 1 : i, x < w - 1 ? i + 1 : i, i - w, i + w]) if (bg[j] === 1 || bg[j] === 2) k++;
    if (k && min[i] > 60) { const a = 1 - (min[i] - 60) / 195; d[i * 4 + 3] = Math.round(255 * Math.max(0, a)); for (let c = 0; c < 3; c++) d[i * 4 + c] = Math.max(0, Math.min(255, (d[i * 4 + c] - 255 * (1 - a)) / Math.max(a, 0.05))); } // take the white out of the edge pixels
  }
}
function soften(d, w, h) { // smooths the stair-steps along the outline; only ever trims, so no background comes back
  for (let pass = 0; pass < 2; pass++) {
    const a = new Uint8Array(w * h); for (let i = 0; i < a.length; i++) a[i] = d[i * 4 + 3];
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; if (!a[i]) continue; const v = (a[i] * 4 + (a[i - 1] + a[i + 1] + a[i - w] + a[i + w]) * 2 + a[i - w - 1] + a[i - w + 1] + a[i + w - 1] + a[i + w + 1]) / 16; if (v < a[i]) d[i * 4 + 3] = Math.max(0, Math.min(a[i], (v - 60) * 255 / 195)); }
  }
}
async function run(slug) {
  const dir = path.join(ROOT, slug); let list = [];
  try { list = (await readdir(path.join(dir, '360'))).sort().map(f => path.join(dir, '360', f)); } catch { list = (STILLS[slug] || []).map(f => path.join(dir, f)); }
  if (!list.length) return console.log(slug + ': no usable photographs');
  const im = []; let x0 = 1e9, y0 = 1e9, x1 = 0, y1 = 0;
  for (const f of list) {
    const m = await sharp(f).metadata(), { data, info } = await sharp(f).resize({ width: Math.min(W, m.width) }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    const w = info.width, h = info.height;
    if (data[3] === 255 && data[(w * h - 1) * 4 + 3] === 255) { unwhite(data, w, h); soften(data, w, h); }
    else if (HAZE[slug]) for (let i = 3; i < data.length; i += 4) data[i] = Math.max(0, (data[i] - HAZE[slug]) * 255 / (255 - HAZE[slug])); // drop the painted studio floor
    im.push({ data, w, h });
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4; if (data[i + 3] > 200 && Math.max(data[i], data[i + 1], data[i + 2]) > 12) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } }
  }
  const { w, h } = im[0]; x0 = Math.max(0, x0 - 8); y0 = Math.max(0, y0 - 6); x1 = Math.min(w - 1, x1 + 8); y1 = Math.min(h - 1, y1 + 10);
  const out = path.join(dir, 'cut'), bufs = [], spin = im.length >= 8, big = [];
  for (const m of im) {
    const c = await sharp(m.data, { raw: { width: m.w, height: m.h, channels: 4 } }).extract({ left: x0, top: y0, width: Math.min(x1, m.w - 1) - x0, height: Math.min(y1, m.h - 1) - y0 }).png({ compressionLevel: 1 }).toBuffer();
    const full = sharp(c).resize({ width: Math.max(1600, x1 - x0), kernel: 'lanczos3' }); if (x1 - x0 < 1500) full.sharpen({ sigma: 1.1, m1: 0.4, m2: 1.2 }); // plain resampling, nothing is invented
    const hd = await full.webp({ quality: 88, alphaQuality: 95 }).toBuffer(); if (spin) { big.push(hd); bufs.push(await sharp(c).resize({ width: 960, withoutEnlargement: true }).webp({ quality: 86, alphaQuality: 92 }).toBuffer()); } else bufs.push(hd);
  }
  await rm(out, { recursive: true, force: true }); await mkdir(out, { recursive: true });
  if (big.length) { const h = path.join(dir, 'hd'); await rm(h, { recursive: true, force: true }); await mkdir(h, { recursive: true }); for (let i = 0; i < big.length; i++) await writeFile(path.join(h, String(i).padStart(3, '0') + '.webp'), big[i]); }
  for (let i = 0; i < bufs.length; i++) await writeFile(path.join(out, String(i).padStart(3, '0') + '.webp'), bufs[i]);
  console.log(`${slug}: ${bufs.length} cutouts, ${x1 - x0}x${y1 - y0}, ${(bufs.reduce((a, b) => a + b.length, 0) / 1e6).toFixed(1)} MB`);
}
for (const s of process.argv[2] ? [process.argv[2]] : (await readdir(ROOT, { withFileTypes: true })).filter(d => d.isDirectory()).map(d => d.name)) await run(s).catch(e => { console.error(s, e.message); process.exitCode = 1; });