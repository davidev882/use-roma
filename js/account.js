/*!
 * Use Roma — minha conta (conta.html), perfil de DEMONSTRAÇÃO
 * Sem login e sem senha. Mostra pedidos fictícios, favoritos, apelido
 * opcional e permite apagar todos os dados guardados neste navegador.
 */
(function (window, document) {
  'use strict';
  var Roma = window.Roma;
  var h = Roma.h;

  // mesmos nomes das etapas de services.js
  var STAGES = ['Pedido recebido', 'Pagamento aprovado', 'Em separação', 'Enviado', 'Saiu para entrega', 'Entregue'];

  function profile() { var p = Roma.store.get('profile', {}); return p && typeof p === 'object' ? p : {}; }

  function renderHello() {
    var nick = (profile().nickname || '').trim();
    var el = Roma.$('[data-hello]');
    if (el) el.textContent = nick ? 'Olá, ' + nick + '!' : 'Olá!';
    var input = Roma.$('#apelido');
    if (input && document.activeElement !== input) input.value = nick;
  }

  function renderOrders() {
    var box = Roma.$('[data-orders]');
    var orders = Roma.store.get('orders', []);
    orders = Array.isArray(orders) ? orders : [];
    Roma.clear(box);
    if (!orders.length) {
      box.appendChild(h('div.acc-empty',
        h('div.empty__mark', { attrs: { 'aria-hidden': 'true' } }, Roma.icon('package')),
        h('p.empty__title', 'Nenhum pedido ainda'),
        h('p.empty__text', 'Faça uma compra de demonstração ou veja o pedido de exemplo no rastreio.'),
        h('div.acc-empty__actions',
          h('a.btn.btn--primary', { href: 'catalogo.html' }, 'Ver coleção'),
          h('a.btn.btn--ghost', { href: Roma.url('rastreio.html', { pedido: 'UR-DEMO-0001' }) }, 'Pedido de exemplo'))));
      return;
    }
    box.appendChild(h('ul.orders', { attrs: { role: 'list' } }, orders.map(function (o) {
      var count = (o.items || []).reduce(function (n, i) { return n + i.qty; }, 0);
      var stage = STAGES[Roma.clamp(o.stage || 0, 0, STAGES.length - 1)];
      return h('li.order',
        h('div.order__main',
          h('p.order__id.tnum', o.id),
          h('p.order__meta', Roma.date(o.createdAt) + ' · ' + Roma.plural(count, 'peça', 'peças') + ' · ' + Roma.money(o.totals ? o.totals.total : 0))),
        h('span.badge.badge--outline.order__stage', stage),
        h('a.btn.btn--sm.btn--ghost', { href: Roma.url('rastreio.html', { pedido: o.id }), attrs: { 'aria-label': 'Rastrear pedido ' + o.id } }, 'Rastrear'));
    })));
  }

  function renderFavs() {
    var box = Roma.$('[data-favs]');
    var ids = Roma.favorites.list().filter(function (id) { return Roma.product(id); });
    Roma.clear(box);
    if (!ids.length) {
      box.appendChild(h('p.u-muted', 'Você ainda não favoritou peças. Toque no coração de uma peça para salvá-la aqui.'));
      return;
    }
    box.appendChild(h('p.acc-count', Roma.plural(ids.length, 'peça salva', 'peças salvas')));
    box.appendChild(h('ul.acc-favs', { attrs: { role: 'list' } }, ids.slice(0, 6).map(function (id) {
      var p = Roma.product(id);
      return h('li', h('a.mini-card', { href: Roma.productUrl(id) },
        Roma.picture(p.images[0], { sizes: '56px', alt: '', fallbackWidth: 400 }),
        h('span.mini-card__name', p.name),
        h('span.mini-card__price.price', Roma.money(p.price))));
    })));
  }

  function renderStorage() {
    var el = Roma.$('[data-storage]');
    if (!el) return;
    var where = { localStorage: 'armazenamento local do navegador', sessionStorage: 'armazenamento desta aba (some ao fechar)', windowName: 'memória desta janela', memory: 'memória temporária (some ao recarregar)' };
    el.textContent = 'Onde fica: ' + (where[Roma.store.backend] || 'armazenamento do navegador') + '.';
  }

  function renderAll() {
    renderHello();
    renderOrders();
    renderFavs();
    renderStorage();
  }

  Roma.page('conta', function () {
    renderAll();

    var form = Roma.$('[data-profile]');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var nick = Roma.$('#apelido').value.replace(/\s+/g, ' ').trim().slice(0, 30);
      var p = profile();
      if (nick) p.nickname = nick; else delete p.nickname;
      Roma.store.set('profile', p);
      renderHello();
      Roma.toast(nick ? 'Apelido salvo neste navegador.' : 'Apelido removido.', { tone: 'success' });
    });

    var dlg = document.getElementById('clear-dialog');
    var opener = Roma.$('[data-clear-open]');
    opener.addEventListener('click', function () { Roma.dialog.open(dlg, { returnFocus: opener, initialFocus: '#clear-title' }); });
    Roma.$('[data-clear-confirm]', dlg).addEventListener('click', function () {
      Roma.store.clearAll();
      Roma.dialog.close(dlg, {
        onClosed: function () {
          // reflete na interface: contadores, gaveta e seções
          // os módulos relêem o armazenamento (sacola e favoritos ficam em memória)
          Roma.emit('store:external', { key: 'cart' });
          Roma.emit('store:external', { key: 'favorites' });
          renderAll();
          Roma.toast('Dados da demonstração apagados deste navegador.', { tone: 'success' });
        },
      });
    });

    // seção atual destacada no menu lateral
    var links = Roma.$$('.acc-nav__link');
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (!en.isIntersecting) return;
          links.forEach(function (a) { a.setAttribute('aria-current', a.getAttribute('href') === '#' + en.target.id ? 'true' : 'false'); });
        });
      }, { rootMargin: '-30% 0px -60% 0px' });
      Roma.$$('.acc-section').forEach(function (s) { io.observe(s); });
    }
    Roma.on('favorites:change', renderFavs);
    Roma.on('store:external', renderAll);
  });
})(window, document);
