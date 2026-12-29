/*!
 * Use Roma — favoritos
 *   Roma.favorites.list() / has(id) / toggle(id) / count() / sync(root)
 * Botões: <button data-fav-toggle="body-poa" aria-pressed="false">…</button>
 * Contadores: [data-fav-count]
 * Evento: Roma.on('favorites:change', e => e.detail = { id, active })
 */
(function (window, document) {
  'use strict';
  var Roma = (window.Roma = window.Roma || {});

  function read() {
    var list = Roma.store.get('favorites', []);
    return Array.isArray(list) ? list.filter(function (id) { return typeof id === 'string' && Roma.product(id); }) : [];
  }
  var ids = read();

  function persist() { Roma.store.set('favorites', ids); }

  function labelFor(id, active) {
    var p = Roma.product(id);
    var name = p ? p.name : 'peça';
    return active ? 'Remover ' + name + ' dos favoritos' : 'Adicionar ' + name + ' aos favoritos';
  }

  function paint(btn) {
    var id = btn.getAttribute('data-fav-toggle');
    var active = ids.indexOf(id) > -1;
    btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    btn.setAttribute('aria-label', labelFor(id, active));
    var text = btn.querySelector('[data-fav-text]');
    if (text) text.textContent = active ? 'Nos favoritos' : 'Favoritar';
  }

  function updateCounters() {
    var n = ids.length;
    Roma.$$('[data-fav-count]').forEach(function (el) { el.textContent = String(n); el.hidden = n === 0; });
    Roma.$$('[data-fav-link]').forEach(function (el) { el.setAttribute('aria-label', n ? 'Favoritos, ' + Roma.plural(n, 'peça', 'peças') : 'Favoritos'); });
  }

  var favorites = {
    list: function () { return ids.slice(); },
    has: function (id) { return ids.indexOf(id) > -1; },
    count: function () { return ids.length; },
    toggle: function (id) {
      if (!Roma.product(id)) return false;
      var i = ids.indexOf(id);
      var active = i < 0;
      if (active) ids.unshift(id); else ids.splice(i, 1);
      persist();
      Roma.$$('[data-fav-toggle]').forEach(function (b) { if (b.getAttribute('data-fav-toggle') === id) paint(b); });
      updateCounters();
      Roma.emit('favorites:change', { id: id, active: active });
      return active;
    },
    remove: function (id) { if (favorites.has(id)) favorites.toggle(id); },
    sync: function (root) { Roma.$$('[data-fav-toggle]', root || document).forEach(paint); updateCounters(); },
  };
  Roma.favorites = favorites;

  Roma.on('store:external', function (e) {
    if (e.detail.key === 'favorites') { ids = read(); favorites.sync(); }
  });

  Roma.ready(function () {
    favorites.sync();
    document.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-fav-toggle]');
      if (!btn) return;
      e.preventDefault();
      var id = btn.getAttribute('data-fav-toggle');
      var active = favorites.toggle(id);
      var p = Roma.product(id);
      Roma.announce((p ? p.name : 'Peça') + (active ? ' adicionada aos favoritos.' : ' removida dos favoritos.'));
      if (active && !Roma.reducedMotion()) {
        btn.classList.remove('is-popping');
        void btn.offsetWidth;
        btn.classList.add('is-popping');
      }
    });
  });
})(window, document);
