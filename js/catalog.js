/*!
 * Use Roma — catálogo (catalogo.html)
 * Filtros combináveis (E entre grupos, OU dentro do grupo), contagem por
 * opção, ordenação, busca sem acento e estado na URL:
 *   ?categoria=bodies&cor=amarelo,preto&tamanho=M&preco=ate-60&disponivel=1&q=poa&ordem=novidades
 */
(function (window, document) {
  'use strict';
  var Roma = window.Roma;
  var h = Roma.h;

  var products = [];
  var state = null;
  var els = {};
  var firstRender = true;

  var PRICE = [
    { id: 'ate-60', label: 'Até R$ 60', test: function (c) { return c <= 6000; } },
    { id: '60-100', label: 'De R$ 60 a R$ 100', test: function (c) { return c > 6000 && c <= 10000; } },
    { id: 'acima-100', label: 'Acima de R$ 100', test: function (c) { return c > 10000; } },
  ];
  var SORTS = ['relevancia', 'novidades', 'menor-preco', 'maior-preco', 'nome'];

  /* ================================================================== */
  /* Estado <-> URL                                                      */
  /* ================================================================== */
  function list(v) { return v ? v.split(',').map(function (x) { return x.trim(); }).filter(Boolean) : []; }
  function readState() {
    var sp = Roma.params();
    var cat = sp.get('categoria');
    return {
      categoria: cat && Roma.category(cat) ? cat : '',
      cores: list(sp.get('cor')).map(Roma.slug).filter(function (k) { return Roma.catalog.colors[k]; }),
      tamanhos: list(sp.get('tamanho')).map(function (x) { return x.toUpperCase(); }),
      precos: list(sp.get('preco')).filter(function (x) { return PRICE.some(function (b) { return b.id === x; }); }),
      disponivel: sp.get('disponivel') === '1',
      q: (sp.get('q') || '').trim().slice(0, 80),
      ordem: SORTS.indexOf(sp.get('ordem')) > -1 ? sp.get('ordem') : 'relevancia',
    };
  }
  function writeState(push) {
    var url = Roma.url('catalogo.html', {
      categoria: state.categoria,
      cor: state.cores,
      tamanho: state.tamanhos,
      preco: state.precos,
      disponivel: state.disponivel ? '1' : null,
      q: state.q,
      ordem: state.ordem !== 'relevancia' ? state.ordem : null,
    });
    try { history[push ? 'pushState' : 'replaceState'](null, '', url); } catch (e) { /* file:// em alguns navegadores */ }
  }

  /* ================================================================== */
  /* Filtragem                                                           */
  /* ================================================================== */
  function colorsOf(p) {
    var o = p.options.find(function (x) { return x.key === 'cor'; });
    return o ? o.values.map(Roma.slug) : [];
  }
  function sizesOf(p) {
    var o = p.options.find(function (x) { return x.key === 'tamanho'; });
    return o ? o.values.map(function (v) { return String(v).toUpperCase(); }) : [];
  }
  function searchScores() {
    if (!state.q) return null;
    var map = {};
    Roma.search.query(state.q).products.forEach(function (r) { map[r.product.id] = r.score; });
    return map;
  }
  /** Produto passa por todos os filtros, exceto o grupo "skip" (para contar opções). */
  function matches(p, scores, skip) {
    if (scores && !(p.id in scores)) return false;
    if (skip !== 'categoria' && state.categoria && p.category !== state.categoria) return false;
    if (skip !== 'cores' && state.cores.length && !colorsOf(p).some(function (c) { return state.cores.indexOf(c) > -1; })) return false;
    if (skip !== 'tamanhos' && state.tamanhos.length && !sizesOf(p).some(function (s) { return state.tamanhos.indexOf(s) > -1; })) return false;
    if (skip !== 'precos' && state.precos.length && !PRICE.some(function (b) { return state.precos.indexOf(b.id) > -1 && b.test(p.price); })) return false;
    if (skip !== 'disponivel' && state.disponivel && !Roma.productAvailable(p)) return false;
    return true;
  }
  function results() {
    var scores = searchScores();
    var out = products.filter(function (p) { return matches(p, scores); });
    var order = products.map(function (p) { return p.id; });
    var cmp = {
      relevancia: function (a, b) { return scores ? (scores[b.id] - scores[a.id]) : order.indexOf(a.id) - order.indexOf(b.id); },
      novidades: function (a, b) { return (b.createdOrder || 0) - (a.createdOrder || 0); },
      'menor-preco': function (a, b) { return a.price - b.price; },
      'maior-preco': function (a, b) { return b.price - a.price; },
      nome: function (a, b) { return a.name.localeCompare(b.name, 'pt-BR'); },
    }[state.ordem];
    return out.sort(cmp);
  }
  function activeCount() {
    return state.cores.length + state.tamanhos.length + state.precos.length + (state.disponivel ? 1 : 0);
  }

  /* ================================================================== */
  /* Painel de filtros (um só, movido entre a coluna e a gaveta)          */
  /* ================================================================== */
  var panel = null;
  function buildPanel() {
    panel = h('div.cat-filters');
    panel.addEventListener('change', function (e) {
      var t = e.target;
      var g = t.getAttribute('data-group');
      if (!g) return;
      if (g === 'disponivel') state.disponivel = t.checked;
      else {
        var arr = state[g];
        var i = arr.indexOf(t.value);
        if (t.checked && i < 0) arr.push(t.value);
        if (!t.checked && i > -1) arr.splice(i, 1);
      }
      apply(false);
    });
    return panel;
  }
  function group(id, legend, items) {
    return h('fieldset.cat-group', h('legend.cat-group__legend', legend), h('ul.cat-group__list', { attrs: { role: 'list' } }, items));
  }
  function option(groupKey, value, label, count, checked, swatch) {
    var id = 'f-' + groupKey + '-' + Roma.slug(value);
    var disabled = !count && !checked;
    return h('li', h('label.check.cat-opt' + (disabled ? '.is-disabled' : ''), { htmlFor: id },
      h('input', { type: 'checkbox', id: id, value: value, checked: checked, disabled: disabled, dataset: { group: groupKey } }),
      swatch ? h('span.chip__swatch', { style: { '--c': swatch }, attrs: { 'aria-hidden': 'true' } }) : null,
      h('span.cat-opt__label', label),
      h('span.cat-opt__count', h('span.u-sr-only', ', '), Roma.plural(count, 'peça', 'peças'))
    ));
  }
  function renderPanel() {
    var scores = searchScores();
    var count = function (skip, test) { return products.filter(function (p) { return matches(p, scores, skip) && test(p); }).length; };
    var focusedId = document.activeElement && panel.contains(document.activeElement) ? document.activeElement.id : null;
    Roma.clear(panel);

    var colorKeys = [];
    products.forEach(function (p) { colorsOf(p).forEach(function (c) { if (colorKeys.indexOf(c) < 0) colorKeys.push(c); }); });
    var sizes = [];
    products.forEach(function (p) { sizesOf(p).forEach(function (s) { if (sizes.indexOf(s) < 0) sizes.push(s); }); });
    var order = ['PP', 'P', 'M', 'G', 'GG', 'XG'];
    sizes.sort(function (a, b) { return (order.indexOf(a) + 100) % 100 - (order.indexOf(b) + 100) % 100; });

    panel.appendChild(h('div.cat-group.cat-group--switch',
      h('label.switch', h('input', { type: 'checkbox', checked: state.disponivel, dataset: { group: 'disponivel' }, id: 'f-disponivel' }), 'Só peças disponíveis')));
    if (colorKeys.length) panel.appendChild(group('cores', 'Cor', colorKeys.map(function (k) {
      var info = Roma.catalog.colors[k] || { name: k, hex: '#ccc' };
      return option('cores', k, info.name, count('cores', function (p) { return colorsOf(p).indexOf(k) > -1; }), state.cores.indexOf(k) > -1, info.hex);
    })));
    if (sizes.length) panel.appendChild(group('tamanhos', 'Tamanho', sizes.map(function (s) {
      return option('tamanhos', s, s, count('tamanhos', function (p) { return sizesOf(p).indexOf(s) > -1; }), state.tamanhos.indexOf(s) > -1);
    })));
    var buckets = PRICE.filter(function (b) { return products.some(function (p) { return b.test(p.price); }); });
    if (buckets.length > 1) panel.appendChild(group('precos', 'Preço', buckets.map(function (b) {
      return option('precos', b.id, b.label, count('precos', function (p) { return b.test(p.price); }), state.precos.indexOf(b.id) > -1);
    })));
    if (focusedId) { var f = document.getElementById(focusedId); if (f) f.focus({ preventScroll: true }); }
  }

  /* ================================================================== */
  /* Cabeçalho, chips, contagem                                          */
  /* ================================================================== */
  function renderHead(n) {
    var cat = Roma.category(state.categoria);
    els.eyebrow.textContent = state.q ? 'Busca' : (cat ? 'Categoria' : 'Use Roma');
    els.title.textContent = state.q ? '“' + state.q + '”' : (cat ? cat.name : 'Coleção');
    document.title = (state.q ? 'Busca: ' + state.q : (cat ? cat.name : 'Coleção')) + ' — Use Roma';
    // migalhas
    Roma.clear(els.crumbs);
    els.crumbs.appendChild(h('li', h('a', { href: 'index.html' }, 'Início')));
    if (cat || state.q) {
      els.crumbs.appendChild(h('li', h('a', { href: 'catalogo.html' }, 'Coleção')));
      els.crumbs.appendChild(h('li', h('span', { attrs: { 'aria-current': 'page' } }, cat ? cat.name : 'Busca')));
    } else els.crumbs.appendChild(h('li', h('span', { attrs: { 'aria-current': 'page' } }, 'Coleção')));
    // chips de categoria
    Roma.clear(els.chips);
    var all = [{ id: '', name: 'Tudo' }].concat(Roma.catalog.categories);
    all.forEach(function (c) {
      var n2 = c.id ? products.filter(function (p) { return p.category === c.id; }).length : products.length;
      var a = h('a.chip', {
        href: Roma.url('catalogo.html', { categoria: c.id }),
        attrs: { 'aria-current': state.categoria === c.id ? 'page' : null },
        on: { click: function (e) { e.preventDefault(); state.categoria = c.id; apply(true); } },
      }, c.name, h('span.chip__count', String(n2)));
      els.chips.appendChild(h('li', a));
    });
    els.count.textContent = Roma.plural(n, 'peça encontrada', 'peças encontradas');
    var ac = activeCount();
    els.badge.hidden = !ac;
    els.badge.textContent = ac ? String(ac) : '';
    els.filterBtn.setAttribute('aria-label', ac ? 'Filtrar, ' + Roma.plural(ac, 'filtro ativo', 'filtros ativos') : 'Filtrar');
    els.apply.textContent = n ? 'Ver ' + Roma.plural(n, 'peça', 'peças') : 'Nenhuma peça';
    els.sort.value = state.ordem;
    els.q.value = state.q;
    els.qClear.hidden = !state.q;
  }

  function renderActive() {
    var chips = [];
    var push = function (label, remove) { chips.push({ label: label, remove: remove }); };
    if (state.q) push('Busca: “' + state.q + '”', function () { state.q = ''; });
    state.cores.forEach(function (k) { push('Cor: ' + ((Roma.catalog.colors[k] || {}).name || k), function () { state.cores = state.cores.filter(function (x) { return x !== k; }); }); });
    state.tamanhos.forEach(function (s) { push('Tamanho: ' + s, function () { state.tamanhos = state.tamanhos.filter(function (x) { return x !== s; }); }); });
    state.precos.forEach(function (id) { var b = PRICE.find(function (x) { return x.id === id; }); push(b ? b.label : id, function () { state.precos = state.precos.filter(function (x) { return x !== id; }); }); });
    if (state.disponivel) push('Só disponíveis', function () { state.disponivel = false; });
    Roma.clear(els.active);
    els.active.hidden = !chips.length;
    if (!chips.length) return;
    var listEl = h('ul.cat-active__list', { attrs: { role: 'list', 'aria-label': 'Filtros ativos' } });
    chips.forEach(function (c, i) {
      listEl.appendChild(h('li', h('button.chip.cat-active__chip', {
        type: 'button',
        attrs: { 'aria-label': 'Remover filtro ' + c.label },
        on: { click: function () {
          c.remove();
          apply(true);
          // foco segue para o próximo filtro ou para a contagem
          var next = Roma.$$('.cat-active__chip', els.active)[Math.min(i, chips.length - 2)];
          (next || els.count).focus({ preventScroll: true });
        } },
      }, c.label, Roma.icon('close'))));
    });
    listEl.appendChild(h('li', h('button.link.cat-active__clear', { type: 'button', on: { click: function () { clearAll(); els.count.focus({ preventScroll: true }); } } }, 'Limpar tudo')));
    els.active.appendChild(listEl);
  }

  function clearAll() {
    state.cores = [];
    state.tamanhos = [];
    state.precos = [];
    state.disponivel = false;
    state.q = '';
    apply(true);
  }

  /* ================================================================== */
  /* Grade e estados                                                     */
  /* ================================================================== */
  function renderGrid(items) {
    var grid = els.grid;
    Roma.clear(grid);
    Roma.clear(els.state);
    grid.removeAttribute('aria-busy');
    if (!items.length) {
      grid.hidden = true;
      els.state.appendChild(emptyState());
      return;
    }
    grid.hidden = false;
    items.forEach(function (p, i) {
      var li = Roma.ui.productCard(p, { headingLevel: 'h2', eager: firstRender && i < 4 });
      li.style.setProperty('--i', String(Math.min(i, 8)));
      if (firstRender) li.setAttribute('data-reveal', '');
      else li.classList.add('cat-enter');
      grid.appendChild(li);
    });
    if (Roma.motion) Roma.motion.refresh(grid);
    firstRender = false;
  }
  function emptyState() {
    var undo = null;
    if (activeCount() || state.q) undo = h('button.btn.btn--primary', { type: 'button', on: { click: clearAll } }, 'Limpar filtros');
    var wa = Roma.whatsappUrl(state.q ? 'Olá! Procuro uma peça: ' + state.q : 'Olá! Procuro uma peça e queria ajuda.');
    return h('div.empty.cat-empty',
      h('div.empty__mark', { attrs: { 'aria-hidden': 'true' } }, Roma.icon(state.q ? 'search' : 'filter')),
      h('h2.empty__title', state.q ? 'Nada encontrado para “' + state.q + '”' : 'Nenhuma peça com esses filtros'),
      h('p.empty__text', state.q ? 'Confira a grafia ou tente outra palavra, como uma cor ou o tipo de peça.' : 'Tente remover algum filtro ou veja outra categoria.'),
      undo,
      h('ul.search-chips.cat-empty__chips', { attrs: { role: 'list' } }, Roma.catalog.categories.map(function (c) {
        return h('li', h('a.chip', { href: Roma.url('catalogo.html', { categoria: c.id }) }, c.name));
      })),
      wa ? h('a.link', { href: wa, target: '_blank', rel: 'noopener' }, 'Pedir ajuda no WhatsApp', h('span.u-sr-only', ' (abre em nova aba)')) : null
    );
  }
  function loading() {
    Roma.clear(els.grid);
    Roma.clear(els.state);
    els.grid.hidden = false;
    els.grid.setAttribute('aria-busy', 'true');
    Roma.ui.skeletonCards(8).forEach(function (li) { els.grid.appendChild(li); });
    els.count.textContent = 'Carregando peças…';
  }
  function failed(err) {
    Roma.clear(els.grid);
    els.grid.hidden = true;
    els.grid.removeAttribute('aria-busy');
    Roma.clear(els.state);
    els.count.textContent = 'Não foi possível carregar as peças.';
    els.state.appendChild(h('div.empty.cat-empty',
      h('div.empty__mark', { attrs: { 'aria-hidden': 'true' } }, Roma.icon('alert')),
      h('h2.empty__title', 'Não conseguimos carregar a coleção'),
      h('p.empty__text', (err && err.message) || 'Verifique sua conexão e tente de novo.'),
      h('button.btn.btn--primary', { type: 'button', on: { click: load } }, Roma.icon('refresh'), 'Tentar de novo')
    ));
  }

  /* ================================================================== */
  /* Aplicar                                                             */
  /* ================================================================== */
  function apply(push) {
    var items = results();
    writeState(push);
    renderHead(items.length);
    renderActive();
    renderPanel();
    renderGrid(items);
  }

  function load() {
    loading();
    Roma.api.getProducts().then(function (list) {
      products = list.map(function (p) { return Roma.product(p.id) || p; });
      apply(false);
    }).catch(failed);
  }

  /* ================================================================== */
  /* Início                                                              */
  /* ================================================================== */
  Roma.page('catalogo', function () {
    els = {
      crumbs: Roma.$('[data-crumbs]'),
      eyebrow: Roma.$('[data-cat-eyebrow]'),
      title: Roma.$('[data-cat-title]'),
      chips: Roma.$('[data-cat-chips]'),
      count: Roma.$('[data-count]'),
      sort: Roma.$('[data-sort]'),
      grid: Roma.$('[data-grid]'),
      state: Roma.$('[data-state]'),
      active: Roma.$('[data-active]'),
      aside: Roma.$('[data-filters-aside]'),
      drawer: document.getElementById('filters-drawer'),
      drawerBody: Roma.$('[data-filters-drawer-body]'),
      filterBtn: Roma.$('[data-filters-open]'),
      badge: Roma.$('[data-filter-badge]'),
      apply: Roma.$('[data-filters-apply]'),
      q: Roma.$('#cat-q'),
      qClear: Roma.$('[data-cat-clear]'),
      search: Roma.$('[data-cat-search]'),
    };
    els.count.setAttribute('tabindex', '-1');
    state = readState();
    buildPanel();

    // painel na coluna (desktop) ou na gaveta (celular/tablet)
    var mq = window.matchMedia('(min-width: 1024px)');
    var place = function () {
      if (mq.matches) {
        if (els.drawer.open) Roma.dialog.close(els.drawer, { restoreFocus: false });
        els.aside.appendChild(panel);
      } else els.drawerBody.appendChild(panel);
    };
    place();
    if (mq.addEventListener) mq.addEventListener('change', place); else if (mq.addListener) mq.addListener(place);

    els.filterBtn.addEventListener('click', function () {
      if (mq.matches) { var first = Roma.$('input', panel); if (first) first.focus(); return; }
      Roma.dialog.open(els.drawer, { returnFocus: els.filterBtn, initialFocus: '#filters-title' });
    });
    els.apply.addEventListener('click', function () { Roma.dialog.close(els.drawer); });
    Roma.$('[data-filters-clear]', els.drawer).addEventListener('click', function () {
      state.cores = []; state.tamanhos = []; state.precos = []; state.disponivel = false;
      apply(true);
    });
    els.sort.addEventListener('change', function () { state.ordem = els.sort.value; apply(false); });
    els.search.addEventListener('submit', function (e) {
      e.preventDefault();
      state.q = els.q.value.trim().slice(0, 80);
      apply(true);
    });
    els.q.addEventListener('input', function () { els.qClear.hidden = !els.q.value; });
    els.qClear.addEventListener('click', function () { els.q.value = ''; state.q = ''; apply(true); els.q.focus(); });
    window.addEventListener('popstate', function () { state = readState(); apply(false); });

    load();
  });
})(window, document);
