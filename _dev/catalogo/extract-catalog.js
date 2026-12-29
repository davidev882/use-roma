// Extrai o catálogo público da Use Roma a partir das páginas baixadas.
// Uso: node extract-catalog.js <htmlDir> <out.json>
const fs = require('fs');
const path = require('path');
const cheerio = require('cheerio');
const [, , dir, out] = process.argv;

const clean = s => (s || '').replace(/\s+/g, ' ').trim();
const abs = u => (u && u.startsWith('//') ? 'https:' + u : u);

function parseSrcset(ss) {
  return (ss || '').split(',').map(p => p.trim()).filter(Boolean).map(p => {
    const [u, w] = p.split(/\s+/); return { url: abs(u), w: parseInt(w, 10) || 0 };
  });
}

function productFromPage(file) {
  const html = fs.readFileSync(file, 'utf8');
  const $ = cheerio.load(html);
  const sp = $('#single-product');
  if (!sp.length) return null;

  // LS.variants (produto principal)
  const j = html.indexOf('LS.variants = ');
  const end = html.indexOf('];', j);
  const variantsRaw = JSON.parse(html.slice(j + 14, end + 1));

  // LS.product
  const pid = (html.match(/LS\.product = \{\s*id : (\d+)/) || [])[1];
  const nameMatch = html.match(/LS\.product = \{[\s\S]*?name : '([^']*)'/);
  const name = nameMatch ? JSON.parse('"' + nameMatch[1].replace(/"/g, '\\"') + '"') : clean($('h1').first().text());
  const tagsMatch = html.match(/LS\.product = \{[\s\S]*?tags : \[([\s\S]*?)\]/);
  const tags = tagsMatch ? (tagsMatch[1].match(/'([^']*)'/g) || []).map(t => t.slice(1, -1)) : [];

  // JSON-LD Product
  let ld = null, crumbs = [];
  $('script[type="application/ld+json"]').each((i, el) => {
    try {
      const o = JSON.parse($(el).html());
      if (o['@type'] === 'Product') ld = o;
      if (o['@type'] === 'WebPage' && o.breadcrumb) crumbs = o.breadcrumb.itemListElement.map(x => x.name);
    } catch (e) { /* ignora */ }
  });

  // Grupos de variação (rótulos reais)
  const groups = [];
  sp.find('.js-product-variants-group').each((i, el) => {
    const g = $(el);
    const label = clean(g.find('.form-label').first().contents().filter((k, n) => n.type === 'text').text()) || clean(g.find('.form-label').first().text()).split(':')[0];
    const opts = [];
    g.find('select option').each((k, o) => { const v = clean($(o).attr('value') || $(o).text()); if (v && !opts.includes(v)) opts.push(v); });
    g.find('[data-option]').each((k, o) => { const v = clean($(o).attr('data-option')); if (v && !opts.includes(v)) opts.push(v); });
    groups.push({ index: parseInt(g.attr('data-variation-id'), 10), label: label.replace(/:$/, ''), options: opts });
  });

  // Descrição completa (HTML do lojista -> blocos de texto)
  const descEl = sp.find('.js-product-description').first().length ? sp.find('.js-product-description').first() : $('.js-product-description').first();
  const descBlocks = [];
  descEl.children().each((i, el) => {
    const tag = el.tagName;
    if (tag === 'ul' || tag === 'ol') {
      descBlocks.push({ type: 'list', items: $(el).find('li').map((k, li) => clean($(li).text())).get() });
    } else {
      const t = clean($(el).text()); if (t) descBlocks.push({ type: 'p', text: t, html: $(el).html().trim() });
    }
  });
  if (!descBlocks.length && clean(descEl.text())) descBlocks.push({ type: 'p', text: clean(descEl.text()) });

  // Galeria do produto principal
  const gallery = [];
  sp.find('.js-product-slide-img, .js-product-slide img').each((i, el) => {
    const img = $(el);
    const ss = parseSrcset(img.attr('data-srcset') || img.attr('srcset'));
    const largest = ss.sort((a, b) => b.w - a.w)[0];
    const base = largest ? largest.url.replace(/-\d+-\d+\.(webp|jpg|jpeg|png)$/i, '') : null;
    if (base && !gallery.find(g => g.base === base)) {
      gallery.push({ base, largest: largest.url, widths: ss.map(s => s.w).sort((a, b) => a - b), alt: clean(img.attr('alt')), width: parseInt(img.attr('width'), 10) || null, height: parseInt(img.attr('height'), 10) || null });
    }
  });

  const variants = variantsRaw.map(v => {
    const opts = {};
    [v.option0, v.option1, v.option2].forEach((o, i) => { if (o != null) { const g = groups.find(gg => gg.index === i); opts[g ? g.label : 'Opção ' + (i + 1)] = o; } });
    let installments = null;
    try { installments = JSON.parse(v.installments_data); } catch (e) { /* */ }
    return {
      nuvemshop_variant_id: v.id, options: opts, stock: v.stock, available: v.available, visible: v.is_visible,
      price_cents: v.price_number_raw, compare_at_cents: v.compare_at_price_number_raw, has_promotional_price: v.has_promotional_price,
      promotional_price: v.promotional_price_number, discount_percentage: v.discount_percentage_number,
      sku: v.sku, image_id: v.image, image_url: abs(v.image_url), installments,
    };
  });

  const url = ($('link[rel=canonical]').attr('href') || '').trim();
  const slugFull = (url.match(/\/produtos\/([^/]+)\//) || [])[1] || path.basename(file);
  return {
    nuvemshop_product_id: Number(pid), name, url, slug_source: slugFull, tags, breadcrumbs: crumbs,
    ld_description: ld && ld.description, weight_kg: ld && ld.weight ? Number(ld.weight.value) : null,
    ld_inventory: ld && ld.offers && ld.offers.inventoryLevel ? Number(ld.offers.inventoryLevel.value) : null,
    ld_availability: ld && ld.offers ? ld.offers.availability : null,
    price_display: clean(sp.find('.js-price-display').first().text()),
    compare_display: clean(sp.find('.js-compare-price-display').first().text()),
    variant_groups: groups, description: descBlocks, gallery, variants,
    benefits_texts: $('.icon-text-item-description').map((i, el) => clean($(el).text())).get(),
  };
}

const files = fs.readdirSync(dir).filter(f => /_produtos_[a-z0-9_]+\.html$/.test(f) && !/_produtos_preview/.test(f) && !/produtos_\.html$/.test(f));
const products = [];
for (const f of files) {
  const p = productFromPage(path.join(dir, f));
  if (p) products.push(p);
}
// dedup por id
const byId = {}; products.forEach(p => { byId[p.nuvemshop_product_id] = p; });
const list = Object.values(byId);
fs.writeFileSync(out, JSON.stringify(list, null, 2));
for (const p of list) {
  console.log(`\n# ${p.name} (${p.nuvemshop_product_id}) ${p.price_display} ${p.compare_display ? '(de ' + p.compare_display + ')' : ''}`);
  console.log('  slug:', p.slug_source, '| tags:', p.tags.join(',') || '-', '| peso:', p.weight_kg, '| ld_inv:', p.ld_inventory, p.ld_availability);
  console.log('  grupos:', p.variant_groups.map(g => `${g.label}=[${g.options.join(', ')}]`).join(' ; '));
  console.log('  variantes:', p.variants.map(v => `${Object.values(v.options).join('/')}:${v.stock}${v.available ? '' : '(indisp)'}`).join(' '));
  console.log('  galeria:', p.gallery.length, 'imgs; maior:', p.gallery.map(g => Math.max(...g.widths)).join(','));
  console.log('  descrição:', p.description.map(b => b.type === 'list' ? '[lista] ' + b.items.join(' | ') : b.text).join(' // '));
  const inst = p.variants[0].installments; if (inst) { const gw = Object.keys(inst)[0]; const t = inst[gw]; const ks = Object.keys(t); console.log('  parcelas', gw, ks.map(k => `${k}x ${t[k].installment_value}${t[k].without_interests ? ' s/juros' : ' c/juros'}`).join('; ')); }
  console.log('  benefícios(tema):', p.benefits_texts.join(' | '));
}
