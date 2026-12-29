// Gera js/products.js e assets/manifest.json a partir dos dados extraídos da loja.
// Uso: node build-products.js <catalog-raw.json> <images.json> <projectRoot>
const fs = require('fs');
const path = require('path');
const [, , catalogPath, imagesPath, root] = process.argv;
const raw = JSON.parse(fs.readFileSync(catalogPath, 'utf8'));
const images = JSON.parse(fs.readFileSync(imagesPath, 'utf8'));

const norm = s => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

const META = {
  370957665: {
    slug: 'camisa-listrada-linho', category: 'camisas', material: 'Linho',
    highlights: ['Leve, fresca e versátil', 'Rosa e branco ou azul e branco', 'Vai com shorts, calças ou saias'],
    alts: [
      'Duas modelos vestindo a Camisa Listrada Linho nas versões rosa e branco e azul e branco, com shorts brancos',
      'Modelo vestindo a Camisa Listrada Linho azul e branco, de manga longa e bolso frontal',
    ],
  },
  370958897: {
    slug: 'bata-bali', category: 'batas-e-blusas', material: null,
    highlights: ['Tecido leve e fresquinho', 'Estampa de poá em marrom e branco', 'Modelo soltinho, com conforto e movimento'],
    alts: [
      'Modelo vestindo a Bata Bali, de alça frente única, com estampa de poá marrom e branco',
      'Duas modelos vestindo a Bata Bali com estampa de poá marrom e branco',
    ],
  },
  370959867: {
    slug: 'bata-peplum-renda', category: 'batas-e-blusas', material: 'Renda',
    highlights: ['Renda branca com detalhes delicados', 'Acabamento sofisticado', 'Leve e fresca'],
    alts: [
      'Duas modelos de óculos escuros vestindo a Bata Peplum Renda branca, de alça frente única',
      'Detalhe da renda branca e do franzido frontal da Bata Peplum Renda',
      'Vista lateral da Bata Peplum Renda branca com calça jeans',
    ],
  },
  370961071: {
    slug: 'body-poa', category: 'bodies', material: 'Suplex forrado',
    highlights: ['Suplex forrado e confortável', 'Estampa clássica de poá', 'Duas formas de uso'],
    alts: [
      'Três modelos vestindo o Body Poá nas cores preto, marrom e branco, com calças jeans',
      'Modelo vestindo o Body Poá branco com poá preto e calça jeans',
      'Modelo vestindo o Body Poá preto com poá branco e calça jeans',
      'Modelo vestindo o Body Poá marrom com poá branco e calça jeans',
    ],
  },
  370962669: {
    slug: 'body-viena', category: 'bodies', material: 'Tule',
    highlights: ['Tule leve e transparente', 'Ombro a ombro com franzido', 'Elegante e versátil'],
    alts: [
      'Modelo vestindo o Body Viena amarelo, ombro a ombro em tule, com calça branca',
      'Modelo vestindo o Body Viena preto, em tule transparente, com calça jeans',
      'Modelo vestindo o Body Viena branco com calça jeans',
      'Modelo vestindo o Body Viena rosa com calça branca',
    ],
  },
  370963924: {
    slug: 'calca-balloon-sarja', category: 'calcas', material: 'Sarja',
    highlights: ['Sarja com modelagem balloon', 'Cintura confortável', 'Caimento soltinho'],
    alts: [
      'Duas modelos vestindo a Calça Balloon Sarja branca com bodies amarelo e rosa',
      'Vista de costas da Calça Balloon Sarja branca, de modelagem balloon',
      'Modelo vestindo a Calça Balloon Sarja branca com body amarelo',
    ],
  },
  371072822: {
    slug: 'blusa-curta-manga-longa-bordada', category: 'batas-e-blusas', material: null,
    highlights: ['Super fluida', 'Bordado em destaque', 'Perfeita para o verão'],
    alts: [
      'Duas modelos de óculos escuros vestindo a Blusa Curta Manga Longa Bordada nas cores amarela e marrom',
      'Detalhe do bordado e da amarração da Blusa Curta Manga Longa Bordada amarela',
      'Vista lateral da Blusa Curta Manga Longa Bordada amarela, de mangas longas fluidas',
      'Detalhe do bordado da Blusa Curta Manga Longa Bordada marrom',
      'Modelo de óculos escuros vestindo a Blusa Curta Manga Longa Bordada marrom com shorts jeans',
    ],
  },
};
// Ordem da vitrine "Últimos Lançamentos" da loja oficial (a Blusa entrou depois e não estava na vitrine).
// A loja vinculou a mesma foto (amarela) às três cores da Blusa: mantém só a cor correta.
const VARIANT_IMAGE_OVERRIDES = { 'blusa-curta-manga-longa-bordada': { Marrom: null, Caramelo: null } };
const FEATURED = ['body-poa', 'body-viena', 'bata-bali', 'camisa-listrada-linho', 'bata-peplum-renda', 'calca-balloon-sarja', 'blusa-curta-manga-longa-bordada'];

