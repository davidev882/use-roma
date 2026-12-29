/*!
 * Use Roma — home
 * Monta a vitrine de lançamentos, as peças de cada look e as contagens
 * das categorias a partir do catálogo local (js/products.js).
 */
(function (window, document) {
  'use strict';
  var Roma = window.Roma;
  var h = Roma.h;

  function countIn(categoryId) {
    return Roma.catalog.products.filter(function (p) { return p.category === categoryId; }).length;
  }

  function collectionTile(total) {
    return h('li.collection-tile',
      h('a.collection-tile__link', { href: 'catalogo.html', attrs: { 'data-tilt': '5' } },
        h('img.collection-tile__coin', { src: 'assets/logo/use-roma-logo-320.webp', alt: '', width: 320, height: 320, loading: 'lazy', decoding: 'async' }),
        h('span.collection-tile__title', 'Ver coleção completa'),
        h('span.collection-tile__count', Roma.plural(total, 'peça', 'peças')),
        h('span.collection-tile__arrow', { attrs: { 'aria-hidden': 'true' } }, Roma.icon('arrow-right'))
      )
    );
  }

  function lookItem(p) {
    var available = Roma.productAvailable(p);
    return h('li.look-item',
      h('a.mini-card', { href: Roma.productUrl(p.id) },
        Roma.picture(p.images[0], { sizes: '64px', alt: '', fallbackWidth: 400 }),
        h('span.mini-card__name', p.name),
        h('span.mini-card__price.price', available ? Roma.money(p.price) : 'Esgotado')
      ),
      available
        ? h('button.btn.btn--sm.btn--ghost', {
            type: 'button',
            dataset: { quickAdd: p.id },
            attrs: { 'aria-label': 'Adicionar ' + p.name + ' à sacola', 'aria-haspopup': p.variants.length > 1 ? 'dialog' : null },
          }, Roma.icon('bag-plus'), h('span', 'Adicionar'))
        : null
    );
  }

  Roma.page('home', function () {
    // Contagem real por categoria
    Roma.$$('[data-cat-count]').forEach(function (el) {
      el.textContent = Roma.plural(countIn(el.getAttribute('data-cat-count')), 'peça', 'peças');
    });

    // Lançamentos: mesma ordem da vitrine da loja
    var track = Roma.$('[data-home-launches]');
    if (track) {
      Roma.clear(track);
      var products = Roma.catalog.products;
      products.forEach(function (p, i) {
        var li = Roma.ui.productCard(p, { headingLevel: 'h3' });
        li.setAttribute('data-reveal', '');
        li.style.setProperty('--i', String(Math.min(i, 5)));
        track.appendChild(li);
      });
      track.appendChild(collectionTile(products.length));
      Roma.ui.refreshScrollers(track.closest('section'));
    }

    // Peças de cada look (dados do editorial)
    Roma.$$('[data-look-products]').forEach(function (ul) {
      var ed = Roma.catalog.editorial[ul.getAttribute('data-look-products')];
      if (!ed || !ed.products || !ed.products.length) return;
      Roma.clear(ul);
      ed.products.forEach(function (id) {
        var p = Roma.product(id);
        if (p) ul.appendChild(lookItem(p));
      });
    });

    if (Roma.motion && Roma.motion.refresh) Roma.motion.refresh(document);
  });
})(window, document);
