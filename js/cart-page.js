/*!
 * Use Roma — página da sacola (carrinho.html)
 * Linhas completas, cupom de teste, frete por CEP (fictício), resumo e sugestões.
 */
(function (window, document) {
  'use strict';
  var Roma = window.Roma;
  var h = Roma.h;

  var root, linesEl, summaryEl, couponEl, noticeEl, calc = null, built = false, lastShipId = null;

  function summary() {
    var t = Roma.cart.totals();
    var c = Roma.cart.coupon();
    var s = Roma.cart.shipping();
    return h('dl.summary',
      h('div.summary__row', h('dt', 'Subtotal (' + Roma.plural(t.count, 'peça', 'peças') + ')'), h('dd', Roma.money(t.subtotal))),
      t.discount ? h('div.summary__row.is-discount', h('dt', 'Cupom ' + c.code), h('dd', '− ' + Roma.money(t.discount))) : null,
      h('div.summary__row' + (t.shipping == null ? '.summary__row--muted' : ''), h('dt', 'Frete' + (s && s.option ? ' · ' + s.option.name : '')),
        h('dd', t.shipping == null ? 'calcule acima' : (t.freeShipping ? 'grátis (cupom de teste)' : Roma.money(t.shipping)))),
      h('div.summary__row.summary__row--total', h('dt', 'Total'), h('dd', Roma.money(t.total)))
    );
  }

  function couponBlock() {
    var c = Roma.cart.coupon();
    if (c) {
      return h('div.co-coupon.co-coupon--on',
        h('p.co-coupon__applied', Roma.icon('tag'), h('span', h('strong', c.code), ' · ', c.label)),
        h('button.link', { type: 'button', on: { click: function () { Roma.cart.removeCoupon(); Roma.announce('Cupom removido.'); } } }, 'Remover'));
    }
    var input = h('input.input', { id: 'cupom', name: 'cupom', type: 'text', placeholder: 'Ex.: DEMO10', autocomplete: 'off', attrs: { 'aria-describedby': 'cupom-erro cupom-dica', autocapitalize: 'characters', spellcheck: 'false' } });
    var err = h('p.field__error', { id: 'cupom-erro' });
    var btn = h('button.btn.btn--ghost', { type: 'submit' }, 'Aplicar');
    var form = h('form.co-coupon', { attrs: { novalidate: '' }, on: { submit: function (e) {
      e.preventDefault();
      if (btn.classList.contains('is-loading')) return;
      var code = input.value.trim();
      if (!code) { err.textContent = 'Digite um cupom.'; input.setAttribute('aria-invalid', 'true'); input.focus(); return; }
      btn.classList.add('is-loading');
      btn.setAttribute('aria-disabled', 'true');
      err.textContent = '';
      input.removeAttribute('aria-invalid');
      Roma.cart.applyCoupon(code).then(function (cp) {
        Roma.toast('Cupom ' + cp.code + ' aplicado: ' + cp.label + '.', { tone: 'success' });
      }).catch(function (er) {
        btn.classList.remove('is-loading');
        btn.removeAttribute('aria-disabled');
        err.textContent = (er && er.message) || 'Não foi possível aplicar o cupom.';
        input.setAttribute('aria-invalid', 'true');
        input.focus();
      });
    } } },
      h('label.label', { htmlFor: 'cupom' }, 'Cupom de desconto'),
      h('div.input-group', input, btn),
      err,
      Roma.isDemo() ? h('p.field__hint', { id: 'cupom-dica' }, 'Cupons de teste: DEMO10 (10% de desconto) e DEMOFRETE (frete grátis).') : null
    );
    return form;
  }

  function renderLines() {
    var lines = Roma.cart.lines();
    Roma.clear(linesEl);
    lines.forEach(function (l) { linesEl.appendChild(Roma.cartUI.lineElement(l, { size: 'full' })); });
    var bad = lines.filter(function (l) { return !l.available; });
    Roma.clear(noticeEl);
    if (bad.length) {
      noticeEl.appendChild(h('div.notice.notice--warning', Roma.icon('alert'),
        h('div', h('span.notice__title', bad.length === 1 ? 'Uma peça esgotou' : bad.length + ' peças esgotaram'), 'Remova as peças esgotadas para finalizar a compra.')));
    }
  }

  function renderSummary() {
    var t = Roma.cart.totals();
    Roma.clear(summaryEl);
    summaryEl.appendChild(summary());
    var go = h('a.btn.btn--primary.btn--lg.btn--block', { href: 'checkout.html', attrs: { 'aria-disabled': t.hasUnavailable ? 'true' : null } }, 'Finalizar compra', Roma.icon('arrow-right'));
    go.addEventListener('click', function (e) { if (t.hasUnavailable) { e.preventDefault(); Roma.toast('Remova as peças esgotadas para continuar.', { tone: 'error' }); } });
    summaryEl.appendChild(go);
    Roma.clear(couponEl);
    couponEl.appendChild(couponBlock());
    var count = Roma.$('[data-page-count]');
    if (count) count.textContent = t.count ? '(' + t.count + ')' : '';
  }

  function build() {
    Roma.clear(root);
    root.removeAttribute('aria-busy');
    if (Roma.cart.isEmpty()) {
      built = false;
      root.classList.add('co__layout--empty');
      root.appendChild(Roma.cartUI.emptyState(false));
      var count = Roma.$('[data-page-count]');
      if (count) count.textContent = '';
      return;
    }
    built = true;
    root.classList.remove('co__layout--empty');
    noticeEl = h('div');
    linesEl = h('ul.cart-lines.co-lines', { attrs: { 'aria-label': 'Peças na sacola' } });
    summaryEl = h('div.co-sum');
    couponEl = h('div');
    var sel = Roma.cart.shipping();
    lastShipId = sel && sel.option ? sel.option.id : null;
    calc = Roma.ui.shippingCalculator({
      idPrefix: 'sacola-frete',
      label: 'Frete e prazo',
      selectable: true,
      selectedId: function () { var s = Roma.cart.shipping(); return s && s.option ? s.option.id : null; },
      autoRun: !!(sel && sel.option),
      snapshot: function () { return Roma.cart.snapshot(); },
      onSelect: function (q, o) { lastShipId = o.id; Roma.cart.setShipping(q, o); Roma.announce('Frete ' + o.name + ' selecionado: ' + Roma.money(o.priceCents) + '.'); },
      // depois de recalcular (sacola mudou), mantém a opção que o visitante tinha escolhido
      onQuote: function (q) {
        if (!lastShipId || Roma.cart.shipping()) return;
        var again = q.options.find(function (o) { return o.id === lastShipId; });
        if (again) Roma.cart.setShipping(q, again);
      },
    });
    var methods = (Roma.config.payments && Roma.config.payments.methods) || [];
    root.appendChild(h('section.co__main', { attrs: { 'aria-label': 'Peças' } },
      noticeEl,
      linesEl,
      h('a.link-arrow.co__back', { href: 'catalogo.html' }, Roma.icon('arrow-left'), 'Continuar comprando')
    ));
    root.appendChild(h('aside.co__aside', { attrs: { 'aria-labelledby': 'resumo-titulo' } },
      h('div.co-card',
        h('h2.co-card__title', { id: 'resumo-titulo' }, 'Resumo'),
        couponEl,
        h('div.co-card__block', calc.el),
        summaryEl,
        methods.length ? h('div.co-pay', h('p.co-pay__title', 'Formas de pagamento'), h('ul.co-pay__list', { attrs: { role: 'list' } }, methods.map(function (m) { return h('li', m); }))) : null,
        Roma.isDemo() ? h('p.drawer__demo', Roma.icon('info'), 'Demonstração: nenhuma compra é processada.') : null
      )
    ));
    renderLines();
    renderSummary();
    if (Roma.motion) Roma.motion.refresh(root);
  }

  function renderMore() {
    var sec = Roma.$('[data-more]');
    var track = Roma.$('[data-more-track]');
    if (!sec || !track) return;
    var inCart = Roma.cart.lines().map(function (l) { return l.productId; });
    var list = Roma.catalog.products.filter(function (p) { return inCart.indexOf(p.id) < 0 && Roma.productAvailable(p); }).slice(0, 8);
    Roma.clear(track);
    if (!list.length) { sec.hidden = true; return; }
    list.forEach(function (p) { track.appendChild(Roma.ui.productCard(p)); });
    sec.hidden = false;
    Roma.ui.initScrollers(sec);
    Roma.ui.refreshScrollers(sec);
  }

  Roma.page('carrinho', function () {
    root = Roma.$('[data-cart-page]');
    build();
    renderMore();
    Roma.on('cart:change', function (e) {
      var reason = e.detail && e.detail.reason;
      if (Roma.cart.isEmpty() || !built) { build(); renderMore(); return; }
      if (reason === 'shipping' || reason === 'coupon') { Roma.preserveFocus(couponEl.parentNode, renderSummary); return; }
      Roma.preserveFocus(linesEl, renderLines);
      renderSummary();
      // mudou a sacola: o frete escolhido foi limpo; recalcula se já havia CEP
      if (calc && calc.quote() && reason !== 'reconcile') calc.run();
      renderMore();
    });
  });
})(window, document);