// Cores configuradas na loja (swatches das variantes).
const COLORS = {
  branco: { name: 'Branco', hex: '#FFFFFF' },
  preto: { name: 'Preto', hex: '#000000' },
  marrom: { name: 'Marrom', hex: '#A57D38' },
  caramelo: { name: 'Caramelo', hex: '#883801' },
  amarelo: { name: 'Amarelo', hex: '#FFEE02' },
  rosa: { name: 'Rosa', hex: '#E998FF' },
  azul: { name: 'Azul', hex: '#0000DC' },
};

const CATEGORIES = [
  { id: 'bodies', name: 'Bodies', cover: { product: 'body-poa', image: 1 } },
  { id: 'batas-e-blusas', name: 'Batas e blusas', cover: { product: 'bata-peplum-renda', image: 1 } },
  { id: 'camisas', name: 'Camisas', cover: { product: 'camisa-listrada-linho', image: 1 } },
  { id: 'calcas', name: 'Calças', cover: { product: 'calca-balloon-sarja', image: 1 } },
];

const EDITORIAL = {
  'editorial-01': { alt: 'Duas modelos diante de uma parede verde-amarelada vestindo os bodies Viena amarelo e rosa com calças Balloon brancas', products: ['body-viena', 'calca-balloon-sarja'] },
  'editorial-02': { alt: 'Duas modelos vestindo a Bata Bali com estampa de poá marrom e branco', products: ['bata-bali'] },
  'editorial-03': { alt: 'Três modelos vestindo o Body Poá nas cores preto, marrom e branco, com calças jeans', products: ['body-poa'] },
  'editorial-04': { alt: 'Duas modelos de óculos escuros vestindo a Blusa Curta Manga Longa Bordada amarela e marrom', products: ['blusa-curta-manga-longa-bordada'] },
};

function imageEntry(img, alt) {
  return {
    file: img.webp[0].src.replace(/-\d+\.webp$/, ''),
    w: img.width, h: img.height,
    avif: img.avif.map(a => a.w), webp: img.webp.map(a => a.w),
    color: img.color, lqip: img.lqip, alt,
  };
}

// Segmentos da descrição preservando negrito (<strong>) do lojista, sem HTML.
function segments(html) {
  const out = [];
  const re = /<(strong|b)>([\s\S]*?)<\/\1>/gi;
  let last = 0, m;
  const strip = s => s.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ');
  while ((m = re.exec(html))) {
    if (m.index > last) out.push({ t: strip(html.slice(last, m.index)) });
    out.push({ t: strip(m[2]), b: true });
    last = m.index + m[0].length;
  }
  if (last < html.length) out.push({ t: strip(html.slice(last)) });
  return out.filter(s => s.t.trim()).map((s, i, arr) => ({ ...s, t: i === 0 ? s.t.replace(/^\s+/, '') : i === arr.length - 1 ? s.t.replace(/\s+$/, '') : s.t }));
}

