/*!
 * Use Roma — núcleo
 * Utilitários sem dependências: DOM seguro, formatação, eventos, acessibilidade,
 * diálogos, imagens responsivas e registro de páginas.
 *
 * Segurança: todo texto vindo de dados ou do visitante entra no DOM por
 * textContent (via Roma.h). Não existe caminho para innerHTML aqui.
 */
(function (window, document) {
  'use strict';

  var Roma = (window.Roma = window.Roma || {});
  Roma.config = window.ROMA_CONFIG || {};
  Roma.catalog = window.ROMA_CATALOG || { products: [], categories: [], colors: {}, editorial: {} };
  document.documentElement.classList.add('js');

  /* ------------------------------------------------------------------ */
  /* Seletores                                                           */
  /* ------------------------------------------------------------------ */
  Roma.$ = function (sel, root) { return (root || document).querySelector(sel); };
  Roma.$$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  /* ------------------------------------------------------------------ */
  /* Construtor seguro de elementos                                      */
  /* h('a.card__link', { href, attrs, dataset, on, text, style }, ...filhos) */
  /* ------------------------------------------------------------------ */
  var SVG_NS = 'http://www.w3.org/2000/svg';
  var SVG_TAGS = { svg: 1, use: 1, path: 1, circle: 1, rect: 1, g: 1, line: 1, polyline: 1, defs: 1, linearGradient: 1, stop: 1 };
  // Propriedades atribuídas diretamente (o resto vira atributo, ex.: role, inputmode, aria-*).
  var PROP_KEYS = { id: 1, type: 1, value: 1, checked: 1, disabled: 1, hidden: 1, href: 1, src: 1, alt: 1, name: 1, placeholder: 1, title: 1, htmlFor: 1, tabIndex: 1, loading: 1, decoding: 1, width: 1, height: 1, min: 1, max: 1, step: 1, autocomplete: 1, maxLength: 1, required: 1, readOnly: 1, selected: 1, rel: 1, target: 1, sizes: 1, srcset: 1 };

  function appendChildren(el, children) {
    for (var i = 0; i < children.length; i++) {
      var c = children[i];
      if (c == null || c === false || c === true) continue;
      if (Array.isArray(c)) { appendChildren(el, c); continue; }
      el.appendChild(c instanceof Node ? c : document.createTextNode(String(c)));
    }
  }

  function h(tag, props) {
    var children = Array.prototype.slice.call(arguments, 2);
    var m = /^([a-zA-Z][\w-]*)?((?:[.#][\w-]+)*)$/.exec(tag || 'div');
    var name = (m && m[1]) || 'div';
    var isSvg = !!SVG_TAGS[name];
    var el = isSvg ? document.createElementNS(SVG_NS, name) : document.createElement(name);
    if (m && m[2]) {
      m[2].replace(/([.#])([\w-]+)/g, function (_, kind, val) {
        if (kind === '.') el.classList.add(val); else el.id = val;
      });
    }
    if (props && (typeof props !== 'object' || props instanceof Node || Array.isArray(props))) {
      children.unshift(props);
      props = null;
    }
    if (props) {
      Object.keys(props).forEach(function (key) {
        var v = props[key];
        if (v == null || v === false) return;
        if (key === 'class' || key === 'className') {
          (Array.isArray(v) ? v : String(v).split(/\s+/)).filter(Boolean).forEach(function (c) { el.classList.add(c); });
        } else if (key === 'text') {
          el.textContent = String(v);
        } else if (key === 'attrs') {
          Object.keys(v).forEach(function (a) {
            var av = v[a];
            if (av == null || av === false) return;
            el.setAttribute(a, av === true ? '' : String(av));
          });
        } else if (key === 'dataset') {
          Object.keys(v).forEach(function (d) { if (v[d] != null) el.dataset[d] = String(v[d]); });
        } else if (key === 'style') {
          if (typeof v === 'string') el.setAttribute('style', v);
          else Object.keys(v).forEach(function (s) { if (v[s] != null) el.style.setProperty(s, String(v[s])); });
        } else if (key === 'on') {
          Object.keys(v).forEach(function (evt) { el.addEventListener(evt, v[evt]); });
        } else if (key === 'ref') {
          v(el);
        } else if (key === 'html' || key === 'innerHTML') {
          throw new Error('Roma.h: innerHTML não é permitido. Use filhos ou text.');
        } else if (!isSvg && PROP_KEYS[key] && key in el) {
          el[key] = v;
        } else {
          el.setAttribute(key, v === true ? '' : String(v));
        }
      });
    }
    appendChildren(el, children);
    return el;
  }
  Roma.h = h;

  /** Ícone do sprite inline (<svg hidden> no topo de cada página). */
  Roma.icon = function (name, cls) {
    var svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('class', 'icon' + (cls ? ' ' + cls : ''));
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    var use = document.createElementNS(SVG_NS, 'use');
    use.setAttribute('href', '#i-' + name);
    svg.appendChild(use);
    return svg;
  };

  /** Esvazia um nó com segurança. */
  Roma.clear = function (el) { while (el && el.firstChild) el.removeChild(el.firstChild); return el; };

  /* ------------------------------------------------------------------ */
  /* Formatação                                                          */
  /* ------------------------------------------------------------------ */
  var BRL = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
  /** Centavos (inteiro) -> "R$ 49,90" */
  Roma.money = function (cents) { return BRL.format((Number(cents) || 0) / 100); };
  Roma.plural = function (n, one, many) { return n + ' ' + (n === 1 ? one : many); };
  Roma.date = function (d, opts) {
    try { return new Intl.DateTimeFormat('pt-BR', opts || { day: '2-digit', month: 'short', year: 'numeric' }).format(new Date(d)); }
    catch (e) { return ''; }
  };
  Roma.dateTime = function (d) {
    return Roma.date(d, { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
  };

  /** Normaliza para busca: minúsculas, sem acentos, espaços simples. "Calça" -> "calca" */
  Roma.norm = function (s) {
    return String(s == null ? '' : s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
  };
  Roma.slug = function (s) { return Roma.norm(s).replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, ''); };
  Roma.onlyDigits = function (s) { return String(s == null ? '' : s).replace(/\D+/g, ''); };
  Roma.formatCep = function (s) {
    var d = Roma.onlyDigits(s).slice(0, 8);
    return d.length > 5 ? d.slice(0, 5) + '-' + d.slice(5) : d;
  };
  Roma.clamp = function (n, min, max) { return Math.min(max, Math.max(min, n)); };

  /* ------------------------------------------------------------------ */
  /* Utilidades de tempo                                                 */
  /* ------------------------------------------------------------------ */
  Roma.debounce = function (fn, ms) {
    var t;
    return function () {
      var args = arguments, ctx = this;
      clearTimeout(t);
      t = setTimeout(function () { fn.apply(ctx, args); }, ms);
    };
  };
  Roma.raf = function (fn) {
    var queued = false;
    return function () {
      if (queued) return;
      queued = true;
      requestAnimationFrame(function () { queued = false; fn(); });
    };
  };
  Roma.wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  var uidN = 0;
  Roma.uid = function (prefix) { uidN += 1; return (prefix || 'ur') + '-' + uidN; };

  /* ------------------------------------------------------------------ */
  /* Preferências do usuário                                             */
  /* ------------------------------------------------------------------ */
  var mqReduce = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  var mqFine = window.matchMedia ? window.matchMedia('(hover: hover) and (pointer: fine)') : null;
  Roma.reducedMotion = function () { return !!(mqReduce && mqReduce.matches); };
  Roma.finePointer = function () { return !!(mqFine && mqFine.matches); };

  /* ------------------------------------------------------------------ */
  /* Barramento de eventos                                               */
  /* ------------------------------------------------------------------ */
  var bus = document.createElement('i');
  Roma.on = function (type, fn) { bus.addEventListener(type, fn); return function () { bus.removeEventListener(type, fn); }; };
  Roma.emit = function (type, detail) { bus.dispatchEvent(new CustomEvent(type, { detail: detail })); };

  /* ------------------------------------------------------------------ */
  /* URL                                                                 */
  /* ------------------------------------------------------------------ */
  Roma.params = function () { return new URLSearchParams(window.location.search); };
  Roma.url = function (page, params) {
    var qs = '';
    if (params) {
      var sp = new URLSearchParams();
      Object.keys(params).forEach(function (k) {
        var v = params[k];
        if (v == null || v === '' || (Array.isArray(v) && !v.length)) return;
        sp.set(k, Array.isArray(v) ? v.join(',') : String(v));
      });
      qs = sp.toString();
    }
    return page + (qs ? '?' + qs : '');
  };
  Roma.productUrl = function (id) { return Roma.url('produto.html', { id: id }); };

  /* ------------------------------------------------------------------ */
  /* Acessibilidade: anúncios e foco                                     */
  /* ------------------------------------------------------------------ */
  // Com um <dialog> modal aberto o resto da página fica inerte (fora da árvore
  // de acessibilidade), então cada diálogo tem as próprias regiões ao vivo.
  function ensureLiveRegions(host) {
    ['polite', 'assertive'].forEach(function (p) {
      if (!Roma.$(':scope > [data-live="' + p + '"]', host)) {
        host.appendChild(h('div.u-sr-only', { dataset: { live: p }, attrs: { 'aria-live': p, 'aria-atomic': 'true' } }));
      }
    });
  }
  function liveRegion(politeness) {
    var host = (Roma.dialog && Roma.dialog.top()) || document.body;
    ensureLiveRegions(host);
    return Roma.$(':scope > [data-live="' + politeness + '"]', host);
  }
  /** Lê uma mensagem para leitores de tela (polite | assertive). */
  Roma.announce = function (message, politeness) {
    var p = politeness === 'assertive' ? 'assertive' : 'polite';
    var first = liveRegion(p);
    first.textContent = '';
    // o diálogo do topo pode mudar nesse intervalo (ex.: folha fecha, sacola abre)
    setTimeout(function () {
      var el = liveRegion(p);
      if (el !== first) el.textContent = '';
      setTimeout(function () { el.textContent = message; }, el !== first ? 50 : 0);
    }, 60);
  };

  var FOCUSABLE = 'a[href], area[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"]), summary';
  Roma.focusables = function (root) {
    return Roma.$$(FOCUSABLE, root).filter(function (el) {
      return !el.hasAttribute('inert') && !el.closest('[inert]') && (el.offsetWidth || el.offsetHeight || el.getClientRects().length);
    });
  };

  /**
   * Re-renderiza um contêiner sem perder o foco do teclado: procura o mesmo
   * controle (mesmo [data-key] + aria-label) depois da renderização.
   */
  Roma.preserveFocus = function (container, render) {
    var a = document.activeElement;
    var info = null;
    if (a && container && container.contains(a) && a !== container) {
      var holder = a.closest('[data-key]');
      info = { key: holder ? holder.dataset.key : null, label: a.getAttribute('aria-label'), tag: a.tagName, cls: a.className };
    }
    render();
    if (!info) return;
    var scope = info.key ? Roma.$$('[data-key]', container).find(function (el) { return el.dataset.key === info.key; }) : container;
    var target = null;
    if (scope) {
      var cands = Roma.$$('button, input, a, select, textarea', scope);
      target = cands.find(function (el) { return el.tagName === info.tag && el.getAttribute('aria-label') === info.label && !el.disabled; }) ||
        cands.find(function (el) { return el.tagName === 'INPUT' && !el.disabled; }) ||
        cands.find(function (el) { return !el.disabled; });
    }
    if (!target) target = Roma.focusables(container)[0];
    if (target) target.focus({ preventScroll: true });
  };

  /* ------------------------------------------------------------------ */
  /* Diálogos (gaveta, modal, folha inferior) sobre <dialog> nativo      */
  /* - showModal(): fundo inerte e Esc nativos                           */
  /* - devolve o foco a quem abriu                                       */
  /* - animação de saída antes de fechar                                 */
  /* ------------------------------------------------------------------ */
  var openStack = [];
  function lockScroll() { document.documentElement.classList.add('is-locked'); }
  function unlockScroll() { if (!openStack.length) document.documentElement.classList.remove('is-locked'); }

  Roma.dialog = {
    open: function (dialog, opts) {
      if (!dialog) return;
      opts = opts || {};
      if (dialog.open) return;
      dialog._returnFocus = opts.returnFocus || document.activeElement;
      dialog._onClose = opts.onClose || null;
      dialog.classList.remove('is-closing');
      if (typeof dialog.showModal === 'function') {
        try { dialog.showModal(); } catch (e) { dialog.setAttribute('open', ''); }
      } else {
        dialog.setAttribute('open', '');
      }
      openStack.push(dialog);
      lockScroll();
      ensureLiveRegions(dialog);
      if (!dialog._romaBound) {
        dialog._romaBound = true;
        dialog.addEventListener('cancel', function (e) { e.preventDefault(); Roma.dialog.close(dialog); });
        dialog.addEventListener('click', function (e) {
          // [data-dialog-close] delegado: vale também para conteúdo renderizado depois
          var closer = e.target.closest && e.target.closest('[data-dialog-close]');
          if (closer && closer.closest('dialog') === dialog) { Roma.dialog.close(dialog); return; }
          if (e.target !== dialog) return;
          var r = dialog.getBoundingClientRect();
          var inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
          // clique no ::backdrop (fora da caixa) fecha
          if (!inside || dialog.classList.contains('dialog--sheet') || dialog.dataset.closeOnSelf === 'true') Roma.dialog.close(dialog);
        });
      }
      var target = opts.initialFocus ? (typeof opts.initialFocus === 'string' ? Roma.$(opts.initialFocus, dialog) : opts.initialFocus) : Roma.$('[autofocus]', dialog);
      requestAnimationFrame(function () {
        dialog.classList.add('is-open');
        if (target && target.focus) target.focus({ preventScroll: true });
      });
      Roma.emit('dialog:open', { dialog: dialog });
    },
    /** opts: { restoreFocus: false (não devolve o foco), onClosed: fn } */
    close: function (dialog, opts) {
      opts = opts && typeof opts === 'object' ? opts : {};
      if (!dialog || !dialog.open || dialog.classList.contains('is-closing')) return;
      dialog.classList.add('is-closing');
      dialog.classList.remove('is-open');
      var done = false;
      var finish = function () {
        if (done) return;
        done = true;
        dialog.classList.remove('is-closing');
        if (typeof dialog.close === 'function') { try { dialog.close(); } catch (e) { dialog.removeAttribute('open'); } }
        else dialog.removeAttribute('open');
        openStack = openStack.filter(function (d) { return d !== dialog; });
        unlockScroll();
        var rf = dialog._returnFocus;
        if (opts.restoreFocus !== false && rf && document.contains(rf) && rf.focus) rf.focus({ preventScroll: true });
        if (dialog._onClose) dialog._onClose();
        if (opts.onClosed) opts.onClosed();
        Roma.emit('dialog:close', { dialog: dialog });
      };
      if (Roma.reducedMotion()) return finish();
      dialog.addEventListener('animationend', finish, { once: true });
      setTimeout(finish, 420);
    },
    closeAll: function () { openStack.slice().reverse().forEach(function (d) { Roma.dialog.close(d); }); },
    isOpen: function () { return openStack.length > 0; },
    /** Diálogo modal aberto mais recente (onde toasts e anúncios devem aparecer). */
    top: function () { return openStack.length ? openStack[openStack.length - 1] : null; },
  };

  /* ------------------------------------------------------------------ */
  /* Imagens responsivas                                                 */
  /* image: { file, w, h, avif:[w...], webp:[w...], color, lqip, alt }   */
  /* ------------------------------------------------------------------ */
  function srcset(file, widths, ext) {
    return widths.map(function (w) { return file + '-' + w + '.' + ext + ' ' + w + 'w'; }).join(', ');
  }
  Roma.srcset = srcset;
  Roma.imageSrc = function (image, target) {
    var ws = image.webp.slice().sort(function (a, b) { return a - b; });
    var pick = ws.find(function (w) { return w >= (target || 900); }) || ws[ws.length - 1];
    return image.file + '-' + pick + '.webp';
  };
  /**
   * <picture> com AVIF + WebP, dimensões explícitas (sem CLS) e placeholder
   * desfocado (LQIP) no contêiner até a foto carregar.
   */
  Roma.picture = function (image, opts) {
    opts = opts || {};
    // Ordem importa: loading/sizes/srcset antes de src evita download duplo e respeita o lazy.
    var img = h('img', {
      loading: opts.loading || 'lazy',
      decoding: 'async',
      width: image.w,
      height: image.h,
      attrs: { fetchpriority: opts.fetchpriority || null, draggable: 'false' },
      class: opts.imgClass,
      sizes: opts.sizes || '100vw',
      srcset: srcset(image.file, image.webp, 'webp'),
      alt: opts.alt != null ? opts.alt : image.alt || '',
      src: Roma.imageSrc(image, opts.fallbackWidth || 900),
    });
    var pic = h('picture', { class: ['media', opts.className], style: { '--ph': image.color, '--lqip': image.lqip ? 'url("' + image.lqip + '")' : null } },
      image.avif && image.avif.length ? h('source', { type: 'image/avif', srcset: srcset(image.file, image.avif, 'avif'), sizes: opts.sizes || '100vw' }) : null,
      h('source', { type: 'image/webp', srcset: srcset(image.file, image.webp, 'webp'), sizes: opts.sizes || '100vw' }),
      img
    );
    Roma.watchImage(img);
    return pic;
  };
  /** Marca .is-loaded quando a imagem termina (inclusive as já em cache). */
  Roma.watchImage = function (img) {
    var done = function () { img.classList.add('is-loaded'); var p = img.closest('.media'); if (p) p.classList.add('is-loaded'); };
    if (img.complete && img.naturalWidth) done();
    else {
      img.addEventListener('load', done, { once: true });
      img.addEventListener('error', function () { var p = img.closest('.media'); if (p) p.classList.add('is-error'); done(); }, { once: true });
    }
  };

  /* ------------------------------------------------------------------ */
  /* Catálogo: acesso síncrono aos dados locais                          */
  /* (os serviços assíncronos ficam em services.js)                      */
  /* ------------------------------------------------------------------ */
  Roma.product = function (id) {
    return Roma.catalog.products.find(function (p) { return p.id === id; }) || null;
  };
  Roma.variant = function (product, variantId) {
    if (!product) return null;
    return product.variants.find(function (v) { return v.id === variantId; }) || null;
  };
  Roma.category = function (id) {
    return Roma.catalog.categories.find(function (c) { return c.id === id; }) || null;
  };
  Roma.colorInfo = function (name) {
    var key = Roma.slug(name);
    return Roma.catalog.colors[key] || { name: name, hex: '#d8d2c8' };
  };
  /** Estoque utilizável de uma variante (null = sem controle -> limite demo). */
  Roma.variantMax = function (variant) {
    var cap = (Roma.config.demo && Roma.config.demo.maxQtyPerItem) || 10;
    if (!variant || !variant.available) return 0;
    if (variant.stock == null) return cap;
    return Math.max(0, Math.min(cap, variant.stock));
  };
  Roma.productAvailable = function (product) {
    return product.variants.some(function (v) { return Roma.variantMax(v) > 0; });
  };
  Roma.productStock = function (product) {
    var total = 0, untracked = false;
    product.variants.forEach(function (v) { if (v.stock == null) untracked = true; else if (v.available) total += v.stock; });
    return untracked ? null : total;
  };
  /** Descrição curta das opções de uma variante: "Preto · M" */
  Roma.variantLabel = function (product, variant) {
    if (!product || !variant) return '';
    return product.options.map(function (o) { return variant.options[o.key]; }).filter(Boolean).join(' · ');
  };
  /** Maior parcelamento disponível (dados da loja). */
  Roma.bestInstallment = function (product) {
    if (!product || !product.installments) return null;
    var opts = product.installments.options.slice().sort(function (a, b) { return b.n - a.n; });
    return opts.length && opts[0].n > 1 ? opts[0] : null;
  };

  /* ------------------------------------------------------------------ */
  /* Registro e inicialização de páginas                                 */
  /* ------------------------------------------------------------------ */
  var pages = {};
  var boots = [];
  /** Roma.page('produto', fn) — roda quando <body data-page="produto">. */
  Roma.page = function (name, fn) { pages[name] = fn; };
  /** Roma.ready(fn) — inicializações comuns (cabeçalho, sacola, etc.). */
  Roma.ready = function (fn) { boots.push(fn); };
  Roma.boot = function () {
    if (Roma._booted) return;
    Roma._booted = true;
    boots.forEach(function (fn) {
      try { fn(); } catch (e) { if (window.console) console.error('[Use Roma] falha ao iniciar módulo', e); }
    });
    var name = document.body && document.body.dataset.page;
    if (name && pages[name]) {
      try { pages[name](); } catch (e) { if (window.console) console.error('[Use Roma] falha na página ' + name, e); }
    }
    // fotos escritas no HTML (não criadas por Roma.picture) também ganham o fade-in
    Roma.$$('.media img').forEach(function (img) { Roma.watchImage(img); });
    document.documentElement.classList.add('is-ready');
    Roma.emit('roma:ready');
  };
  document.addEventListener('DOMContentLoaded', function () { Roma.boot(); });
})(window, document);
