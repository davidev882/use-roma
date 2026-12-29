// Baixa páginas públicas da loja Use Roma (apenas leitura) para análise.
// Uso: node fetch-pages.js <outDir> <url1> <url2> ...
const fs = require('fs');
const path = require('path');
const [, , outDir, ...urls] = process.argv;
fs.mkdirSync(outDir, { recursive: true });
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';
(async () => {
  for (const u of urls) {
    try {
      const res = await fetch(u, { headers: { 'User-Agent': UA, 'Accept-Language': 'pt-BR,pt;q=0.9' }, redirect: 'follow' });
      const body = await res.text();
      const name = u.replace(/^https?:\/\//, '').replace(/[^a-z0-9]+/gi, '_').slice(0, 120) + '.html';
      fs.writeFileSync(path.join(outDir, name), body);
      console.log(res.status, body.length, name, res.url !== u ? '-> ' + res.url : '');
    } catch (e) {
      console.log('ERRO', u, e.message);
    }
  }
})();
