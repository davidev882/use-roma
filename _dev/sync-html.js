#!/usr/bin/env node
/*
 * Use Roma — ferramenta OPCIONAL de desenvolvimento (Node 18+).
 * A loja não depende dela: os HTML já saem prontos e abrem direto no navegador.
 *
 * O que faz, em todos os *.html da raiz:
 *   1. Troca os blocos  <!-- @partial:nome --> ... <!-- /@partial:nome -->
 *      pelo conteúdo de _dev/partials/nome.html (cabeçalho, rodapé, diálogos...).
 *   2. Gera as imagens  <!-- @picture chave atributos --> ... <!-- /@picture -->
 *      a partir de js/products.js (AVIF + WebP, dimensões e LQIP).
 *      chave: editorial-01 · logo · produto:body-poa:1
 *
 * Uso:  node _dev/sync-html.js                   (aplica em todos)
 *       node _dev/sync-html.js catalogo.html     (só nos arquivos citados)
 *       node _dev/sync-html.js --check           (só confere; sai com código 1 se algo mudaria)
 */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '..');
const PARTIALS = path.join(__dirname, 'partials');
const CHECK = process.argv.includes('--check');

function loadCatalog() {
  const sandbox = { window: {} };
  vm.createContext(sandbox);
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'js', 'products.js'), 'utf8'), sandbox);
  return sandbox.window.ROMA_CATALOG;
}
const catalog = loadCatalog();

function attrsOf(s) {
  const out = {};
  String(s || '').replace(/([\w-]+)="([^"]*)"/g, (_, k, v) => { out[k] = v; });
  return out;
}
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const srcset = (file, widths, ext) => widths.map((w) => `${file}-${w}.${ext} ${w}w`).join(', ');

function imageFor(key) {
  if (catalog.editorial[key]) return catalog.editorial[key];
  const m = /^produto:([\w-]+):(\d+)$/.exec(key);
  if (m) {
    const p = catalog.products.find((x) => x.id === m[1]);
    if (!p) throw new Error('Produto não encontrado: ' + m[1]);
    const img = p.images[Number(m[2]) - 1];
    if (!img) throw new Error('Imagem não encontrada: ' + key);
    return img;
  }
  throw new Error('Imagem desconhecida: ' + key);
}

function picture(key, a, indent) {
  const img = imageFor(key);
  const sizes = a.sizes || '100vw';
  const fallbackW = Number(a.fallback || 1280);
  const webp = img.webp.slice().sort((x, y) => x - y);
  const pick = webp.find((w) => w >= fallbackW) || webp[webp.length - 1];
  const style = [`--ph:${img.color}`];
  if (img.lqip) style.push(`--lqip:url('${img.lqip}')`);
  const cls = ['media'].concat(a.class ? a.class.split(/\s+/) : []).join(' ');
  const alt = a.alt != null ? a.alt : (img.alt || '');
  const lines = [
    `<picture class="${esc(cls)}" style="${esc(style.join(';'))}">`,
    img.avif && img.avif.length ? `  <source type="image/avif" srcset="${srcset(img.file, img.avif, 'avif')}" sizes="${esc(sizes)}">` : null,
    `  <source type="image/webp" srcset="${srcset(img.file, img.webp, 'webp')}" sizes="${esc(sizes)}">`,
    `  <img src="${img.file}-${pick}.webp" srcset="${srcset(img.file, img.webp, 'webp')}" sizes="${esc(sizes)}" width="${img.w}" height="${img.h}" alt="${esc(alt)}" loading="${a.loading || 'lazy'}" decoding="async"${a.fetchpriority ? ` fetchpriority="${esc(a.fetchpriority)}"` : ''}${a.imgclass ? ` class="${esc(a.imgclass)}"` : ''} draggable="false">`,
    `</picture>`,
  ].filter(Boolean);
  return lines.map((l) => indent + l).join('\n');
}

const partialCache = {};
function partial(name) {
  if (!(name in partialCache)) {
    const file = path.join(PARTIALS, name + '.html');
    if (!fs.existsSync(file)) throw new Error('Parcial não encontrado: ' + name);
    partialCache[name] = fs.readFileSync(file, 'utf8').replace(/\s+$/, '');
  }
  return partialCache[name];
}

function processHtml(src) {
  let out = src.replace(/<!-- @partial:([\w-]+) -->[\s\S]*?<!-- \/@partial:\1 -->/g, (_, name) =>
    `<!-- @partial:${name} -->\n${partial(name)}\n<!-- /@partial:${name} -->`);
  out = out.replace(/([ \t]*)<!-- @picture ([\w:-]+)((?:\s+[\w-]+="[^"]*")*)\s*-->[\s\S]*?<!-- \/@picture -->/g, (_, indent, key, attrs) =>
    `${indent}<!-- @picture ${key}${attrs} -->\n${picture(key, attrsOf(attrs), indent)}\n${indent}<!-- /@picture -->`);
  return out;
}

let changed = 0;
// Arquivos específicos podem ser passados: node _dev/sync-html.js produto.html carrinho.html
const only = process.argv.slice(2).filter((a) => a.endsWith('.html')).map((a) => path.basename(a));
for (const f of fs.readdirSync(ROOT).filter((x) => x.endsWith('.html') && (!only.length || only.includes(x)))) {
  const file = path.join(ROOT, f);
  const src = fs.readFileSync(file, 'utf8');
  const out = processHtml(src);
  if (out !== src) {
    changed++;
    if (CHECK) console.log('desatualizado:', f);
    else { fs.writeFileSync(file, out); console.log('atualizado:', f); }
  }
}
if (!changed) console.log('Tudo sincronizado.');
if (CHECK && changed) process.exit(1);