const products = [];
const manifest = { generatedAt: '2026-12-11', source: 'Loja oficial Use Roma (Nuvemshop) — páginas públicas consultadas em 11/12/2026', license: 'Ativos de propriedade da Use Roma, usados neste projeto a pedido do responsável pela loja. Confirmar a autorização por escrito antes de publicar.', assets: [] };

for (const p of raw.slice().sort((a, b) => FEATURED.indexOf(META[a.nuvemshop_product_id].slug) - FEATURED.indexOf(META[b.nuvemshop_product_id].slug))) {
  const meta = META[p.nuvemshop_product_id];
  const imgs = images.products[meta.slug];
  if (imgs.length !== meta.alts.length) throw new Error('alts != imagens em ' + meta.slug);

  const options = p.variant_groups.sort((a, b) => a.index - b.index).map(g => ({ name: g.label, key: norm(g.label), values: g.options }));
  const variants = p.variants.map(v => {
    const opts = {};
    for (const [label, value] of Object.entries(v.options)) opts[norm(label)] = value;
    const base = v.image_url ? path.basename(v.image_url).replace(/-\d+-\d+\.(webp|jpg|png)$/i, '') : null;
    const imgIndex = base ? imgs.findIndex(i => i.nuvemshop_base === base) + 1 : 0;
    const id = meta.slug + '--' + (Object.values(opts).length ? Object.values(opts).map(norm).join('-') : 'unico');
    return {
      id, nuvemshopId: v.nuvemshop_variant_id, options: opts,
      stock: v.stock, // null = a loja não controla estoque desta variante
      available: v.available && (v.stock === null || v.stock > 0),
      price: v.price_cents, compareAt: v.compare_at_cents || null,
      image: (VARIANT_IMAGE_OVERRIDES[meta.slug] && Object.prototype.hasOwnProperty.call(VARIANT_IMAGE_OVERRIDES[meta.slug], opts.cor)) ? VARIANT_IMAGE_OVERRIDES[meta.slug][opts.cor] : (imgIndex > 0 ? imgIndex : null),
    };
  });

  const inst = p.variants[0].installments;
  let installments = null;
  if (inst) {
    const gw = Object.keys(inst)[0];
    installments = { gateway: gw, options: Object.entries(inst[gw]).map(([n, d]) => ({ n: Number(n), value: d.installment_value_cents, total: Math.round(d.total_value * 100), interestFree: !!d.without_interests })) };
  }

  const prices = new Set(variants.map(v => v.price));
  if (prices.size > 1) console.warn('ATENÇÃO: preços diferentes por variante em', meta.slug);

  products.push({
    id: meta.slug,
    nuvemshopId: p.nuvemshop_product_id,
    name: p.name,
    category: meta.category,
    price: variants[0].price,
    compareAt: null, // nenhum produto tem preço promocional real na loja
    description: p.description.filter(b => b.type === 'p').map(b => segments(b.html || b.text)),
    highlights: meta.highlights,
    material: meta.material,
    options,
    variants,
    images: imgs.map((img, i) => imageEntry(img, meta.alts[i])),
    installments,
    weightKg: p.weight_kg,
    sizeChart: null, // a loja não publica tabela de medidas: não inventar
    officialUrl: p.url,
    createdOrder: 0, // preenchido abaixo
  });

  imgs.forEach((img, i) => manifest.assets.push({
    kind: 'product-photo', product: p.name, productId: meta.slug, index: i + 1,
    sourceUrl: img.source_url, original: img.original, originalBytes: img.original_bytes, sha256: img.sha256,
    dimensions: `${img.width}x${img.height}`, derivatives: [...img.avif.map(a => a.src), ...img.webp.map(a => a.src)],
    alt: meta.alts[i], license: 'Use Roma — uso autorizado pelo cliente (confirmar)',
  }));
}
// Ordem de criação pelo id da Nuvemshop (maior = mais novo)
products.slice().sort((a, b) => a.nuvemshopId - b.nuvemshopId).forEach((p, i) => { p.createdOrder = i + 1; });

