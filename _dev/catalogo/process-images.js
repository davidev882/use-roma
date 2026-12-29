// Gera derivadas responsivas (AVIF/WebP), LQIP e cópias dos originais.
// Uso: node process-images.js <catalog-raw.json> <downloads.json> <projectRoot> <out-images.json>
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
sharp.concurrency(2);

const [, , catalogPath, downloadsPath, root, outJson] = process.argv;
const catalog = JSON.parse(fs.readFileSync(catalogPath, 'utf8'));
const downloads = JSON.parse(fs.readFileSync(downloadsPath, 'utf8'));

const SLUGS = {
  370957665: 'camisa-listrada-linho',
  370958897: 'bata-bali',
  370959867: 'bata-peplum-renda',
  370961071: 'body-poa',
  370962669: 'body-viena',
  370963924: 'calca-balloon-sarja',
  371072822: 'blusa-curta-manga-longa-bordada',
};
const BANNER_NAMES = { cala1: 'editorial-01', batapo2: 'editorial-02', bodypo1: 'editorial-03', cro5: 'editorial-04' };

const P_AVIF = [400, 600, 900, 1200];
const P_WEBP = [400, 600, 900, 1200, 1600, 2000];
const B_AVIF = [640, 960, 1280, 1600, 2000];
const B_WEBP = [640, 960, 1280, 1600, 2000];

const rel = p => path.relative(root, p).split(path.sep).join('/');

async function lqip(input) {
  const buf = await sharp(input).rotate().resize(24).webp({ quality: 40 }).toBuffer();
  return 'data:image/webp;base64,' + buf.toString('base64');
}
async function dominant(input) {
  const s = await sharp(input).rotate().resize(64).stats();
  const { r, g, b } = s.dominant;
  return '#' + [r, g, b].map(v => v.toString(16).padStart(2, '0')).join('');
}

async function derive(input, outBase, avifW, webpW) {
  const meta = await sharp(input).metadata();
  const out = { width: meta.width, height: meta.height, avif: [], webp: [] };
  const img = sharp(input, { limitInputPixels: false }).rotate();
  for (const w of webpW) {
    if (w > meta.width) continue;
    const f = `${outBase}-${w}.webp`;
    const info = await img.clone().resize({ width: w }).webp({ quality: 78, effort: 5 }).toFile(f);
    out.webp.push({ w, h: info.height, src: rel(f), bytes: info.size });
  }
  for (const w of avifW) {
    if (w > meta.width) continue;
    const f = `${outBase}-${w}.avif`;
    const info = await img.clone().resize({ width: w }).avif({ quality: 52, effort: 4, chromaSubsampling: '4:2:0' }).toFile(f);
    out.avif.push({ w, h: info.height, src: rel(f), bytes: info.size });
  }
  out.lqip = await lqip(input);
  out.color = await dominant(input);
  return out;
}

