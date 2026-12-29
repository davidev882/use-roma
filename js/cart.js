/*!
 * Use Roma — sacola (carrinho)
 * ------------------------------------------------------------
 * Estado central por produto + variante. Valores sempre em centavos (inteiros),
 * formatados só na exibição (Roma.money). Persistido via Roma.store.
 *
 *   Roma.cart.add(productId, variantId, qty, opts) -> { ok, reason, line, clamped }
 *   Roma.cart.setQty(key, qty)                      -> { ok, clamped, max }
 *   Roma.cart.remove(key)                           -> item removido (para desfazer)
 *   Roma.cart.lines() / count() / totals() / snapshot()
 *   Roma.cart.applyCoupon(code) (Promise) / removeCoupon()
 *   Roma.cart.setShipping(quote, option) / clearShipping()
 * Evento: Roma.on('cart:change', e => e.detail = { reason, key })
 *
 * Gaveta: Roma.cartUI.open() / close() / render(); Roma.cartUI.lineElement(line, opts)
 */
(function (window, document) {
  'use strict';
  var Roma = (window.Roma = window.Roma || {});
  var h = Roma.h;

  var state = load();

  function load() {
    var s = Roma.store.get('cart', null);
    if (!s || !Array.isArray(s.items)) s = { items: [], coupon: null, shipping: null };
    s.items = s.items.filter(function (i) { return i && typeof i.productId === 'string' && typeof i.variantId === 'string'; })
      .map(function (i) { return { productId: i.productId, variantId: i.variantId, qty: Math.max(1, parseInt(i.qty, 10) || 1), addedAt: i.addedAt || Date.now() }; });
    return s;
  }
  function save(reason, key) {
    Roma.store.set('cart', state);
    Roma.emit('cart:change', { reason: reason, key: key });
  }
  function keyOf(productId, variantId) { return productId + '::' + variantId; }

  /** Ajusta a sacola ao catálogo/estoque atuais. Devolve mensagens para o visitante. */
  function reconcile() {
    var notes = [];
    state.items = state.items.filter(function (it) {
      var p = Roma.product(it.productId);
      var v = Roma.variant(p, it.variantId);
      if (!p || !v) { notes.push('Uma peça saiu do catálogo e foi removida da sacola.'); return false; }
      var max = Roma.variantMax(v);
      if (max > 0 && it.qty > max) {
        it.qty = max;
        notes.push('Ajustamos ' + p.name + ' para o estoque disponível (' + max + ').');
      }
      return true;
    });
    return notes;
  }

  function resolve(it) {
    var p = Roma.product(it.productId);
    var v = Roma.variant(p, it.variantId);
    if (!p || !v) return null;
    var max = Roma.variantMax(v);
    var imgIndex = (v.image || 1) - 1;
    var image = p.images[imgIndex] || p.images[0];
    var unit = v.price || p.price;
    return {
      key: keyOf(p.id, v.id),
      productId: p.id,
      variantId: v.id,
      name: p.name,
      variantLabel: Roma.variantLabel(p, v),
      options: v.options,
      unit: unit,
      qty: it.qty,
      total: unit * it.qty,
      max: max,
      available: max > 0,
      lowStock: v.stock != null && v.stock <= ((Roma.config.demo && Roma.config.demo.lowStockThreshold) || 3),
      weightKg: p.weightKg || 0.3,
      image: image.file,
      imageObj: image,
      url: Roma.productUrl(p.id),
    };
  }

  var cart = {
    items: function () { return state.items.slice(); },
    lines: function () { return state.items.map(resolve).filter(Boolean); },
    count: function () { return state.items.reduce(function (n, i) { return n + i.qty; }, 0); },
    isEmpty: function () { return state.items.length === 0; },
    has: function (productId, variantId) { return state.items.some(function (i) { return i.productId === productId && i.variantId === variantId; }); },

    add: function (productId, variantId, qty) {
      qty = Math.max(1, parseInt(qty, 10) || 1);
      var p = Roma.product(productId);
      var v = Roma.variant(p, variantId);
      if (!p || !v) return { ok: false, reason: 'not_found', message: 'Peça não encontrada.' };
      var max = Roma.variantMax(v);
      if (max <= 0) return { ok: false, reason: 'out_of_stock', message: 'Esta opção está esgotada.' };
      var existing = state.items.find(function (i) { return i.productId === productId && i.variantId === variantId; });
      var current = existing ? existing.qty : 0;
      if (current >= max) {
        return { ok: false, reason: 'max', message: 'Você já tem o máximo disponível desta peça na sacola (' + max + ').' };
      }
      var next = Math.min(max, current + qty);
      var clamped = next < current + qty;
      if (existing) existing.qty = next;
      else state.items.push({ productId: productId, variantId: variantId, qty: next, addedAt: Date.now() });
      state.shipping = null; // peso mudou: o frete precisa ser recalculado
      var key = keyOf(productId, variantId);
      save('add', key);
      return { ok: true, clamped: clamped, line: resolve({ productId: productId, variantId: variantId, qty: next }), added: next - current };
    },

    setQty: function (key, qty) {
      var it = state.items.find(function (i) { return keyOf(i.productId, i.variantId) === key; });
      if (!it) return { ok: false };
      var v = Roma.variant(Roma.product(it.productId), it.variantId);
      var max = Math.max(1, Roma.variantMax(v));
      var n = parseInt(qty, 10);
      if (!isFinite(n) || n < 1) n = 1;
      var clamped = n > max;
      it.qty = Math.min(max, n);
      state.shipping = null;
      save('qty', key);
      return { ok: true, clamped: clamped, max: max, qty: it.qty };
    },

    remove: function (key) {
      var idx = state.items.findIndex(function (i) { return keyOf(i.productId, i.variantId) === key; });
      if (idx < 0) return null;
      var removed = state.items.splice(idx, 1)[0];
      state.shipping = null;
      save('remove', key);
      return { item: removed, index: idx };
    },

    restore: function (removed) {
      if (!removed || !removed.item) return;
      var it = removed.item;
      if (cart.has(it.productId, it.variantId)) return;
      state.items.splice(Math.min(removed.index, state.items.length), 0, it);
      save('restore', keyOf(it.productId, it.variantId));
    },

    clear: function () {
      state.items = [];
      state.coupon = null;
      state.shipping = null;
      save('clear');
    },

    /* ---------- cupom (regras locais de teste) ---------- */
    coupon: function () { return state.coupon; },
    applyCoupon: function (code) {
      return Roma.api.validateCoupon(code, { lines: cart.lines() }).then(function (c) {
        state.coupon = { code: c.code, type: c.type, value: c.value, label: c.label };
        save('coupon');
        return state.coupon;
      });
    },
    removeCoupon: function () { state.coupon = null; save('coupon'); },

    /* ---------- frete escolhido ---------- */
    shipping: function () { return state.shipping; },
    setShipping: function (quote, option) {
      state.shipping = { cep: quote.cep, region: quote.region, uf: quote.uf, option: option };
      Roma.store.set('cep', quote.cep);
      save('shipping');
    },
    clearShipping: function () { state.shipping = null; save('shipping'); },

    /* ---------- totais (centavos) ---------- */
    totals: function () {
      var lines = cart.lines().filter(function (l) { return l.available; });
      var subtotal = lines.reduce(function (s, l) { return s + l.total; }, 0);
      var discount = 0;
      var c = state.coupon;
      if (c && c.type === 'percent') discount = Math.round(subtotal * c.value / 100);
      var freeShipping = !!(c && c.type === 'free_shipping');
      var shippingRaw = state.shipping && state.shipping.option ? state.shipping.option.priceCents : null;
      var shipping = shippingRaw == null ? null : (freeShipping ? 0 : shippingRaw);
      return {
        subtotal: subtotal,
        discount: discount,
        shipping: shipping,
        shippingRaw: shippingRaw,
        freeShipping: freeShipping,
        total: Math.max(0, subtotal - discount + (shipping || 0)),
        count: lines.reduce(function (n, l) { return n + l.qty; }, 0),
        hasUnavailable: cart.lines().some(function (l) { return !l.available; }),
      };
    },
    snapshot: function () {
      return { lines: cart.lines().filter(function (l) { return l.available; }), totals: cart.totals(), coupon: state.coupon, shipping: state.shipping };
    },

    reconcile: function () {
      var notes = reconcile();
      if (notes.length) save('reconcile');
      return notes;
    },
  };
  Roma.cart = cart;

  // Outra aba alterou a sacola: recarrega.
  Roma.on('store:external', function (e) {
    if (e.detail.key === 'cart') { state = load(); Roma.emit('cart:change', { reason: 'external' }); }
  });

  /* ================================================================== */
  /* Interface: contadores, gaveta e linhas reutilizáveis                */
  /* ================================================================== */
  function updateCounters(bump) {
    var n = cart.count();
    Roma.$$('[data-cart-count]').forEach(function (el) {
      el.textContent = n > 99 ? '99+' : String(n);
      el.hidden = n === 0;
      if (bump && !Roma.reducedMotion()) {
        el.classList.remove('is-bumping');
        void el.offsetWidth; // reinicia a animação
        el.classList.add('is-bumping');
      }
    });
    Roma.$$('[data-cart-label]').forEach(function (el) {
      el.setAttribute('aria-label', n ? 'Sacola, ' + Roma.plural(n, 'item', 'itens') : 'Sacola vazia');
    });
  }

  /** Seletor de quantidade acessível (spinbutton + botões). */
  function stepper(line, onChange, opts) {
    opts = opts || {};
    var id = Roma.uid('qtd');
    var input = h('input.stepper__input', {
      type: 'number', id: id, value: line.qty, min: 1, max: Math.max(1, line.max),
      attrs: { inputmode: 'numeric', 'aria-label': 'Quantidade de ' + line.name },
      on: {
        change: function () { onChange(input.value); },
        keydown: function (e) { if (e.key === 'Enter') { e.preventDefault(); onChange(input.value); } },
      },
    });
    var dec = h('button.stepper__btn', { type: 'button', attrs: { 'aria-label': 'Diminuir quantidade de ' + line.name }, disabled: line.qty <= 1, on: { click: function () { onChange(line.qty - 1); } } }, Roma.icon('minus'));
    var inc = h('button.stepper__btn', { type: 'button', attrs: { 'aria-label': 'Aumentar quantidade de ' + line.name }, disabled: line.qty >= line.max, on: { click: function () { onChange(line.qty + 1); } } }, Roma.icon('plus'));
    return h('div.stepper' + (opts.small ? '.stepper--sm' : ''), { attrs: { role: 'group', 'aria-label': 'Quantidade' } }, dec, input, inc);
  }

  function removeWithUndo(line) {
    var removed = cart.remove(line.key);
    if (!removed) return;
    if (!Roma.toast) Roma.announce(line.name + ' removido da sacola.');
    else {
      Roma.toast(line.name + ' saiu da sacola.', {
        action: { label: 'Desfazer', onClick: function () { cart.restore(removed); Roma.announce(line.name + ' voltou para a sacola.'); } },
        timeout: 6000,
      });
    }
  }

  function changeQty(line, value) {
    var r = cart.setQty(line.key, value);
    if (r.clamped) {
      var msg = 'Estoque disponível de ' + line.name + ': ' + r.max + '.';
      if (Roma.toast) Roma.toast(msg, { tone: 'info' });
      else Roma.announce(msg, 'assertive');
    }
  }

  /**
   * Linha da sacola (gaveta e página da sacola).
   * opts: { size: 'compact' | 'full', highlight: bool }
   */
  function lineElement(line, opts) {
    opts = opts || {};
    var full = opts.size === 'full';
    var media = h('a.cart-line__media', { href: line.url, tabIndex: -1, attrs: { 'aria-hidden': 'true' } },
      Roma.picture(line.imageObj, { sizes: full ? '120px' : '84px', alt: '', fallbackWidth: 400 })
    );
    var price = h('p.cart-line__price', h('span.u-sr-only', 'Preço: '), Roma.money(line.total));
    var unitNote = line.qty > 1 ? h('p.cart-line__unit', Roma.money(line.unit) + ' cada') : null;
    var stockNote = !line.available
      ? h('p.cart-line__note.is-error', 'Esgotado: remova para continuar.')
      : (line.qty >= line.max && line.max < ((Roma.config.demo && Roma.config.demo.maxQtyPerItem) || 10))
        ? h('p.cart-line__note', 'Máximo disponível: ' + line.max)
        : null;
    return h('li.cart-line' + (full ? '.cart-line--full' : '') + (opts.highlight ? '.is-new' : '') + (!line.available ? '.is-unavailable' : ''), { dataset: { key: line.key } },
      media,
      h('div.cart-line__info',
        h('a.cart-line__name', { href: line.url }, line.name),
        line.variantLabel ? h('p.cart-line__variant', line.variantLabel) : null,
        stockNote,
        h('div.cart-line__row',
          line.available ? stepper(line, function (v) { changeQty(line, v); }, { small: !full }) : null,
          h('div.cart-line__prices', price, unitNote)
        )
      ),
      h('button.icon-btn.cart-line__remove', { type: 'button', attrs: { 'aria-label': 'Remover ' + line.name + (line.variantLabel ? ' (' + line.variantLabel + ')' : '') + ' da sacola' }, on: { click: function () { removeWithUndo(line); } } }, Roma.icon('trash'))
    );
  }

  function emptyState(compact) {
    var suggestions = Roma.catalog.products.filter(Roma.productAvailable).slice().sort(function (a, b) { return b.nuvemshopId - a.nuvemshopId; }).slice(0, 2);
    return h('div.empty' + (compact ? '.empty--compact' : ''),
      h('div.empty__mark', { attrs: { 'aria-hidden': 'true' } }, Roma.icon('bag')),
      h('p.empty__title', 'Sua sacola está vazia'),
      h('p.empty__text', 'Que tal começar pelos lançamentos?'),
      h('a.btn.btn--primary', { href: 'catalogo.html' }, 'Ver coleção'),
      suggestions.length ? h('ul.empty__suggest', suggestions.map(function (p) {
        return h('li', h('a.mini-card', { href: Roma.productUrl(p.id) },
          Roma.picture(p.images[0], { sizes: '96px', alt: '', fallbackWidth: 400 }),
          h('span.mini-card__name', p.name),
          h('span.mini-card__price', Roma.money(p.price))
        ));
      })) : null
    );
  }

  var drawer, body, foot, lastAdded = null;

  function renderDrawer() {
    if (!drawer) return;
    var lines = cart.lines();
    Roma.clear(body);
    Roma.clear(foot);
    var titleCount = Roma.$('[data-cart-title-count]', drawer);
    if (titleCount) titleCount.textContent = lines.length ? '(' + cart.count() + ')' : '';
    if (!lines.length) {
      body.appendChild(emptyState(true));
      foot.hidden = true;
      return;
    }
    foot.hidden = false;
    var list = h('ul.cart-lines', { attrs: { 'aria-label': 'Peças na sacola' } });
    lines.forEach(function (l) { list.appendChild(lineElement(l, { highlight: l.key === lastAdded })); });
    body.appendChild(list);
    var t = cart.totals();
    foot.appendChild(h('dl.summary',
      h('div.summary__row', h('dt', 'Subtotal'), h('dd', Roma.money(t.subtotal))),
      t.discount ? h('div.summary__row.is-discount', h('dt', 'Cupom ' + cart.coupon().code), h('dd', '− ' + Roma.money(t.discount))) : null,
      h('div.summary__row.summary__row--muted', h('dt', 'Frete'), h('dd', t.shipping == null ? 'calculado no checkout' : (t.shipping === 0 ? 'grátis (cupom de teste)' : Roma.money(t.shipping))))
    ));
    foot.appendChild(h('div.drawer__actions',
      h('a.btn.btn--primary.btn--block', { href: 'checkout.html', attrs: { 'aria-disabled': t.hasUnavailable ? 'true' : null }, on: { click: function (e) { if (t.hasUnavailable) { e.preventDefault(); Roma.toast('Remova as peças esgotadas para continuar.', { tone: 'error' }); } } } }, 'Finalizar compra'),
      h('a.btn.btn--ghost.btn--block', { href: 'carrinho.html' }, 'Ver sacola completa')
    ));
    if (Roma.isDemo()) foot.appendChild(h('p.drawer__demo', Roma.icon('info'), 'Modo demonstração: nenhuma compra é processada.'));
  }

  Roma.cartUI = {
    open: function (opts) {
      opts = opts || {};
      if (!drawer) { window.location.href = 'carrinho.html'; return; }
      lastAdded = opts.highlight || null;
      renderDrawer();
      Roma.dialog.open(drawer, { initialFocus: opts.focus || '[data-cart-title]', returnFocus: opts.returnFocus });
    },
    close: function () { if (drawer) Roma.dialog.close(drawer); },
    render: renderDrawer,
    lineElement: lineElement,
    emptyState: emptyState,
    stepper: stepper,
    removeWithUndo: removeWithUndo,
  };

  Roma.ready(function () {
    drawer = document.getElementById('cart-drawer');
    if (drawer) {
      body = Roma.$('[data-cart-body]', drawer);
      foot = Roma.$('[data-cart-foot]', drawer);
    }
    var notes = cart.reconcile();
    updateCounters(false);
    if (notes.length && Roma.toast) setTimeout(function () { notes.forEach(function (n) { Roma.toast(n, { tone: 'info' }); }); }, 600);

    // Gatilhos de abertura: [data-cart-open]
    document.addEventListener('click', function (e) {
      var t = e.target.closest('[data-cart-open]');
      if (!t) return;
      if (drawer) { e.preventDefault(); Roma.cartUI.open({ returnFocus: t }); }
    });

    Roma.on('cart:change', function (e) {
      var reason = e.detail && e.detail.reason;
      updateCounters(reason === 'add');
      if (drawer && drawer.open) Roma.preserveFocus(drawer, renderDrawer);
    });
  });
})(window, document);
