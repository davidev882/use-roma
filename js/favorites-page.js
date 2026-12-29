/*!
 * Use Roma — favoritos (favoritos.html)
 * Grade com as peças salvas; ao desfavoritar, o card sai com animação e o
 * aviso oferece "Desfazer". Estado vazio com sugestões.
 */
(function (window, document) {
  'use strict';
  var Roma = window.Roma;
  var h = Roma.h;

  var grid, empty, total;

  function render() {
    var ids = Roma.favorites.list().filter(function (id) { return Roma.product(id); });
    Roma.clear(grid);
    Roma.clear(empty);
    total.textContent = ids.length ? Roma.plural(ids.length, 'peça salva', 'peças salvas') : '';
    if (!ids.length) {
      grid.hidden = true;
      var sugg = Roma.catalog.products.filter(Roma.productAvailable).slice(0, 4);
      empty.appendChild(h('div.empty.acc-empty.fav-empty',
        h('div.empty__mark', { attrs: { 'aria-hidden': 'true' } }, Roma.icon('heart')),
        h('h2.empty__title', 'Nenhuma peça favorita ainda'),
        h('p.empty__text', 'Toque no coração das peças para guardar suas preferidas aqui.'),
        h('a.btn.btn--primary', { href: 'catalogo.html' }, 'Ver coleção')));
      if (sugg.length) {
        empty.appendChild(h('section.fav-sugg', { attrs: { 'aria-labelledby': 'fav-sugg-t' } },
          h('h2.section-head__title', { id: 'fav-sugg-t' }, 'Para começar'),
          h('ul.product-grid', { attrs: { role: 'list' } }, sugg.map(function (p) { return Roma.ui.productCard(p); }))));
      }
      if (Roma.motion) Roma.motion.refresh(empty);
      return;
    }
    grid.hidden = false;
    ids.forEach(function (id, i) {
      var li = Roma.ui.productCard(Roma.product(id), { headingLevel: 'h2' });
      li.setAttribute('data-reveal', '');
      li.style.setProperty('--i', String(Math.min(i, 8)));
      li.dataset.favItem = id;
      grid.appendChild(li);
    });
    if (Roma.motion) Roma.motion.refresh(grid);
  }

  function removeAnimated(id) {
    var li = Roma.$$('[data-fav-item]', grid).find(function (x) { return x.dataset.favItem === id; });
    var p = Roma.product(id);
    var done = function () {
      render();
      Roma.toast((p ? p.name : 'Peça') + ' saiu dos favoritos.', {
        action: { label: 'Desfazer', onClick: function () { if (!Roma.favorites.has(id)) Roma.favorites.toggle(id); } },
      });
      // foco não se perde: vai para o primeiro card restante ou para o título
      var next = Roma.$('.card__title a', grid) || Roma.$('h1');
      if (next) { if (next.tagName === 'H1') next.setAttribute('tabindex', '-1'); next.focus({ preventScroll: true }); }
    };
    if (!li || Roma.reducedMotion()) return done();
    li.classList.add('fav-leave');
    li.addEventListener('animationend', done, { once: true });
    setTimeout(function () { if (li.isConnected) done(); }, 600);
  }

  Roma.page('favoritos', function () {
    grid = Roma.$('[data-fav-grid]');
    empty = Roma.$('[data-fav-empty]');
    total = Roma.$('[data-fav-total]');
    render();
    Roma.on('favorites:change', function (e) {
      var d = e.detail || {};
      if (d.active === false && d.id) removeAnimated(d.id);
      else render();
    });
    Roma.on('store:external', function (e) { if (e.detail && e.detail.key === 'favorites') render(); });
  });
})(window, document);
