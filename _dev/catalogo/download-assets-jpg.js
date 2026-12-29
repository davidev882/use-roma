// Baixa os ativos originais da Use Roma (logo, mídias editoriais, fotos de produto).
// Uso: node download-assets.js <catalog-raw.json> <outDir>
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const [, , catalogPath, outDir] = process.argv;
const catalog = JSON.parse(fs.readFileSync(catalogPath, 'utf8'));
fs.mkdirSync(outDir, { recursive: true });

const CDN = 'https://dcdn-us.mitiendanube.com/stores/008/313/986';
const jobs = [];
jobs.push({ kind: 'logo', name: 'use-roma-logo', url: `${CDN}/themes/common/logo-4631923207761518017-1790803500-7157b677d49d699e961e14e8891a0fe31790803501.png` });
for (const [name, id, role] of [['cala1', '07c677ee-cala1', 'carrossel-1'], ['batapo2', 'db35a472-batapo2', 'carrossel-2'], ['bodypo1', '74d4e6d7-bodypo1', 'banner-1'], ['cro5', 'b4f5b078-cro5', 'banner-2']]) {
  jobs.push({ kind: 'banner', name, role, url: `${CDN}/media/${id}/source.jpg` });
}
for (const p of catalog) {
  p.gallery.forEach((g, i) => {
    jobs.push({ kind: 'product', product_id: p.nuvemshop_product_id, product: p.name, index: i + 1, name: path.basename(g.base), url: g.base + '.jpg', alt_source: g.alt });
  });
}

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';
async function run(job) {
  const res = await fetch(job.url, { headers: { 'User-Agent': UA } });
  if (!res.ok) throw new Error(`${res.status} ${job.url}`);
  const buf = Buffer.from(await res.arrayBuffer());
  const ext = (job.url.match(/\.(png|jpg|jpeg|webp|avif)(\?|$)/i) || [, 'bin'])[1].toLowerCase();
  const file = path.join(outDir, `${job.kind}__${job.name}.${ext}`);
  fs.writeFileSync(file, buf);
  return { ...job, file, bytes: buf.length, sha256: crypto.createHash('sha256').update(buf).digest('hex'), content_type: res.headers.get('content-type') };
}
(async () => {
  const out = [];
  const queue = jobs.slice();
  const workers = Array.from({ length: 4 }, async () => {
    while (queue.length) {
      const j = queue.shift();
      try { const r = await run(j); out.push(r); console.log('ok', r.kind, r.name, (r.bytes / 1024).toFixed(0) + 'KB'); }
      catch (e) { console.log('ERRO', j.url, e.message); out.push({ ...j, error: e.message }); }
    }
  });
  await Promise.all(workers);
  fs.writeFileSync(path.join(outDir, '_downloads.json'), JSON.stringify(out, null, 2));
  console.log('total', out.length, 'erros', out.filter(o => o.error).length);
})();
