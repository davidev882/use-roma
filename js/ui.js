/*!
 * Use Roma — interface compartilhada
 *   Roma.toast(msg, { tone: 'info'|'success'|'error', action: { label, onClick }, timeout, announce })
 *   Roma.search.query(texto)            busca sem acento, com tolerância a 1 erro de digitação
 *   Roma.ui.productCard(produto, opts)  card de produto (preço e botão sempre visíveis)
 *   Roma.ui.variantPicker(produto, opts) seletor de cor/tamanho com estoque real
 *   Roma.ui.quickAdd(id, { returnFocus }) adição rápida (folha no celular, painel no desktop)
 *   Roma.ui.addToCart(id, varianteId, qtd, { sourceImg, sourceRect, returnFocus })
 *   Roma.ui.highlight(texto, busca)     destaca termos com <mark> (sem innerHTML)
 *   Roma.ui.skeletonCards(n) · Roma.ui.initScrollers(raiz) · Roma.ui.colorPhoto(produto, cor)
 * Inicializa: barra de benefícios, cabeçalho, menu, busca, acordeões, newsletter,
 * links de contato configuráveis e ano do rodapé.
 */
(function (window, document) {
  'use strict';
  var Roma = window.Roma;
  var h = Roma.h;
  var ui = (Roma.ui = Roma.ui || {});
  var C = Roma.config || {};

  /* ================================================================== */
  /* Toasts                                                              */
  /* Ficam dentro do diálogo modal do topo quando houver um aberto        */
  /* (fora dele a página está inerte e o botão "Desfazer" não responderia) */
  /* ================================================================== */
  var toastBox = null;
  function toastHost() {
    if (!toastBox) toastBox = h('div.toasts', { attrs: { role: 'region', 'aria-label': 'Avisos' } });
    var host = Roma.dialog.top() || document.body;
    if (toastBox.parentNode !== host) host.appendChild(toastBox);
    return toastBox;
  }
  Roma.on('dialog:open', function () { if (toastBox && toastBox.childElementCount) toastHost(); });
  Roma.on('dialog:close', function () {
    var p = toastBox && toastBox.parentNode;
    if (p && p.tagName === 'DIALOG' && !p.open) toastHost();
  });

  Roma.toast = function (message, opts) {
    opts = opts || {};
    var tone = opts.tone || 'info';
    var box = toastHost();
    while (box.childElementCount >= 3) box.removeChild(box.firstElementChild);

    var el, timer = null, startedAt = 0, hover = false, focused = false, closed = false, cameFrom = null;
    var remaining = opts.timeout || (opts.action ? 7000 : 4500);

    function close() {
      if (closed) return;
      closed = true;
      clearTimeout(timer);
      var hadFocus = el.contains(document.activeElement);
      var remove = function () {
        if (!el.parentNode) return;
        el.parentNode.removeChild(el);
        if (hadFocus) {
          var back = cameFrom && document.contains(cameFrom) ? cameFrom : (Roma.dialog.top() && Roma.focusables(Roma.dialog.top())[0]);
          if (back && back.focus) back.focus({ preventScroll: true });
        }
      };
      el.classList.add('is-leaving');
      if (Roma.reducedMotion()) return remove();
      el.addEventListener('animationend', remove, { once: true });
      setTimeout(remove, 400);
    }
    function resume() {
      if (closed || timer) return;
      startedAt = Date.now();
      timer = setTimeout(close, Math.max(1500, remaining));
    }
    function pause() {
      if (!timer) return;
      clearTimeout(timer);
      timer = null;
      remaining -= Date.now() - startedAt;
    }
    function sync() { if (hover || focused) pause(); else resume(); }

    var action = opts.action ? h('button.toast__action', {
      type: 'button',
      on: { click: function () { try { opts.action.onClick(); } finally { close(); } } },
    }, opts.action.label) : null;

    el = h('div.toast.toast--' + tone, {
      on: {
        mouseenter: function () { hover = true; sync(); },
        mouseleave: function () { hover = false; sync(); },
        focusin: function (e) { if (!focused) cameFrom = e.relatedTarget; focused = true; sync(); },
        focusout: function (e) { if (!el.contains(e.relatedTarget)) { focused = false; sync(); } },
      },
    },
      Roma.icon(tone === 'error' ? 'alert' : tone === 'success' ? 'check' : 'info', 'toast__icon'),
      h('p.toast__msg', message),
      action,
      h('button.toast__close', { type: 'button', attrs: { 'aria-label': 'Fechar aviso' }, on: { click: close } }, Roma.icon('close'))
    );
    box.appendChild(el);
    if (opts.announce !== false) {
      Roma.announce(message + (opts.action ? ' Opção disponível no aviso: ' + opts.action.label + '.' : ''), tone === 'error' ? 'assertive' : 'polite');
    }
    resume();
    return { close: close, el: el };
  };

  /* ================================================================== */
  /* Destaque de termos (mapeia posições sem acento para o texto original) */
  /* ================================================================== */
  var STOP = { de: 1, da: 1, do: 1, das: 1, dos: 1, e: 1, com: 1, em: 1, para: 1, pra: 1, a: 1, o: 1, as: 1, os: 1, na: 1, no: 1 };
  function tokens(q) {
    var all = Roma.norm(q).replace(/[^a-z0-9 ]+/g, ' ').split(' ').filter(Boolean);
    var useful = all.filter(function (t) { return !STOP[t]; });
    return useful.length ? useful : all;
  }

  ui.highlight = function (text, q) {
    var frag = document.createDocumentFragment();
    var toks = tokens(q);
    text = String(text == null ? '' : text);
    if (!toks.length) { frag.appendChild(document.createTextNode(text)); return frag; }
    var chars = [], map = [];
    for (var i = 0; i < text.length; i++) {
      var n = Roma.norm(text[i]) || (text[i] === ' ' ? ' ' : '');
      for (var k = 0; k < n.length; k++) { chars.push(n[k]); map.push(i); }
    }
    var ns = chars.join('');
    var marks = [];
    toks.forEach(function (t) {
      var idx = ns.indexOf(t);
      while (idx > -1) {
        for (var j = idx; j < idx + t.length; j++) marks[map[j]] = true;
        idx = ns.indexOf(t, idx + t.length);
      }
    });
    var run = '', state = !!marks[0];
    for (var x = 0; x <= text.length; x++) {
      var m = !!marks[x];
      if (x === text.length || m !== state) {
        if (run) frag.appendChild(state ? h('mark', run) : document.createTextNode(run));
        run = '';
        state = m;
      }
      if (x < text.length) run += text[x];
    }
    return frag;
  };

  /* ================================================================== */
  /* Busca local                                                         */
  /* ================================================================== */
  function stem(w) {
    if (w.length > 4 && /oes$/.test(w)) return w.slice(0, -3) + 'ao';
    if (w.length > 4 && /ies$/.test(w)) return w.slice(0, -3) + 'y';
    if (w.length > 3 && /s$/.test(w)) return w.slice(0, -1);
    return w;
  }
  // distância de edição <= 1 (troca, inclusão ou omissão de uma letra)
  function near(a, b) {
    if (Math.abs(a.length - b.length) > 1) return false;
    var i = 0, j = 0, edits = 0;
    while (i < a.length && j < b.length) {
      if (a[i] === b[j]) { i++; j++; continue; }
      if (++edits > 1) return false;
      if (a.length > b.length) i++;
      else if (a.length < b.length) j++;
      else { i++; j++; }
    }
    return edits + (a.length - i) + (b.length - j) <= 1;
  }
  function descText(p) {
    return (p.description || []).map(function (par) { return par.map(function (r) { return r.t; }).join(''); }).join(' ');
  }

  var index = null;
  function buildIndex() {
    index = Roma.catalog.products.map(function (p) {
      var cat = Roma.category(p.category);
      var cor = p.options.find(function (o) { return o.key === 'cor'; });
      var name = Roma.norm(p.name);
      return {
        p: p,
        name: name,
        words: name.split(' '),
        cat: cat ? Roma.norm(cat.name).split(' ') : [],
        colors: cor ? cor.values.map(Roma.norm) : [],
        material: Roma.norm(p.material || ''),
        text: Roma.norm(descText(p) + ' ' + (p.highlights || []).join(' ')),
      };
    });
  }
  function wordScore(t, w, exact, prefix, fuzzy) {
    var st = stem(t), sw = stem(w);
    if (w === t || sw === st) return exact;
    if (w.indexOf(t) === 0 || sw.indexOf(st) === 0) return prefix;
    if (fuzzy && t.length >= 4 && near(t, w.slice(0, t.length))) return fuzzy;
    return 0;
  }
  function scoreToken(t, e) {
    var best = 0;
    e.words.forEach(function (w) { best = Math.max(best, wordScore(t, w, 40, 30, 12)); });
    if (best < 18 && t.length >= 3 && e.name.indexOf(t) > -1) best = 18;
    e.cat.forEach(function (w) { best = Math.max(best, wordScore(t, w, 22, 16, 8)); });
    e.colors.forEach(function (c) { best = Math.max(best, wordScore(t, c, 24, 20, 8)); });
    if (best < 10 && t.length >= 3 && e.material.indexOf(t) > -1) best = 10;
    if (best === 0 && t.length >= 3 && e.text.indexOf(t) > -1) best = 5;
    return best;
  }

  Roma.search = {
    tokens: tokens,
    /** { products: [{ product, score }], categories: [...], colors: [...] } */
    query: function (q, limit) {
      if (!index) buildIndex();
      var toks = tokens(q);
      if (!toks.length) return { products: [], categories: [], colors: [], tokens: toks };
      var products = [];
      index.forEach(function (e) {
        var total = 0;
        for (var i = 0; i < toks.length; i++) {
          var s = scoreToken(toks[i], e);
          if (!s) return; // todos os termos precisam aparecer
          total += s;
        }
        products.push({ product: e.p, score: total + (Roma.productAvailable(e.p) ? 3 : 0) + (e.p.createdOrder || 0) * 0.01 });
      });
      products.sort(function (a, b) { return b.score - a.score; });

      var categories = Roma.catalog.categories.filter(function (c) {
        var words = Roma.norm(c.name).split(' ');
        return toks.some(function (t) { return words.some(function (w) { return wordScore(t, w, 1, 1, t.length >= 4 ? 1 : 0); }); });
      }).map(function (c) {
        return { id: c.id, name: c.name, count: Roma.catalog.products.filter(function (p) { return p.category === c.id; }).length };
      });

      var colors = [];
      Object.keys(Roma.catalog.colors || {}).forEach(function (key) {
        var info = Roma.catalog.colors[key];
        var n = Roma.norm(info.name);
        if (!toks.some(function (t) { return wordScore(t, n, 1, 1, t.length >= 4 ? 1 : 0); })) return;
        var count = Roma.catalog.products.filter(function (p) {
          var o = p.options.find(function (x) { return x.key === 'cor'; });
          return o && o.values.some(function (v) { return Roma.norm(v) === n; });
        }).length;
        if (count) colors.push({ key: key, name: info.name, hex: info.hex, count: count });
      });

      return { products: limit ? products.slice(0, limit) : products, categories: categories, colors: colors, tokens: toks };
    },
  };

  /* ================================================================== */
  /* Card de produto                                                     */
  /* ================================================================== */
  var CARD_SIZES = '(min-width: 1200px) 23vw, (min-width: 768px) 31vw, 46vw';

  function colorValues(p) {
    var o = p.options.find(function (x) { return x.key === 'cor'; });
    return o ? o.values : [];
  }

  ui.productCard = function (p, opts) {
    opts = opts || {};
    var available = Roma.productAvailable(p);
    var sizes = opts.sizes || CARD_SIZES;
    var url = Roma.productUrl(p.id);
    var main = Roma.picture(p.images[0], {
      sizes: sizes,
      alt: p.images[0].alt || p.name,
      loading: opts.eager ? 'eager' : 'lazy',
      fetchpriority: opts.eager ? 'high' : null,
    });
    var alt = p.images[1] && Roma.finePointer() && opts.swap !== false
      ? Roma.picture(p.images[1], { sizes: sizes, alt: '', className: 'card__alt' })
      : null;

    var colors = colorValues(p);
    var dots = colors.length > 1 ? h('ul.dots', { attrs: { 'aria-hidden': 'true' } },
      colors.slice(0, 4).map(function (c) { return h('li.dots__item', { style: { '--c': Roma.colorInfo(c).hex }, title: c }); }),
      colors.length > 4 ? h('li.dots__more', '+' + (colors.length - 4)) : null
    ) : null;
    var colorsSr = colors.length > 1 ? h('p.u-sr-only', colors.length + ' cores: ' + colors.join(', ') + '.') : null;

    var Tag = opts.headingLevel || 'h3';
    var add = available
      ? h('button.btn.btn--sm.card__add', {
          type: 'button',
          dataset: { quickAdd: p.id },
          attrs: { 'aria-label': 'Adicionar ' + p.name + ' à sacola', 'aria-haspopup': p.variants.length > 1 ? 'dialog' : null },
        }, Roma.icon('bag-plus'), h('span.card__add-label', 'Adicionar'))
      : h('span.card__soldout', 'Esgotado');

    var card = h('article.card' + (available ? '' : '.is-soldout'), { dataset: { productId: p.id } },
      h('div.card__media',
        main,
        alt,
        !available ? h('ul.card__badges', h('li.badge.badge--ink', 'Esgotado')) : null,
        h('button.icon-btn.card__fav', { type: 'button', dataset: { favToggle: p.id }, attrs: { 'aria-pressed': 'false', 'aria-label': 'Adicionar ' + p.name + ' aos favoritos' } }, Roma.icon('heart'))
      ),
      h('div.card__body',
        h(Tag + '.card__title', h('a', { href: url }, p.name)),
        h('p.card__price.price', h('span.u-sr-only', 'Preço: '), Roma.money(p.price)),
        colorsSr,
        h('div.card__foot', dots || h('span'), add)
      )
    );
    if (Roma.favorites) Roma.favorites.sync(card);
    return opts.asListItem === false ? card : h('li', card);
  };

  ui.skeletonCards = function (n) {
    var out = [];
    for (var i = 0; i < n; i++) {
      out.push(h('li', { attrs: { 'aria-hidden': 'true' } }, h('div.skeleton-card',
        h('div.skeleton.skeleton-card__media'),
        h('div.skeleton.skeleton-line'),
        h('div.skeleton.skeleton-line.skeleton-line--short')
      )));
    }
    return out;
  };

  /** Foto de uma cor: { index (0-based) | null, shownColor } — evita mostrar a cor errada sem aviso. */
  ui.colorPhoto = function (p, color) {
    var withImg = p.variants.filter(function (v) { return v.image; });
    var own = withImg.find(function (v) { return v.options.cor === color; });
    if (own) return { index: own.image - 1, shownColor: color, own: true };
    var first = withImg[0];
    return { index: null, shownColor: first ? first.options.cor || null : null, own: false };
  };

  /** "de 6 a 9 dias úteis" */
  ui.daysLabel = function (days) {
    if (!days) return '';
    return days[0] === days[1] ? days[0] + ' dias úteis' : 'de ' + days[0] + ' a ' + days[1] + ' dias úteis';
  };

  /* ================================================================== */
  /* Calculadora de frete (produto, sacola e checkout)                   */
  /* opts: { idPrefix, label, snapshot: fn, selectable, selectedId,       */
  /*         onSelect(quote, option), onQuote(quote), autoRun }           */
  /* ================================================================== */
  ui.shippingCalculator = function (opts) {
    opts = opts || {};
    var id = opts.idPrefix || Roma.uid('frete');
    var saved = Roma.store.get('cep', '');
    var input = h('input.input', {
      id: id + '-cep', name: 'cep', type: 'text', placeholder: '00000-000', autocomplete: 'postal-code', maxLength: 9,
      value: opts.cep || (typeof saved === 'string' ? saved : ''),
      attrs: { inputmode: 'numeric', 'aria-describedby': id + '-erro ' + id + '-dica' },
    });
    var err = h('p.field__error', { id: id + '-erro' });
    var btn = h('button.btn.btn--ghost', { type: 'submit' }, 'Calcular');
    var out = h('div.ship__out', { attrs: { 'aria-live': 'polite' } });
    var busy = false;
    var lastQuote = null;

    input.addEventListener('input', function () {
      var f = Roma.formatCep(input.value);
      if (f !== input.value) input.value = f;
      if (input.getAttribute('aria-invalid') === 'true' && Roma.onlyDigits(f).length === 8) { input.removeAttribute('aria-invalid'); err.textContent = ''; }
    });

    function renderQuote(q) {
      Roma.clear(out);
      var where = 'CEP ' + q.cep + (q.uf ? ' · ' + q.uf : '');
      if (opts.selectable) {
        var name = id + '-opcao';
        var selId = typeof opts.selectedId === 'function' ? opts.selectedId() : opts.selectedId;
        var list = h('div.ship__list');
        q.options.forEach(function (o, i) {
          var rid = name + '-' + i;
          var radio = h('input', { type: 'radio', id: rid, name: name, value: o.id, checked: selId ? selId === o.id : false,
            on: { change: function () { if (radio.checked && opts.onSelect) opts.onSelect(q, o); } } });
          list.appendChild(h('label.ship__opt', { htmlFor: rid }, radio,
            h('span.ship__name', o.name, h('span.ship__days', ui.daysLabel(o.days))),
            h('span.ship__price.price', Roma.money(o.priceCents))));
        });
        out.appendChild(h('fieldset.ship__set', h('legend.ship__where', 'Entrega para ' + where + ' (valores fictícios)'), list));
      } else {
        out.appendChild(h('p.ship__where', 'Entrega para ' + where + ' (valores fictícios)'));
        out.appendChild(h('ul.ship__list', { attrs: { role: 'list' } }, q.options.map(function (o) {
          return h('li.ship__opt', h('span.ship__name', o.name, h('span.ship__days', ui.daysLabel(o.days))), h('span.ship__price.price', Roma.money(o.priceCents)));
        })));
      }
    }

    function run() {
      if (busy) return;
      var digits = Roma.onlyDigits(input.value);
      if (digits.length !== 8) {
        input.setAttribute('aria-invalid', 'true');
        err.textContent = 'Digite um CEP com 8 números, como 30130-100.';
        input.focus();
        return;
      }
      input.removeAttribute('aria-invalid');
      err.textContent = '';
      busy = true;
      btn.classList.add('is-loading');
      btn.setAttribute('aria-disabled', 'true');
      Roma.clear(out);
      out.appendChild(h('div.loading-row', h('span.spinner', { attrs: { 'aria-hidden': 'true' } }), 'Calculando frete…'));
      Roma.api.quoteShipping(digits, opts.snapshot ? opts.snapshot() : { lines: [] }).then(function (q) {
        lastQuote = q;
        Roma.store.set('cep', q.cep);
        if (opts.onQuote) opts.onQuote(q);
        renderQuote(q);
      }).catch(function (e) {
        Roma.clear(out);
        var retry = h('button.btn.btn--sm.btn--ghost', { type: 'button', on: { click: run } }, Roma.icon('refresh'), 'Tentar de novo');
        out.appendChild(h('div.notice.notice--error', Roma.icon('alert'),
          h('div', h('span.notice__title', e && e.code === 'cep_invalido' ? 'CEP inválido' : 'Não foi possível calcular agora'),
            h('p', (e && e.message) || 'Tente novamente em instantes.'), h('p', { style: { 'margin-top': '8px' } }, retry))));
      }).then(function () {
        busy = false;
        btn.classList.remove('is-loading');
        btn.removeAttribute('aria-disabled');
      });
    }

    var form = h('form.ship', { attrs: { novalidate: '' }, on: { submit: function (e) { e.preventDefault(); run(); } } },
      h('label.label', { htmlFor: input.id }, opts.label || 'Calcular frete e prazo'),
      h('div.input-group', input, btn),
      err,
      h('p.field__hint', { id: id + '-dica' }, 'Demonstração: valores e prazos fictícios. ',
        h('a.link', { href: 'https://buscacepinter.correios.com.br/app/endereco/index.php', target: '_blank', rel: 'noopener' }, 'Não sei meu CEP', h('span.u-sr-only', ' (abre em nova aba)'))),
      out
    );
    if (opts.autoRun && Roma.onlyDigits(input.value).length === 8) setTimeout(run, 0);
    return { el: form, input: input, run: run, quote: function () { return lastQuote; }, clear: function () { Roma.clear(out); lastQuote = null; } };
  };

  /* ================================================================== */
  /* Seletor de variantes                                                */
  /* Cor é o eixo principal: sua disponibilidade não depende do tamanho.  */
  /* Tamanhos esgotados na cor escolhida ficam desabilitados.            */
  /* ================================================================== */
  ui.variantPicker = function (product, opts) {
    opts = opts || {};
    var prefix = opts.idPrefix || Roma.uid('vp');
    var lowN = (C.demo && C.demo.lowStockThreshold) || 2;
    var sel = {};
    var groups = [];
    var listeners = opts.onChange ? [opts.onChange] : [];
    var root = h('div.variant-picker');

    function availableFor(idx, value) {
      var key = product.options[idx].key;
      return product.variants.some(function (v) {
        if (v.options[key] !== value || Roma.variantMax(v) <= 0) return false;
        for (var k = 0; k < idx; k++) {
          var pk = product.options[k].key;
          if (sel[pk] && v.options[pk] !== sel[pk]) return false;
        }
        return true;
      });
    }
    function comboFor(idx, value) {
      if (idx !== product.options.length - 1) return null;
      var key = product.options[idx].key;
      var list = product.variants.filter(function (v) {
        if (v.options[key] !== value) return false;
        for (var k = 0; k < idx; k++) {
          var pk = product.options[k].key;
          if (!sel[pk] || v.options[pk] !== sel[pk]) return false;
        }
        return true;
      });
      return list.length === 1 ? list[0] : null;
    }
    function isComplete() { return product.options.every(function (o) { return !!sel[o.key]; }); }
    function current() {
      if (!product.options.length) return product.variants[0] || null;
      if (!isComplete()) return null;
      return product.variants.find(function (v) {
        return product.options.every(function (o) { return v.options[o.key] === sel[o.key]; });
      }) || null;
    }
    function emit(key, value, user) {
      var st = { selection: Object.assign({}, sel), variant: current(), complete: isComplete(), key: key, value: value, user: !!user };
      listeners.forEach(function (fn) { try { fn(st); } catch (e) { if (window.console) console.error(e); } });
    }
    function clearError(g) { g.fs.classList.remove('is-invalid'); g.err.textContent = ''; }

    function refresh() {
      groups.forEach(function (g) {
        g.items.forEach(function (it) {
          var ok = availableFor(g.idx, it.value);
          it.input.disabled = !ok;
          if (!ok && it.input.checked) it.input.checked = false;
          if (!ok && sel[g.opt.key] === it.value) delete sel[g.opt.key];
          var v = ok ? comboFor(g.idx, it.value) : null;
          var n = v && v.stock != null ? v.stock : null;
          var low = n != null && n > 0 && n <= lowN;
          it.stock.textContent = low ? (n === 1 ? 'Resta 1' : 'Restam ' + n) : '';
          it.state.textContent = !ok ? ' (esgotado' + (g.idx > 0 && sel[product.options[0].key] ? ' nesta cor' : '') + ')' : (low ? ' (' + it.stock.textContent.toLowerCase() + ')' : '');
        });
        g.value.textContent = sel[g.opt.key] ? ': ' + sel[g.opt.key] : '';
      });
    }

    function select(key, value, user) {
      var before = Object.assign({}, sel);
      sel[key] = value;
      var g = groups.find(function (x) { return x.opt.key === key; });
      g.items.forEach(function (it) { it.input.checked = it.value === value; });
      clearError(g);
      refresh();
      var lost = groups.filter(function (x) { return before[x.opt.key] && !sel[x.opt.key]; });
      if (user && lost.length) {
        Roma.announce(lost.map(function (x) { return x.opt.name + ' ' + before[x.opt.key]; }).join(', ') + ' indisponível em ' + value + '. Escolha outra opção.');
      }
      emit(key, value, user);
    }

    product.options.forEach(function (opt, idx) {
      var isColor = opt.key === 'cor';
      var gid = prefix + '-' + opt.key;
      var value = h('span.opt-group__value');
      var err = h('p.opt-group__error', { id: gid + '-erro' });
      var list = h('div.opt-group__list');
      var items = [];
      opt.values.forEach(function (val, vi) {
        var id = gid + '-' + vi;
        var input = h('input', {
          type: 'radio', id: id, name: gid, value: val,
          on: { change: function () { if (input.checked) select(opt.key, val, true); } },
        });
        var box = isColor
          ? h('span.opt__box', { style: { '--c': Roma.colorInfo(val).hex }, attrs: { 'aria-hidden': 'true' } })
          : h('span.opt__box', { attrs: { 'aria-hidden': 'true' } }, val);
        var stock = h('span.opt__stock', { attrs: { 'aria-hidden': 'true' } });
        var state = h('span.u-sr-only');
        list.appendChild(h('label.opt' + (isColor ? '.opt--swatch' : ''), { htmlFor: id, title: isColor ? val : null },
          input, box, h('span.u-sr-only', val), state, stock));
        items.push({ input: input, value: val, stock: stock, state: state });
      });
      var extra = opts.extras && opts.extras[opt.key];
      var fs = h('fieldset.opt-group', { dataset: { key: opt.key }, attrs: { 'aria-describedby': err.id } },
        h('legend.u-sr-only', opt.name),
        h('div.opt-group__head', h('span.opt-group__legend', { attrs: { 'aria-hidden': 'true' } }, opt.name, value), extra || null),
        list,
        err
      );
      groups.push({ opt: opt, idx: idx, fs: fs, value: value, err: err, items: items, isColor: isColor });
      root.appendChild(fs);
    });

    // seleção inicial: variante pedida, valor único ou primeira cor disponível
    var init = opts.initial || {};
    if (typeof init === 'string') { var iv = Roma.variant(product, init); init = iv ? iv.options : {}; }
    groups.forEach(function (g) {
      var avail = g.opt.values.filter(function (v) { return availableFor(g.idx, v); });
      var want = init[g.opt.key];
      if (want && avail.indexOf(want) > -1) sel[g.opt.key] = want;
      else if (avail.length === 1 && g.opt.values.length === 1) sel[g.opt.key] = avail[0];
      else if (g.isColor && opts.preselectColor !== false && avail.length) sel[g.opt.key] = avail[0];
    });
    groups.forEach(function (g) { g.items.forEach(function (it) { it.input.checked = sel[g.opt.key] === it.value; }); });
    refresh();

    return {
      el: root,
      product: product,
      selection: function () { return Object.assign({}, sel); },
      getVariant: current,
      isComplete: isComplete,
      onChange: function (fn) { listeners.push(fn); },
      set: function (key, value) {
        var g = groups.find(function (x) { return x.opt.key === key; });
        if (g && availableFor(g.idx, value)) select(key, value, false);
      },
      /** Marca grupos sem escolha, anuncia e foca o primeiro. */
      validate: function (focus) {
        var bad = null;
        groups.forEach(function (g) {
          if (sel[g.opt.key]) return;
          g.fs.classList.add('is-invalid');
          g.err.textContent = g.isColor ? 'Escolha uma cor.' : (g.opt.key === 'tamanho' ? 'Escolha um tamanho.' : 'Escolha uma opção de ' + g.opt.name.toLowerCase() + '.');
          if (!bad) bad = g;
        });
        if (bad) {
          Roma.announce(bad.err.textContent, 'assertive');
          if (focus !== false) {
            var first = bad.items.find(function (it) { return !it.input.disabled; });
            if (first) first.input.focus();
          }
        }
        return !bad;
      },
    };
  };

  /* ================================================================== */
  /* Adicionar à sacola (compartilhado: produto, adição rápida, favoritos) */
  /* ================================================================== */
  ui.addToCart = function (productId, variantId, qty, ctx) {
    ctx = ctx || {};
    var r = Roma.cart.add(productId, variantId, qty || 1);
    if (!r.ok) {
      Roma.toast(r.message || 'Não foi possível adicionar esta peça.', { tone: 'error' });
      return r;
    }
    var p = Roma.product(productId);
    var v = Roma.variant(p, variantId);
    var vl = Roma.variantLabel(p, v);
    var label = p.name + (vl ? ' (' + vl + ')' : '');
    var msg = r.clamped ? 'Adicionamos o máximo disponível de ' + label + '.' : label + ' foi para a sacola.';
    var openDrawer = function () {
      if (ctx.openDrawer === false) { Roma.toast(msg, { tone: 'success' }); return; }
      Roma.cartUI.open({ highlight: r.line && r.line.key, returnFocus: ctx.returnFocus });
      Roma.announce(msg);
    };
    var src = ctx.sourceImg || (ctx.sourceRect ? { rect: ctx.sourceRect, src: ctx.sourceSrc } : null);
    if (src && Roma.motion && Roma.motion.flyToCart) Roma.motion.flyToCart(src).then(openDrawer);
    else openDrawer();
    return r;
  };

  /* ================================================================== */
  /* Adição rápida                                                       */
  /* ================================================================== */
  var quick = null;
  ui.quickAdd = function (productId, ctx) {
    ctx = ctx || {};
    var p = Roma.product(productId);
    if (!p) return;
    if (!Roma.productAvailable(p)) { Roma.toast(p.name + ' está esgotada no momento.', { tone: 'info' }); return; }
    if (p.variants.length === 1) {
      var img = ctx.card && Roma.$('.card__media img, .media img', ctx.card);
      ui.addToCart(p.id, p.variants[0].id, 1, { returnFocus: ctx.returnFocus, sourceImg: img });
      return;
    }
    quick = quick || document.getElementById('quick-add');
    if (!quick) { window.location.href = Roma.productUrl(p.id); return; }
    renderQuick(p, ctx);
    Roma.dialog.open(quick, { returnFocus: ctx.returnFocus, initialFocus: '#quick-add-title' });
  };

  function renderQuick(p, ctx) {
    var body = Roma.$('[data-quick-body]', quick);
    var title = Roma.$('#quick-add-title', quick);
    Roma.clear(body);
    title.textContent = p.name;

    var media = h('div.quick__media');
    var note = h('p.quick__note.field__hint');
    var shown = -1;
    function setImage(i) {
      if (i === shown) return;
      shown = i;
      Roma.clear(media);
      media.appendChild(Roma.picture(p.images[i] || p.images[0], { sizes: '(min-width: 768px) 220px, (min-width: 600px) 140px, 96px', alt: '', loading: 'eager', fallbackWidth: 600 }));
    }
    function syncPhoto(color) {
      if (!color) { note.textContent = ''; return; }
      var info = ui.colorPhoto(p, color);
      if (info.own) { setImage(info.index); note.textContent = ''; }
      else { setImage(0); note.textContent = 'Ainda sem foto da cor ' + color + (info.shownColor ? '. A imagem mostra a cor ' + info.shownColor + '.' : '.'); }
    }
    setImage(0);

    var err = h('p.field__error', { attrs: { role: 'alert' } });
    var picker = ui.variantPicker(p, {
      idPrefix: 'qa-' + p.id,
      initial: ctx.initial,
      onChange: function (st) {
        err.textContent = '';
        if (st.key === 'cor' || (st.variant && st.variant.image)) syncPhoto(st.selection.cor);
        updateBtn();
      },
    });
    syncPhoto(picker.selection().cor);

    var addBtn = h('button.btn.btn--primary.btn--block.btn--lg', { type: 'button' }, Roma.icon('bag-plus'), h('span', 'Adicionar à sacola'));
    function updateBtn() {
      var v = picker.getVariant();
      addBtn.lastChild.textContent = v ? 'Adicionar à sacola · ' + Roma.money(v.price) : 'Adicionar à sacola';
    }
    updateBtn();
    addBtn.addEventListener('click', function () {
      if (!picker.validate()) return;
      var v = picker.getVariant();
      if (!v || Roma.variantMax(v) <= 0) { err.textContent = 'Essa combinação está esgotada. Escolha outra.'; return; }
      var img = Roma.$('img', media);
      var rect = img ? img.getBoundingClientRect() : null;
      var src = img ? (img.currentSrc || img.src) : null;
      Roma.dialog.close(quick, {
        restoreFocus: false,
        onClosed: function () { ui.addToCart(p.id, v.id, 1, { returnFocus: ctx.returnFocus, sourceRect: rect, sourceSrc: src }); },
      });
    });

    var bi = Roma.bestInstallment(p);
    body.appendChild(media);
    body.appendChild(h('div.quick__info',
      h('p.quick__price.price', Roma.money(p.price)),
      bi ? h('p.field__hint', 'ou ' + bi.n + 'x de ' + Roma.money(bi.value) + (bi.interestFree ? ' sem juros' : ' com juros') + ' no cartão') : null,
      note,
      h('a.link-arrow', { href: Roma.productUrl(p.id) }, 'Ver detalhes da peça', Roma.icon('arrow-right'))
    ));
    body.appendChild(h('div.quick__options', picker.el));
    body.appendChild(h('div.quick__actions', err, addBtn,
      Roma.isDemo() ? h('p.drawer__demo', Roma.icon('info'), 'Demonstração: o estoque é o da loja, mas nenhuma compra é processada.') : null));
  }

  /* ================================================================== */
  /* Vitrines com rolagem horizontal                                     */
  /* ================================================================== */
  /** Recalcula botões e barra depois de trocar o conteúdo das vitrines. */
  ui.refreshScrollers = function (root) {
    Roma.$$('[data-scroller]', root).forEach(function (sc) { if (sc._update) sc._update(); else ui.initScrollers(sc.parentNode); });
  };
  ui.initScrollers = function (root) {
    Roma.$$('[data-scroller]', root).forEach(function (sc) {
      if (sc._ready) return;
      sc._ready = true;
      var track = Roma.$('.scroller__track', sc);
      if (!track) return;
      var scope = sc.closest('section') || document;
      var prev = Roma.$('[data-scroller-prev]', scope);
      var next = Roma.$('[data-scroller-next]', scope);
      var bar = Roma.$('.scroller__bar', sc);
      function update() {
        var max = track.scrollWidth - track.clientWidth;
        var x = Math.abs(track.scrollLeft);
        if (prev) prev.disabled = x <= 2;
        if (next) next.disabled = x >= max - 2;
        if (bar) bar.style.setProperty('--p', max > 2 ? Math.max(0.1, (x + track.clientWidth) / track.scrollWidth).toFixed(3) : '1');
        sc.classList.toggle('is-static', max <= 2);
      }
      function step(dir) {
        var item = track.firstElementChild;
        var gap = parseFloat(getComputedStyle(track).columnGap) || 0;
        var w = item ? item.getBoundingClientRect().width + gap : track.clientWidth * 0.8;
        var per = Math.max(1, Math.floor((track.clientWidth + gap) / w));
        track.scrollBy({ left: dir * w * per, behavior: Roma.reducedMotion() ? 'auto' : 'smooth' });
      }
      if (prev) prev.addEventListener('click', function () { step(-1); });
      if (next) next.addEventListener('click', function () { step(1); });
      track.addEventListener('scroll', Roma.raf(update), { passive: true });
      window.addEventListener('resize', Roma.raf(update));
      sc._update = update;
      update();
    });
  };

  /* ================================================================== */
  /* Barra de benefícios (gira no celular; pausa no foco, hover e botão) */
  /* ================================================================== */
  function initAnnounce() {
    var bar = Roma.$('.announce');
    if (!bar) return;
    var items = Roma.$$('.announce__item', bar);
    var toggle = Roma.$('.announce__toggle', bar);
    if (items.length < 2) { if (toggle) toggle.hidden = true; return; }
    var mq = window.matchMedia('(max-width: 1023.98px)');
    var idx = 0, timer = null, userPaused = false, hover = false, focusIn = false;
    function show(i) {
      items.forEach(function (it, j) {
        it.classList.toggle('is-active', j === i);
        if (mq.matches) it.setAttribute('aria-hidden', j === i ? 'false' : 'true');
        else it.removeAttribute('aria-hidden');
      });
    }
    function run() {
      clearInterval(timer);
      timer = null;
      if (mq.matches && !userPaused && !hover && !focusIn && !document.hidden) {
        timer = setInterval(function () { idx = (idx + 1) % items.length; show(idx); }, 4500);
      }
    }
    function paintToggle() {
      if (!toggle) return;
      toggle.setAttribute('aria-pressed', userPaused ? 'true' : 'false');
      toggle.setAttribute('aria-label', userPaused ? 'Retomar avisos' : 'Pausar avisos');
      var use = Roma.$('use', toggle);
      if (use) use.setAttribute('href', userPaused ? '#i-play' : '#i-pause');
    }
    if (toggle) toggle.addEventListener('click', function () { userPaused = !userPaused; paintToggle(); run(); });
    bar.addEventListener('mouseenter', function () { hover = true; run(); });
    bar.addEventListener('mouseleave', function () { hover = false; run(); });
    bar.addEventListener('focusin', function () { focusIn = true; run(); });
    bar.addEventListener('focusout', function (e) { if (!bar.contains(e.relatedTarget)) { focusIn = false; run(); } });
    document.addEventListener('visibilitychange', run);
    var onMq = function () { show(idx); run(); };
    if (mq.addEventListener) mq.addEventListener('change', onMq); else if (mq.addListener) mq.addListener(onMq);
    paintToggle();
    show(0);
    run();
  }

  /* ================================================================== */
  /* Cabeçalho: sombra, esconde ao descer, volta ao subir, página atual   */
  /* ================================================================== */
  function initHeader() {
    var header = Roma.$('.site-header');
    if (!header) return;
    var root = document.documentElement;
    var lastY = window.scrollY;
    var setOffset = function (hidden) { root.style.setProperty('--header-offset', hidden ? '0px' : header.offsetHeight + 'px'); };
    var onScroll = Roma.raf(function () {
      var y = window.scrollY;
      header.classList.toggle('is-scrolled', y > 8);
      if (Roma.dialog.isOpen() || root.classList.contains('is-locked')) { lastY = y; return; }
      var limit = header.offsetHeight * 3;
      if (y > limit && y > lastY + 6 && !header.contains(document.activeElement)) header.classList.add('is-hidden');
      else if (y < lastY - 6 || y <= limit) header.classList.remove('is-hidden');
      setOffset(header.classList.contains('is-hidden'));
      lastY = y;
    });
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', Roma.raf(function () { setOffset(header.classList.contains('is-hidden')); }));
    onScroll();
    setOffset(false);

    // página atual (aria-current) no menu principal e na gaveta
    var here = (window.location.pathname.split('/').pop() || 'index.html').toLowerCase();
    var cat = Roma.params().get('categoria') || '';
    Roma.$$('.nav-primary__link, .menu-nav__link').forEach(function (a) {
      var href = a.getAttribute('href') || '';
      if (!href || href.charAt(0) === '#') return;
      var parts = href.split('?');
      var file = (parts[0] || 'index.html').toLowerCase();
      var linkCat = new URLSearchParams(parts[1] || '').get('categoria') || '';
      if (file === here && linkCat === cat) a.setAttribute('aria-current', 'page');
    });
  }

  /* ================================================================== */
  /* Menu (gaveta esquerda)                                              */
  /* ================================================================== */
  function initMenu() {
    var menu = document.getElementById('menu-drawer');
    document.addEventListener('click', function (e) {
      var t = e.target.closest('[data-menu-open]');
      if (!t || !menu) return;
      e.preventDefault();
      Roma.dialog.open(menu, { returnFocus: t, initialFocus: '[data-menu-title]' });
    });
    if (!menu) return;
    menu.addEventListener('click', function (e) {
      var a = e.target.closest('a[href]');
      if (!a) return;
      var href = a.getAttribute('href');
      if (href && href.charAt(0) === '#') Roma.dialog.close(menu);
    });
  }

  /* ================================================================== */
  /* Busca: combobox com lista de sugestões (padrão ARIA 1.2)             */
  /* ================================================================== */
  function initSearch() {
    var dialog = document.getElementById('search-dialog');
    if (!dialog) return;
    var form = Roma.$('[data-search-form]', dialog);
    var input = Roma.$('#search-input', dialog);
    var clearBtn = Roma.$('[data-search-clear]', dialog);
    var idle = Roma.$('[data-search-idle]', dialog);
    var listbox = Roma.$('#search-listbox', dialog);
    var empty = Roma.$('[data-search-empty]', dialog);
    var foot = Roma.$('[data-search-foot]', dialog);
    var allLink = Roma.$('[data-search-all]', dialog);
    var status = Roma.$('[data-search-status]', dialog);
    var options = [];
    var active = -1;

    function recent() { var r = Roma.store.get('recent', []); return Array.isArray(r) ? r.filter(function (x) { return typeof x === 'string'; }).slice(0, 5) : []; }
    function remember(q) {
      q = String(q || '').trim().slice(0, 60);
      if (q.length < 2) return;
      var list = recent().filter(function (x) { return Roma.norm(x) !== Roma.norm(q); });
      list.unshift(q);
      Roma.store.set('recent', list.slice(0, 5));
    }
    function setStatus(msg) { if (status) { status.textContent = ''; setTimeout(function () { status.textContent = msg; }, 80); } }
    function setActive(i) {
      options.forEach(function (o, j) { o.setAttribute('aria-selected', j === i ? 'true' : 'false'); });
      active = i;
      if (i > -1 && options[i]) {
        input.setAttribute('aria-activedescendant', options[i].id);
        options[i].scrollIntoView({ block: 'nearest' });
      } else input.removeAttribute('aria-activedescendant');
    }
    function go(href, q) {
      if (q) remember(q);
      window.location.href = href;
    }
    function option(id, href, content, q) {
      var o = h('div', { id: id, attrs: { role: 'option', 'aria-selected': 'false' }, dataset: { href: href } }, content);
      o.addEventListener('mousedown', function (e) { e.preventDefault(); }); // mantém o foco no campo
      o.addEventListener('click', function () { go(href, q); });
      o.addEventListener('mousemove', function () { var i = options.indexOf(o); if (i !== active) setActive(i); });
      options.push(o);
      return o;
    }

    function renderIdle() {
      Roma.clear(idle);
      var rec = recent();
      if (rec.length) {
        idle.appendChild(h('div.search-group',
          h('div.section-head.u-mt-0', { style: { 'margin-bottom': '8px', 'align-items': 'center' } },
            h('h3.search-group__title', { style: { margin: '0' } }, 'Buscas recentes'),
            h('button.link', { type: 'button', style: { 'font-size': '12px' }, on: { click: function () { Roma.store.remove('recent'); renderIdle(); input.focus(); } } }, 'Limpar')
          ),
          h('ul.search-chips', { attrs: { role: 'list' } }, rec.map(function (q) {
            return h('li', h('a.chip', { href: Roma.url('catalogo.html', { q: q }) }, Roma.icon('clock'), q));
          }))
        ));
      }
      idle.appendChild(h('div.search-group',
        h('h3.search-group__title', 'Categorias'),
        h('ul.search-chips', { attrs: { role: 'list' } }, Roma.catalog.categories.map(function (c) {
          var n = Roma.catalog.products.filter(function (p) { return p.category === c.id; }).length;
          return h('li', h('a.chip', { href: Roma.url('catalogo.html', { categoria: c.id }) }, c.name, h('span.chip__count', String(n))));
        }))
      ));
      var latest = Roma.catalog.products.slice().sort(function (a, b) { return (b.createdOrder || 0) - (a.createdOrder || 0); }).slice(0, 4);
      idle.appendChild(h('div.search-group',
        h('h3.search-group__title', 'Lançamentos'),
        h('ul.suggest.search-products', { attrs: { role: 'list' } }, latest.map(function (p) {
          return h('li', h('a.mini-card', { href: Roma.productUrl(p.id) },
            Roma.picture(p.images[0], { sizes: '56px', alt: '', fallbackWidth: 400 }),
            h('span.mini-card__name', p.name),
            h('span.mini-card__price', Roma.money(p.price))
          ));
        }))
      ));
    }

    function render() {
      var q = input.value;
      var nq = Roma.norm(q);
      clearBtn.hidden = !q;
      options = [];
      active = -1;
      input.removeAttribute('aria-activedescendant');
      Roma.clear(listbox);
      Roma.clear(empty);
      if (!nq) {
        idle.hidden = false;
        listbox.hidden = true;
        empty.hidden = true;
        foot.hidden = true;
        input.setAttribute('aria-expanded', 'false');
        renderIdle();
        setStatus('');
        return;
      }
      idle.hidden = true;
      var r = Roma.search.query(q, 6);
      var n = 0;
      var allHref = Roma.url('catalogo.html', { q: q.trim() });
      allLink.setAttribute('href', allHref);

      var terms = [];
      r.categories.forEach(function (c) {
        terms.push(option('so-c-' + c.id, Roma.url('catalogo.html', { categoria: c.id }), h('span.suggest__term', Roma.icon('grid'), h('span', ui.highlight(c.name, q)), h('span.chip__count', '· ' + Roma.plural(c.count, 'peça', 'peças'))), q));
      });
      r.colors.forEach(function (c) {
        terms.push(option('so-k-' + c.key, Roma.url('catalogo.html', { cor: c.key }), h('span.suggest__term', h('span.chip__swatch', { style: { '--c': c.hex }, attrs: { 'aria-hidden': 'true' } }), h('span', 'Cor ', ui.highlight(c.name, q)), h('span.chip__count', '· ' + Roma.plural(c.count, 'peça', 'peças'))), q));
      });
      terms.push(option('so-q', allHref, h('span.suggest__term', Roma.icon('search'), h('span', 'Buscar por “' + q.trim() + '”')), q));

      if (r.products.length) {
        var titleId = 'sg-produtos';
        listbox.appendChild(h('div.search-group', { attrs: { role: 'group', 'aria-labelledby': titleId } },
          h('p.search-group__title', { id: titleId, attrs: { 'aria-hidden': 'true' } }, 'Peças'),
          h('div.suggest.search-products', { attrs: { role: 'none' } }, r.products.map(function (it) {
            var p = it.product;
            n += 1;
            return option('so-p-' + p.id, Roma.productUrl(p.id), h('div.mini-card',
              Roma.picture(p.images[0], { sizes: '56px', alt: '', fallbackWidth: 400 }),
              h('span.mini-card__name', ui.highlight(p.name, q)),
              h('span.mini-card__price', Roma.productAvailable(p) ? Roma.money(p.price) : 'Esgotado')
            ), q);
          }))
        ));
      }
      listbox.insertBefore(h('div.search-group', { attrs: { role: 'group', 'aria-labelledby': 'sg-termos' } },
        h('p.search-group__title', { id: 'sg-termos', attrs: { 'aria-hidden': 'true' } }, 'Sugestões'),
        h('div.suggest', { attrs: { role: 'none' } }, terms)
      ), listbox.firstChild);
      // a ordem visual define a ordem das setas
      options = Roma.$$('[role="option"]', listbox);

      listbox.hidden = false;
      input.setAttribute('aria-expanded', 'true');
      foot.hidden = !r.products.length;
      if (!r.products.length) {
        empty.hidden = false;
        empty.appendChild(h('div.search-empty',
          h('p', h('strong', 'Nenhuma peça encontrada para “' + q.trim() + '”.')),
          h('p', 'Confira a grafia ou explore as categorias acima. Se preferir, a equipe ajuda pelo WhatsApp.'),
          Roma.whatsappUrl() ? h('p', h('a.link', { href: Roma.whatsappUrl('Olá! Procuro uma peça: ' + q.trim()), target: '_blank', rel: 'noopener' }, 'Perguntar no WhatsApp')) : null
        ));
        setStatus('Nenhuma peça encontrada. ' + Roma.plural(options.length, 'sugestão disponível', 'sugestões disponíveis') + '.');
      } else {
        empty.hidden = true;
        setStatus(Roma.plural(n, 'peça encontrada', 'peças encontradas') + '. Use as setas para navegar.');
      }
    }

    var debounced = Roma.debounce(render, 90);
    input.addEventListener('input', debounced);
    input.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        if (!options.length) return;
        e.preventDefault();
        var dir = e.key === 'ArrowDown' ? 1 : -1;
        setActive(active < 0 ? (dir > 0 ? 0 : options.length - 1) : (active + dir + options.length) % options.length);
      } else if (e.key === 'Enter') {
        if (active > -1 && options[active]) { e.preventDefault(); go(options[active].dataset.href, input.value); }
      } else if (e.key === 'Escape') {
        if (input.value) { e.preventDefault(); e.stopPropagation(); input.value = ''; render(); }
      }
    });
    form.addEventListener('submit', function (e) {
      var q = input.value.trim();
      if (!q) { e.preventDefault(); input.focus(); return; }
      remember(q);
    });
    clearBtn.addEventListener('click', function () { input.value = ''; render(); input.focus(); });

    function open(trigger) {
      render();
      Roma.dialog.open(dialog, { returnFocus: trigger, initialFocus: input });
      setTimeout(function () { input.select(); }, 30);
    }
    document.addEventListener('click', function (e) {
      var t = e.target.closest('[data-search-open]');
      if (!t) return;
      e.preventDefault();
      open(t);
    });
    // atalhos: "/" ou Ctrl/⌘ + K
    document.addEventListener('keydown', function (e) {
      if (dialog.open || Roma.dialog.isOpen()) return;
      var tag = (e.target.tagName || '').toLowerCase();
      var typing = tag === 'input' || tag === 'textarea' || tag === 'select' || e.target.isContentEditable;
      if ((e.key === '/' && !typing && !e.ctrlKey && !e.metaKey && !e.altKey) || ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K'))) {
        e.preventDefault();
        open(document.activeElement);
      }
    });
  }

  /* ================================================================== */
  /* Pequenos comportamentos                                             */
  /* ================================================================== */
  function initAccordions() {
    document.addEventListener('click', function (e) {
      var t = e.target.closest('.accordion__trigger');
      if (!t) return;
      var panel = document.getElementById(t.getAttribute('aria-controls'));
      if (!panel) return;
      var open = t.getAttribute('aria-expanded') !== 'true';
      t.setAttribute('aria-expanded', open ? 'true' : 'false');
      panel.classList.toggle('is-open', open);
    });
  }

  function initNewsletter() {
    Roma.$$('form[data-newsletter]').forEach(function (form) {
      var input = Roma.$('input[type="email"]', form);
      var err = Roma.$('.field__error', form);
      var status = Roma.$('.newsletter__status', form);
      var btn = Roma.$('button[type="submit"]', form);
      if (!input) return;
      form.noValidate = true;
      input.addEventListener('input', function () { if (input.getAttribute('aria-invalid') === 'true' && Roma.validEmail(input.value)) { input.removeAttribute('aria-invalid'); if (err) err.textContent = ''; } });
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        if (btn && btn.classList.contains('is-loading')) return;
        var v = input.value.trim();
        if (status) { status.textContent = ''; status.className = 'newsletter__status'; }
        if (!Roma.validEmail(v)) {
          input.setAttribute('aria-invalid', 'true');
          if (err) err.textContent = 'Digite um e-mail válido, como nome@exemplo.com.';
          input.focus();
          return;
        }
        input.removeAttribute('aria-invalid');
        if (err) err.textContent = '';
        if (btn) { btn.classList.add('is-loading'); btn.setAttribute('aria-disabled', 'true'); }
        Roma.api.subscribeNewsletter(v).then(function () {
          if (status) {
            status.className = 'newsletter__status is-success';
            status.textContent = 'Tudo certo! (Demonstração: nenhum e-mail foi enviado nem guardado.)';
          }
          form.reset();
        }).catch(function (er) {
          if (status) { status.className = 'newsletter__status is-error'; status.textContent = (er && er.message) || 'Não foi possível concluir agora. Tente de novo.'; }
        }).then(function () {
          if (btn) { btn.classList.remove('is-loading'); btn.removeAttribute('aria-disabled'); }
        });
      });
    });
  }

  function initConfigLinks() {
    var wa = Roma.whatsappUrl();
    Roma.$$('[data-wa-link]').forEach(function (a) {
      var url = Roma.whatsappUrl(a.getAttribute('data-wa-text') || undefined);
      if (!url) { a.hidden = true; return; }
      a.setAttribute('href', url);
      a.setAttribute('target', '_blank');
      a.setAttribute('rel', 'noopener');
    });
    var ig = Roma.instagramUrl();
    Roma.$$('[data-ig-link]').forEach(function (a) {
      if (!ig) { a.hidden = true; return; }
      a.setAttribute('href', ig);
      a.setAttribute('target', '_blank');
      a.setAttribute('rel', 'noopener');
    });
    var contact = C.contact || {};
    Roma.$$('[data-wa-display]').forEach(function (el) { el.textContent = contact.whatsappDisplay || ''; });
    Roma.$$('[data-ig-display]').forEach(function (el) { el.textContent = contact.instagram ? '@' + contact.instagram : ''; });
    Roma.$$('[data-year]').forEach(function (el) { el.textContent = String((C.store && C.store.copyrightYear) || new Date().getFullYear()); });
    Roma.$$('[data-demo-only]').forEach(function (el) { el.hidden = !Roma.isDemo(); });
    if (!wa) Roma.$$('.wa-float').forEach(function (el) { el.hidden = true; });
  }

  function initQuickAddTriggers() {
    document.addEventListener('click', function (e) {
      var t = e.target.closest('[data-quick-add]');
      if (!t) return;
      e.preventDefault();
      ui.quickAdd(t.getAttribute('data-quick-add'), { returnFocus: t, card: t.closest('.card, .look-item, [data-quick-scope]') });
    });
  }

  Roma.ready(function () {
    initAnnounce();
    initHeader();
    initMenu();
    initSearch();
    initAccordions();
    initNewsletter();
    initConfigLinks();
    initQuickAddTriggers();
    ui.initScrollers(document);
  });
})(window, document);