const editorial = {};
for (const [name, b] of Object.entries(images.banners)) {
  editorial[name] = { ...imageEntry(b, EDITORIAL[name].alt), products: EDITORIAL[name].products, role: b.role };
  manifest.assets.push({ kind: 'editorial-photo', name, role: b.role, sourceUrl: b.source_url, original: b.original, originalBytes: b.original_bytes, sha256: b.sha256, dimensions: `${b.width}x${b.height}`, derivatives: [...b.avif.map(a => a.src), ...b.webp.map(a => a.src)], alt: EDITORIAL[name].alt, products: EDITORIAL[name].products, license: 'Use Roma — uso autorizado pelo cliente (confirmar)' });
}
manifest.assets.push({ kind: 'logo', name: 'use-roma-logo', sourceUrl: images.logo.source_url, original: images.logo.original, sha256: images.logo.sha256, dimensions: '2000x2000 (PNG com transparência)', derivatives: [...images.logo.webp.map(w => w.src), ...images.logo.png.map(w => w.src), 'assets/icons/*'], palette: images.logo.palette.slice(0, 6), alt: 'Use Roma', license: 'Marca Use Roma — uso autorizado pelo cliente (confirmar)' });
manifest.assets.push({ kind: 'font', name: 'Zalando Sans / Zalando Sans Expanded', sourceUrl: 'https://fonts.google.com/specimen/Zalando+Sans', files: ['assets/fonts/ZalandoSans-Variable.woff2', 'assets/fonts/ZalandoSans-Italic-Variable.woff2', 'assets/fonts/ZalandoSansExpanded-Variable.woff2', 'assets/fonts/ZalandoSansExpanded-Italic-Variable.woff2'], license: 'SIL Open Font License 1.1 (ver assets/fonts/OFL-*.txt)', note: 'Mesmas famílias usadas pelo tema atual da loja.' });

const catalog = {
  updatedAt: '2026-12-11',
  source: 'Loja oficial Use Roma — consulta pública de 11/12/2026. Reconferir preços e estoque antes de publicar.',
  categories: CATEGORIES,
  colors: COLORS,
  products,
  editorial,
  logo: { file: 'assets/logo/use-roma-logo', webp: images.logo.webp.map(w => w.w), png: images.logo.png.map(w => w.w) },
};

const header = `/*!
 * Use Roma — catálogo de demonstração
 * ------------------------------------------------------------
 * Gerado a partir das páginas públicas da loja oficial (consulta de 11/12/2026).
 * Preços em centavos (inteiros). Estoque real por variante na data da consulta;
 * stock: null significa que a loja não controla o estoque daquela variante.
 * Nada aqui foi inventado: tamanhos, cores, descrições e parcelas vêm da loja.
 * Categorias foram derivadas dos nomes das peças (confirmar com a loja).
 * Tabela de medidas e cuidados: não publicados pela loja (sizeChart: null).
 */
`;
fs.writeFileSync(path.join(root, 'js', 'products.js'), header + 'window.ROMA_CATALOG = ' + JSON.stringify(catalog, null, 2) + ';\n');
fs.writeFileSync(path.join(root, 'assets', 'manifest.json'), JSON.stringify(manifest, null, 2));

for (const p of products) {
  console.log(p.id.padEnd(34), p.category.padEnd(15), String(p.price).padStart(6), p.variants.map(v => `${Object.values(v.options).join('/') || 'único'}:${v.stock}${v.image ? '@' + v.image : ''}`).join(' '));
}
console.log('produtos', products.length, '| manifesto', manifest.assets.length, 'ativos');
