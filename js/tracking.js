/*!
 * Use Roma — rastreio (rastreio.html?pedido=UR-...)
 * Linha do tempo do pedido fictício, peças e entrega; botão para simular a
 * próxima etapa (controle explícito da demonstração).
 */
(function (window, document) {
  'use strict';
  var Roma = window.Roma;
  var h = Roma.h;

  var form, input, err, result;
  var busy = false;

  function itemPicture(it) {
    var p = Roma.product(it.productId);
    if (!p) return h('span.track-item__ph');
    var v = Roma.variant(p, it.variantId);
    var img = p.images[((v && v.image) || 1) - 1] || p.images[0];
    return Roma.picture(img, { sizes: '64px', alt: '', fallbackWidth: 400 });
  }
  function shipName(s) {
    if (!s) return 'Entrega fictícia';
    return s.name || (s.option && (s.option.name || s.option.label)) || 'Entrega fictícia';
  }

  function render(t, highlight) {
    Roma.clear(result);
    var o = t.order || {};
    var last = t.stage >= t.steps.length - 1;
    var advance = last ? null : h('button.btn.btn--lilac', { type: 'button', on: { click: function () { next(t.id, advance); } } }, Roma.icon('sparkle'), 'Simular próxima etapa');
    var card = h('article.acc-card.track', { attrs: { 'aria-labelledby': 'track-t' } },
      h('header.track__head',
        h('div',
          h('p.track__label', 'Pedido'),
          h('h2.track__id.tnum', { id: 'track-t', attrs: { tabindex: '-1' } }, t.id),
          h('p.track__date', 'Feito em ' + Roma.dateTime(t.createdAt))),
        h('div.track__status',
          h('span.badge.badge--ink', t.status),
          h('span.badge.badge--demo', 'Demonstração'))),
      h('div.track__progress', { attrs: { 'aria-hidden': 'true' } },
        h('span.track__bar', { style: { '--p': String(t.stage / (t.steps.length - 1)) } })),
      h('ol.timeline.track__timeline', { attrs: { 'aria-label': 'Etapas do pedido' } }, t.steps.map(function (s, i) {
        var cls = s.done ? '.is-done' : (s.current ? '.is-current' : '');
        return h('li.timeline__step' + cls + (highlight && s.current ? '.is-new' : ''), { attrs: { 'aria-current': s.current ? 'step' : null } },
          h('span.timeline__dot', { attrs: { 'aria-hidden': 'true' } }, Roma.icon('check')),
          h('div.timeline__body',
            h('p.timeline__label', s.label, s.done ? h('span.u-sr-only', ' (concluída)') : (s.current ? h('span.u-sr-only', ' (etapa atual)') : h('span.u-sr-only', ' (pendente)'))),
            s.date ? h('p.timeline__meta', Roma.dateTime(s.date)) : null,
            s.current || s.done ? h('p.timeline__text', s.text) : null));
      })),
      h('div.track__grid',
        h('section.track__block', { attrs: { 'aria-labelledby': 'track-ent' } },
          h('h3.track__block-title', { id: 'track-ent' }, 'Entrega'),
          h('p', shipName(o.shipping) + (o.shipping && (o.shipping.cep || (o.shipping.option && o.shipping.cep)) ? ' · CEP ' + o.shipping.cep : '')),
          h('p', t.carrier),
          t.trackingCode ? h('p', 'Código de rastreio: ', h('strong.tnum', t.trackingCode), ' (fictício)') : h('p.u-muted', 'O código de rastreio aparece quando o pedido é enviado.')),
        h('section.track__block', { attrs: { 'aria-labelledby': 'track-pecas' } },
          h('h3.track__block-title', { id: 'track-pecas' }, 'Peças'),
          h('ul.track__items', { attrs: { role: 'list' } }, (o.items || []).map(function (it) {
            return h('li.track-item',
              h('span.track-item__media', itemPicture(it)),
              h('span.track-item__info', h('span.track-item__name', it.name), h('span.track-item__meta', [it.variantLabel, 'Qtd. ' + it.qty].filter(Boolean).join(' · '))),
              h('span.track-item__price.price', Roma.money(it.total)));
          })),
          o.totals ? h('p.track__total', 'Total: ', h('strong', Roma.money(o.totals.total))) : null)),
      h('div.track__actions',
        advance,
        last ? h('p.track__done', Roma.icon('check'), 'Pedido entregue (simulação concluída).') : null,
        h('a.link-arrow', { href: 'contato.html' }, 'Precisa de ajuda? Fale com a loja', Roma.icon('arrow-right')))
    );
    result.appendChild(card);
    if (highlight) Roma.announce('Etapa atualizada: ' + t.status + '.');
    return card;
  }

  function loading() {
    Roma.clear(result);
    result.appendChild(h('div.acc-card.track.track--loading',
      h('div.loading-row', h('span.spinner', { attrs: { 'aria-hidden': 'true' } }), 'Buscando pedido…'),
      h('div.skeleton.skeleton-line'), h('div.skeleton.skeleton-line.skeleton-line--short')));
  }

  function lookup(id, focusResult) {
    if (busy) return;
    var key = String(id || '').trim().toUpperCase();
    if (!key) {
      input.setAttribute('aria-invalid', 'true');
      err.textContent = 'Digite o número do pedido.';
      input.focus();
      return;
    }
    input.removeAttribute('aria-invalid');
    err.textContent = '';
    busy = true;
    loading();
    Roma.api.getTracking(key).then(function (t) {
      try { history.replaceState(null, '', Roma.url('rastreio.html', { pedido: t.id })); } catch (e) { /* sem ação */ }
      render(t, false);
      var title = Roma.$('#track-t', result);
      if (focusResult && title) title.focus({ preventScroll: false });
    }).catch(function (e) {
      Roma.clear(result);
      input.setAttribute('aria-invalid', 'true');
      err.textContent = (e && e.message) || 'Não foi possível buscar o pedido.';
      result.appendChild(h('div.empty.acc-empty',
        h('div.empty__mark', { attrs: { 'aria-hidden': 'true' } }, Roma.icon('package')),
        h('h2.empty__title', e && e.code === 'pedido_nao_encontrado' ? 'Pedido não encontrado' : 'Não foi possível buscar agora'),
        h('p.empty__text', e && e.code === 'pedido_nao_encontrado'
          ? 'Confira o número. Nesta demonstração, só aparecem pedidos feitos neste navegador e o exemplo UR-DEMO-0001.'
          : 'Tente novamente em instantes.'),
        h('div.acc-empty__actions',
          h('button.btn.btn--ghost', { type: 'button', on: { click: function () { input.value = 'UR-DEMO-0001'; lookup('UR-DEMO-0001', true); } } }, 'Ver pedido de exemplo'),
          h('a.btn.btn--primary', { href: 'conta.html#pedidos' }, 'Meus pedidos'))));
      input.focus();
    }).then(function () { busy = false; });
  }

  function next(id, btn) {
    if (busy) return;
    busy = true;
    if (btn) { btn.classList.add('is-loading'); btn.setAttribute('aria-disabled', 'true'); }
    Roma.api.advanceTracking(id).then(function (t) {
      render(t, true);
      var b = Roma.$('.track__actions .btn--lilac', result);
      (b || Roma.$('#track-t', result)).focus({ preventScroll: true });
    }).catch(function (e) {
      Roma.toast((e && e.message) || 'Não foi possível atualizar.', { tone: 'error' });
      if (btn) { btn.classList.remove('is-loading'); btn.removeAttribute('aria-disabled'); }
    }).then(function () { busy = false; });
  }

  function recent() {
    var box = Roma.$('[data-track-recent]');
    var orders = Roma.store.get('orders', []);
    if (!box || !Array.isArray(orders) || !orders.length) return;
    box.hidden = false;
    box.appendChild(h('p.label', 'Seus pedidos neste navegador'));
    box.appendChild(h('ul.search-chips', { attrs: { role: 'list' } }, orders.slice(0, 4).map(function (o) {
      return h('li', h('button.chip.tnum', { type: 'button', on: { click: function () { input.value = o.id; lookup(o.id, true); } } }, o.id));
    })));
  }

  Roma.page('rastreio', function () {
    form = Roma.$('[data-track-form]');
    input = Roma.$('#pedido');
    err = Roma.$('#pedido-erro');
    result = Roma.$('[data-track-result]');
    form.addEventListener('submit', function (e) { e.preventDefault(); lookup(input.value, true); });
    input.addEventListener('input', function () { if (input.getAttribute('aria-invalid')) { input.removeAttribute('aria-invalid'); err.textContent = ''; } });
    Roma.$$('[data-sample]').forEach(function (b) {
      b.addEventListener('click', function () { input.value = b.getAttribute('data-sample'); lookup(input.value, true); });
    });
    recent();
    var q = Roma.params().get('pedido');
    if (q) { input.value = q.toUpperCase(); lookup(q, false); }
    else {
      result.appendChild(h('div.acc-empty.track-intro',
        h('div.empty__mark', { attrs: { 'aria-hidden': 'true' } }, Roma.icon('package')),
        h('p.empty__title', 'Digite o número do pedido'),
        h('p.empty__text', 'Você encontra o número na confirmação da compra e em Minha conta.')));
    }
  });
})(window, document);
