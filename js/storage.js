/*!
 * Use Roma — armazenamento resiliente
 * Ordem de tentativa: localStorage -> sessionStorage -> window.name -> memória.
 * - window.name sobrevive à navegação entre páginas na mesma aba, inclusive em
 *   file:// quando o navegador isola o localStorage por arquivo.
 * - Em memória o estado dura só até recarregar: o site avisa o visitante.
 * Guarda apenas dados de demonstração (sacola, favoritos, pedidos fictícios).
 */
(function (window) {
  'use strict';
  var Roma = (window.Roma = window.Roma || {});
  var PREFIX = 'ur:';
  var NAME_KEY = '__useRoma__';

  function usable(getArea) {
    try {
      var area = getArea();
      if (!area) return null;
      var k = PREFIX + '__teste';
      area.setItem(k, '1');
      area.removeItem(k);
      return area;
    } catch (e) {
      return null;
    }
  }

  // ---- backend window.name -------------------------------------------
  function readName() {
    try {
      var data = JSON.parse(window.name || '{}');
      return data && typeof data === 'object' && data[NAME_KEY] && typeof data[NAME_KEY] === 'object' ? data[NAME_KEY] : {};
    } catch (e) {
      return {};
    }
  }
  function writeName(obj) {
    try {
      var data = {};
      try { data = JSON.parse(window.name || '{}') || {}; } catch (e) { data = {}; }
      if (typeof data !== 'object') data = {};
      data[NAME_KEY] = obj;
      window.name = JSON.stringify(data);
      return true;
    } catch (e) {
      return false;
    }
  }
  var nameArea = {
    getItem: function (k) { var o = readName(); return Object.prototype.hasOwnProperty.call(o, k) ? o[k] : null; },
    setItem: function (k, v) { var o = readName(); o[k] = String(v); if (!writeName(o)) throw new Error('window.name indisponível'); },
    removeItem: function (k) { var o = readName(); delete o[k]; writeName(o); },
  };

  // ---- backend memória -------------------------------------------------
  var memory = {};
  var memArea = {
    getItem: function (k) { return Object.prototype.hasOwnProperty.call(memory, k) ? memory[k] : null; },
    setItem: function (k, v) { memory[k] = String(v); },
    removeItem: function (k) { delete memory[k]; },
  };

  var backend = 'memory';
  var area = usable(function () { return window.localStorage; });
  if (area) backend = 'localStorage';
  else if ((area = usable(function () { return window.sessionStorage; }))) backend = 'sessionStorage';
  else if ((area = usable(function () { return nameArea; }))) backend = 'window.name';
  else area = memArea;

  var sessionArea = usable(function () { return window.sessionStorage; }) || memArea;

  function make(store) {
    return {
      get: function (key, fallback) {
        try {
          var raw = store.getItem(PREFIX + key);
          return raw == null ? fallback : JSON.parse(raw);
        } catch (e) {
          return fallback;
        }
      },
      set: function (key, value) {
        try {
          store.setItem(PREFIX + key, JSON.stringify(value));
          return true;
        } catch (e) {
          // cota cheia ou bloqueio: mantém em memória para esta página
          memArea.setItem(PREFIX + key, JSON.stringify(value));
          return false;
        }
      },
      remove: function (key) {
        try { store.removeItem(PREFIX + key); } catch (e) { /* sem ação */ }
        memArea.removeItem(PREFIX + key);
      },
    };
  }

  Roma.store = make(area);
  Roma.store.backend = backend;
  Roma.store.persistent = backend !== 'memory';
  Roma.store.session = make(sessionArea);

  /** Remove todos os dados da demonstração (sacola, favoritos, pedidos...). */
  Roma.store.clearAll = function () {
    ['cart', 'favorites', 'orders', 'tracking', 'checkout', 'recent', 'viewed', 'profile', 'cep'].forEach(function (k) { Roma.store.remove(k); });
  };

  // Sincroniza abas abertas (só existe para localStorage).
  window.addEventListener('storage', function (e) {
    if (!e.key || e.key.indexOf(PREFIX) !== 0) return;
    if (Roma.emit) Roma.emit('store:external', { key: e.key.slice(PREFIX.length) });
  });

  // Aviso único quando não há persistência entre páginas.
  if (Roma.ready) {
    Roma.ready(function () {
      if (backend !== 'memory') return;
      var warned = Roma.store.session.get('storage-warned', false);
      if (warned) return;
      Roma.store.session.set('storage-warned', true);
      setTimeout(function () {
        if (Roma.toast) {
          Roma.toast('Seu navegador bloqueou o armazenamento local. A sacola e os favoritos ficam só nesta página.', { tone: 'info', timeout: 7000 });
        }
      }, 1200);
    });
  }
})(window);
