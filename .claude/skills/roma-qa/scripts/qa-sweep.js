const { chromium } = require('playwright-core');
const url = require('url');
const fs = require('fs');
const ROOT = 'C:/Users/silva/OneDrive/Desktop/Devs/Use Roma/';
const AXE = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
const PAGES = ['index.html', 'catalogo.html', 'produto.html?id=blusa-curta-manga-longa-bordada', 'carrinho.html', 'checkout.html', 'rastreio.html?pedido=UR-DEMO-0001', 'conta.html', 'favoritos.html', 'contato.html', 'politicas.html'];
const WIDTHS = (process.argv[2] || '360,390,768,1024,1440').split(',').map(Number);
const u = (f) => { const m = /^([^?#]*)(.*)$/.exec(f); return url.pathToFileURL(ROOT + m[1]).href + m[2]; };
(async () => {
  const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
  const axeAgg = {};
  for (const w of WIDTHS) {
    const ctx = await browser.newContext({ viewport: { width: w, height: w < 700 ? 800 : 900 } });
    await ctx.addInitScript(() => { try { sessionStorage.setItem('ur:intro', '1'); localStorage.setItem('ur:cart', JSON.stringify({ items: [{ productId: 'body-poa', variantId: 'body-poa--preto', qty: 1 }, { productId: 'camisa-listrada-linho', variantId: 'camisa-listrada-linho--azul-m', qty: 1 }] })); localStorage.setItem('ur:favorites', JSON.stringify(['bata-bali', 'body-viena'])); } catch (e) {} });
    for (const f of PAGES) {
      const pg = await ctx.newPage();
      const logs = [];
      pg.on('console', (m) => { if (['error', 'warning'].includes(m.type())) logs.push(m.type() + ': ' + m.text().slice(0, 140)); });
      pg.on('pageerror', (e) => logs.push('pageerror: ' + e.message));
      pg.on('requestfailed', (r) => logs.push('requestfailed: ' + r.url().slice(-60)));
      await pg.goto(u(f));
      await pg.waitForTimeout(1500);
      // rola para disparar revelações e lazy-load
      const H = await pg.evaluate(() => document.documentElement.scrollHeight);
      for (let y = 0; y < H; y += 700) { await pg.evaluate((yy) => scrollTo(0, yy), y); await pg.waitForTimeout(60); }
      await pg.evaluate(() => scrollTo(0, 0)); await pg.waitForTimeout(500);
      const over = await pg.evaluate(() => ({ dw: document.documentElement.scrollWidth, items: [...document.querySelectorAll('main *, footer *, header *')].filter((el) => { const r = el.getBoundingClientRect(); return r.width && r.right > innerWidth + 1 && !el.closest('.scroller__track, .marquee, .steps, .search-chips, .gallery__track, .acc-nav ul, .cat-chips'); }).slice(0, 4).map((el) => el.tagName + '.' + String(el.className).slice(0, 30) + '@' + Math.round(el.getBoundingClientRect().right)) }));
      let axeRes = null;
      if (w === 390 || w === 1440) {
        await pg.addScriptTag({ content: AXE });
        axeRes = await pg.evaluate(async () => {
          const r = await window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] }, resultTypes: ['violations'] });
          return r.violations.map((v) => ({ id: v.id, impact: v.impact, n: v.nodes.length, help: v.help, target: v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' | ') }));
        });
        axeRes.forEach((v) => { const k = v.id; axeAgg[k] = axeAgg[k] || { impact: v.impact, help: v.help, pages: new Set(), ex: v.target }; axeAgg[k].pages.add(f.split('?')[0] + '@' + w); });
      }
      const issues = [];
      if (over.dw > w || over.items.length) issues.push('ESTOURO dw=' + over.dw + ' ' + over.items.join(', '));
      if (logs.length) issues.push(...logs);
      console.log(`${w} ${f.split('?')[0]}: ${issues.length ? issues.join(' || ') : 'ok'}${axeRes ? ' | axe: ' + axeRes.length : ''}`);
      await pg.close();
    }
    await ctx.close();
  }
  console.log('\n=== AXE (agregado) ===');
  for (const [id, v] of Object.entries(axeAgg)) console.log(`[${v.impact}] ${id}: ${v.help}\n   páginas: ${[...v.pages].join(', ')}\n   ex: ${v.ex}`);
  await browser.close();
})().catch((e) => { console.error('FALHA', e); process.exit(1); });