(async () => {
  const result = { products: {}, banners: {}, logo: null };
  // ---------- Produtos ----------
  for (const p of catalog) {
    const slug = SLUGS[p.nuvemshop_product_id];
    if (!slug) throw new Error('sem slug para ' + p.name);
    const dir = path.join(root, 'assets', 'products', slug);
    fs.mkdirSync(dir, { recursive: true });
    result.products[slug] = [];
    for (let i = 0; i < p.gallery.length; i++) {
      const g = p.gallery[i];
      const base = path.basename(g.base);
      const dl = downloads.find(d => d.kind === 'product' && d.name === base && !d.error);
      if (!dl) throw new Error('download ausente ' + base);
      const nn = String(i + 1).padStart(2, '0');
      const orig = path.join(root, '_originais', 'products', `${slug}-${nn}.jpg`);
      fs.copyFileSync(dl.file, orig);
      const d = await derive(dl.file, path.join(dir, `${slug}-${nn}`), P_AVIF, P_WEBP);
      result.products[slug].push({ index: i + 1, nuvemshop_base: base, source_url: dl.url, original: rel(orig), original_bytes: dl.bytes, sha256: dl.sha256, alt_source: g.alt, ...d });
      console.log('produto', slug, nn, d.width + 'x' + d.height, d.color);
    }
  }
  // ---------- Banners / editoriais ----------
  for (const dl of downloads.filter(d => d.kind === 'banner' && !d.error)) {
    const name = BANNER_NAMES[dl.name];
    const orig = path.join(root, '_originais', 'banners', `${name}.jpg`);
    fs.copyFileSync(dl.file, orig);
    const d = await derive(dl.file, path.join(root, 'assets', 'banners', name), B_AVIF, B_WEBP);
    result.banners[name] = { nuvemshop_name: dl.name, role: dl.role, source_url: dl.url, original: rel(orig), original_bytes: dl.bytes, sha256: dl.sha256, ...d };
    console.log('banner', name, d.width + 'x' + d.height, d.color);
  }
  // ---------- Logo ----------
  const logoDl = downloads.find(d => d.kind === 'logo');
  const logoOrig = path.join(root, '_originais', 'logo', 'use-roma-logo.png');
  fs.copyFileSync(logoDl.file, logoOrig);
  const logo = { source_url: logoDl.url, original: rel(logoOrig), sha256: logoDl.sha256, webp: [], png: [] };
  for (const w of [160, 320, 640, 1024]) {
    const f = path.join(root, 'assets', 'logo', `use-roma-logo-${w}.webp`);
    const info = await sharp(logoDl.file).resize(w).webp({ quality: 92, alphaQuality: 100, effort: 6 }).toFile(f);
    logo.webp.push({ w, src: rel(f), bytes: info.size });
  }
  for (const w of [256, 512]) {
    const f = path.join(root, 'assets', 'logo', `use-roma-logo-${w}.png`);
    const info = await sharp(logoDl.file).resize(w).png({ compressionLevel: 9 }).toFile(f);
    logo.png.push({ w, src: rel(f), bytes: info.size });
  }
  // Ícones (favicon / apple-touch / manifest) — o logo centralizado sobre marfim para não ficar transparente em fundos escuros
  for (const [w, name, bg] of [[32, 'favicon-32.png', null], [48, 'favicon-48.png', null], [180, 'apple-touch-icon.png', '#FBF9F5'], [192, 'icon-192.png', '#FBF9F5'], [512, 'icon-512.png', '#FBF9F5']]) {
    const f = path.join(root, 'assets', 'icons', name);
    let pipe = sharp(logoDl.file).resize(bg ? Math.round(w * 0.86) : w);
    if (bg) {
      const inner = await pipe.png().toBuffer();
      await sharp({ create: { width: w, height: w, channels: 4, background: bg } }).composite([{ input: inner, gravity: 'center' }]).png().toFile(f);
    } else await pipe.png().toFile(f);
  }
  // Paleta do logo: quantiza pixels opacos
  const { data, info } = await sharp(logoDl.file).resize(400).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const buckets = {};
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 250) continue;
    const key = [data[i], data[i + 1], data[i + 2]].map(v => Math.round(v / 12) * 12).join(',');
    buckets[key] = (buckets[key] || 0) + 1;
  }
  logo.palette = Object.entries(buckets).sort((a, b) => b[1] - a[1]).slice(0, 12).map(([k, n]) => ({ hex: '#' + k.split(',').map(v => Math.min(255, +v).toString(16).padStart(2, '0')).join(''), share: +(n / (info.width * info.height)).toFixed(4) }));
  result.logo = logo;
  console.log('logo palette', logo.palette.map(p => p.hex + ' ' + p.share).join(' | '));
  fs.writeFileSync(outJson, JSON.stringify(result, null, 2));
  console.log('ok ->', outJson);
})().catch(e => { console.error(e); process.exit(1); });
