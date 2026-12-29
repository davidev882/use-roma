/*!
 * Use Roma — página de produto (produto.html?id=...&cor=...)
 * Galeria com trilho + miniaturas e zoom, seletor de cor/tamanho com estoque
 * real, quantidade, sacola com voo, frete por CEP (fictício), parcelas da loja,
 * guia de medidas sem medidas inventadas, barra fixa no celular e vitrines.
 */
(function (window, document) {
  'use strict';
  var Roma = window.Roma;
  var h = Roma.h;

  var p = null;          // produto
  var picker = null;     // seletor de variantes
  var gallery = null;    // controle da galeria
  var qty = 1;

  /* ================================================================== */
  /* Utilidades                                                          */
  /* ================================================================== */
  function runs(par) {
    return par.map(function (r) { return r.b ? h('strong', r.t) : r.t; });
  }
  function accordion(items) {
    return h('div.accordion.pdp__accordion', items.map(function (it) {
      var bid = it.id + '-botao';
      return h('div.accordion__item',
        h('h2.accordion__heading',
          h('button.accordion__trigger', { type: 'button', id: bid, attrs: { 'aria-expanded': it.open ? 'true' : 'false', 'aria-controls': it.id } }, it.title, Roma.icon('plus'))),
        h('div.accordion__panel' + (it.open ? '.is-open' : ''), { id: it.id, attrs: { role: 'region', 'aria-labelledby': bid } },
          h('div.accordion__inner', h('div.accordion__content', it.content)))
      );
    }));
  }
  function setMeta(name, content) {
    var m = document.querySelector('meta[name="' + name + '"]');
    if (m) m.setAttribute('content', content);
  }
  function plainDescription() {
    return (p.description || []).map(function (par) { return par.map(function (r) { return r.t; }).join(''); }).join(' ').replace(/\s+/g, ' ').trim();
  }

  /* ================================================================== */
  /* Galeria                                                             */
  /* ================================================================== */
  function buildGallery() {
    var n = p.images.length;
    var current = 0;
    var track = h('div.gallery__track', { attrs: { tabindex: '-1' } });
    var slides = p.images.map(function (img, i) {
      var slide = h('button.gallery__slide', {
        type: 'button',
        attrs: { 'aria-label': 'Ampliar foto ' + (i + 1) + ' de ' + n },
        on: { click: function () { openZoom(i, slide); } },
      }, Roma.picture(img, {
        sizes: '(min-width: 1024px) 50vw, 100vw',
        alt: img.alt || p.name,
        loading: i === 0 ? 'eager' : 'lazy',
        fetchpriority: i === 0 ? 'high' : null,
        fallbackWidth: 1200,
      }));
      track.appendChild(slide);
      return slide;
    });
    var counter = h('p.gallery__counter', { attrs: { 'aria-hidden': 'true' } }, '1 / ' + n);
    var live = h('p.u-sr-only', { attrs: { 'aria-live': 'polite' } });
    var dots = h('div.gallery__dots', { attrs: { 'aria-hidden': 'true' } }, p.images.map(function (_, i) { return h('span.gallery__dot' + (i === 0 ? '.is-active' : '')); }));
    var thumbs = h('ul.gallery__thumbs', { attrs: { role: 'list', 'aria-label': 'Miniaturas' } }, p.images.map(function (img, i) {
      return h('li', h('button.gallery__thumb', {
        type: 'button',
        attrs: { 'aria-label': 'Ver foto ' + (i + 1) + ' de ' + n, 'aria-current': i === 0 ? 'true' : 'false' },
        on: { click: function () { goTo(i); } },
      }, Roma.picture(img, { sizes: '88px', alt: '', fallbackWidth: 400 })));
    }));
    var prev = h('button.gallery__nav.gallery__nav--prev', { type: 'button', attrs: { 'aria-label': 'Foto anterior' }, on: { click: function () { goTo(current - 1); } } }, Roma.icon('arrow-left'));
    var next = h('button.gallery__nav.gallery__nav--next', { type: 'button', attrs: { 'aria-label': 'Próxima foto' }, on: { click: function () { goTo(current + 1); } } }, Roma.icon('arrow-right'));
    var note = h('p.gallery__note', { attrs: { 'aria-live': 'polite' } });

    function paint(i) {
      current = i;
      counter.textContent = (i + 1) + ' / ' + n;
      Roma.$$('.gallery__dot', dots).forEach(function (d, j) { d.classList.toggle('is-active', j === i); });
      Roma.$$('.gallery__thumb', thumbs).forEach(function (t, j) { t.setAttribute('aria-current', j === i ? 'true' : 'false'); });
      prev.disabled = i <= 0;
      next.disabled = i >= n - 1;
    }
    function goTo(i, announce) {
      i = Roma.clamp(i, 0, n - 1);
      var s = slides[i];
      var left = s.offsetLeft - track.offsetLeft - (track.clientWidth - s.offsetWidth) / 2;
      track.scrollTo({ left: Math.max(0, left), behavior: Roma.reducedMotion() ? 'auto' : 'smooth' });
      paint(i);
      if (announce !== false) live.textContent = 'Foto ' + (i + 1) + ' de ' + n;
    }
    track.addEventListener('scroll', Roma.raf(function () {
      // foto mais próxima do centro do trilho
      var center = track.scrollLeft + track.clientWidth / 2;
      var best = 0, dist = Infinity;
      slides.forEach(function (s, j) {
        var d = Math.abs(s.offsetLeft - track.offsetLeft + s.offsetWidth / 2 - center);
        if (d < dist) { dist = d; best = j; }
      });
      if (best !== current) paint(best);
    }), { passive: true });
    track.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { e.preventDefault(); goTo(current + 1); slides[current].focus({ preventScroll: true }); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); goTo(current - 1); slides[current].focus({ preventScroll: true }); }
    });
    paint(0);

    var el = h('div.gallery', { attrs: { role: 'region', 'aria-label': 'Fotos de ' + p.name } },
      h('div.gallery__viewport', { attrs: { 'data-reveal': 'mask' } }, track, n > 1 ? prev : null, n > 1 ? next : null, n > 1 ? counter : null,
        h('span.gallery__zoom', { attrs: { 'aria-hidden': 'true' } }, Roma.icon('zoom'))),
      n > 1 ? dots : null,
      n > 1 ? thumbs : null,
      note,
      live
    );
    return {
      el: el,
      goTo: goTo,
      current: function () { return current; },
      currentImg: function () { return Roma.$('img', slides[current]); },
      setNote: function (text) { note.textContent = text || ''; },
    };
  }

  /* ================================================================== */
  /* Zoom                                                                */
  /* ================================================================== */
  var zoomState = { i: 0, zoomed: false, ox: 50, oy: 50 };
  function openZoom(i, trigger) {
    var dlg = document.getElementById('zoom');
    if (!dlg) return;
    zoomState.i = i;
    renderZoom();
    Roma.dialog.open(dlg, { returnFocus: trigger, initialFocus: '[data-zoom-toggle]' });
  }
  function renderZoom() {
    var dlg = document.getElementById('zoom');
    var stage = Roma.$('[data-zoom-stage]', dlg);
    var n = p.images.length;
    zoomState.zoomed = false;
    stage.classList.remove('is-zoomed');
    Roma.clear(stage);
    var pic = Roma.picture(p.images[zoomState.i], { sizes: '200vw', alt: p.images[zoomState.i].alt || p.name, loading: 'eager', className: 'zoom__pic' });
    stage.appendChild(pic);
    Roma.$('[data-zoom-count]', dlg).textContent = 'Foto ' + (zoomState.i + 1) + ' de ' + n;
    Roma.$('[data-zoom-prev]', dlg).disabled = zoomState.i <= 0;
    Roma.$('[data-zoom-next]', dlg).disabled = zoomState.i >= n - 1;
    syncZoom();
  }
  function syncZoom() {
    var dlg = document.getElementById('zoom');
    var stage = Roma.$('[data-zoom-stage]', dlg);
    var pic = Roma.$('.zoom__pic', stage);
    var toggle = Roma.$('[data-zoom-toggle]', dlg);
    stage.classList.toggle('is-zoomed', zoomState.zoomed);
    if (pic) {
      pic.style.transformOrigin = zoomState.ox + '% ' + zoomState.oy + '%';
      pic.style.transform = zoomState.zoomed ? 'scale(2.2)' : 'scale(1)';
    }
    toggle.setAttribute('aria-pressed', zoomState.zoomed ? 'true' : 'false');
    toggle.lastChild.textContent = zoomState.zoomed ? 'Reduzir' : 'Ampliar';
  }
  function initZoom() {
    var dlg = document.getElementById('zoom');
    if (!dlg) return;
    var stage = Roma.$('[data-zoom-stage]', dlg);
    var drag = null;
    function originFrom(e) {
      var pic = Roma.$('.zoom__pic', stage);
      var r = (pic || stage).getBoundingClientRect();
      return { x: Roma.clamp((e.clientX - r.left) / r.width * 100, 0, 100), y: Roma.clamp((e.clientY - r.top) / r.height * 100, 0, 100) };
    }
    stage.addEventListener('pointerdown', function (e) {
      drag = { x: e.clientX, y: e.clientY, ox: zoomState.ox, oy: zoomState.oy, moved: false, type: e.pointerType };
      if (zoomState.zoomed && e.pointerType !== 'mouse') stage.setPointerCapture(e.pointerId);
    });
    stage.addEventListener('pointermove', function (e) {
      if (!zoomState.zoomed) return;
      if (e.pointerType === 'mouse') {
        var o = originFrom(e);
        zoomState.ox = o.x; zoomState.oy = o.y;
        syncZoom();
        return;
      }
      if (!drag) return;
      var r = stage.getBoundingClientRect();
      var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (Math.abs(dx) + Math.abs(dy) > 6) drag.moved = true;
      stage.classList.add('is-dragging');
      zoomState.ox = Roma.clamp(drag.ox - dx / r.width * 100, 0, 100);
      zoomState.oy = Roma.clamp(drag.oy - dy / r.height * 100, 0, 100);
      syncZoom();
    });
    var end = function (e) {
      stage.classList.remove('is-dragging');
      if (drag && !drag.moved && e.type === 'pointerup') {
        var o = originFrom(e);
        if (!zoomState.zoomed) { zoomState.ox = o.x; zoomState.oy = o.y; }
        zoomState.zoomed = !zoomState.zoomed;
        syncZoom();
      }
      drag = null;
    };
    stage.addEventListener('pointerup', end);
    stage.addEventListener('pointercancel', end);
    Roma.$('[data-zoom-toggle]', dlg).addEventListener('click', function () {
      if (!zoomState.zoomed) { zoomState.ox = 50; zoomState.oy = 40; }
      zoomState.zoomed = !zoomState.zoomed;
      syncZoom();
    });
    Roma.$('[data-zoom-prev]', dlg).addEventListener('click', function () { if (zoomState.i > 0) { zoomState.i--; renderZoom(); gallery.goTo(zoomState.i, false); } });
    Roma.$('[data-zoom-next]', dlg).addEventListener('click', function () { if (zoomState.i < p.images.length - 1) { zoomState.i++; renderZoom(); gallery.goTo(zoomState.i, false); } });
    dlg.addEventListener('keydown', function (e) {
      if (e.target.closest('button') && (e.key === 'Enter' || e.key === ' ')) return;
      if (zoomState.zoomed && /^Arrow/.test(e.key)) {
        e.preventDefault();
        if (e.key === 'ArrowLeft') zoomState.ox = Roma.clamp(zoomState.ox - 10, 0, 100);
        if (e.key === 'ArrowRight') zoomState.ox = Roma.clamp(zoomState.ox + 10, 0, 100);
        if (e.key === 'ArrowUp') zoomState.oy = Roma.clamp(zoomState.oy - 10, 0, 100);
        if (e.key === 'ArrowDown') zoomState.oy = Roma.clamp(zoomState.oy + 10, 0, 100);
        syncZoom();
      } else if (e.key === 'ArrowLeft') Roma.$('[data-zoom-prev]', dlg).click();
      else if (e.key === 'ArrowRight') Roma.$('[data-zoom-next]', dlg).click();
    });
  }

  /* ================================================================== */
  /* Parcelas                                                            */
  /* ================================================================== */
  function openInstallments(trigger) {
    var dlg = document.getElementById('installments');
    var body = Roma.$('[data-installments-body]', dlg);
    Roma.clear(body);
    var opts = (p.installments && p.installments.options) || [];
    body.appendChild(h('table.table.inst-table',
      h('caption.u-sr-only', 'Parcelamento de ' + p.name),
      h('thead', h('tr', h('th', { attrs: { scope: 'col' } }, 'Parcelas'), h('th', { attrs: { scope: 'col' } }, 'Valor'), h('th', { attrs: { scope: 'col' } }, 'Total'))),
      h('tbody', opts.map(function (o) {
        return h('tr',
          h('th', { attrs: { scope: 'row' } }, o.n + 'x', h('span.inst-table__tag', o.n === 1 ? ' à vista' : (o.interestFree ? ' sem juros' : ' com juros'))),
          h('td', Roma.money(o.value)),
          h('td', Roma.money(o.total)));
      }))
    ));
    var methods = (Roma.config.payments && Roma.config.payments.methods) || [];
    body.appendChild(h('p.field__hint.inst-note', 'Valores informados pela loja (' + ((p.installments && p.installments.gateway) || 'meio de pagamento') + '). Confirme as condições na etapa de pagamento.'));
    if (methods.length) body.appendChild(h('div.inst-methods', h('p.label', 'Formas de pagamento'), h('ul.site-footer__pay.inst-methods__list', { attrs: { role: 'list' } }, methods.map(function (m) { return h('li', m); }))));
    Roma.dialog.open(dlg, { returnFocus: trigger, initialFocus: '#installments-title' });
  }

  /* ================================================================== */
  /* Quantidade                                                          */
  /* ================================================================== */
  function qtyControl() {
    var input = h('input.stepper__input', { type: 'number', id: 'pdp-qtd', value: 1, min: 1, max: 10, attrs: { inputmode: 'numeric', 'aria-label': 'Quantidade' } });
    var dec = h('button.stepper__btn', { type: 'button', attrs: { 'aria-label': 'Diminuir quantidade' } }, Roma.icon('minus'));
    var inc = h('button.stepper__btn', { type: 'button', attrs: { 'aria-label': 'Aumentar quantidade' } }, Roma.icon('plus'));
    var max = 10;
    function set(v, announce) {
      var n = Roma.clamp(parseInt(v, 10) || 1, 1, Math.max(1, max));
      if (announce && (parseInt(v, 10) || 1) > max) Roma.announce('Quantidade máxima disponível: ' + max + '.', 'assertive');
      qty = n;
      input.value = n;
      input.max = Math.max(1, max);
      dec.disabled = n <= 1;
      inc.disabled = n >= max;
    }
    dec.addEventListener('click', function () { set(qty - 1); });
    inc.addEventListener('click', function () { set(qty + 1, true); });
    input.addEventListener('change', function () { set(input.value, true); });
    set(1);
    return {
      el: h('div.stepper', { attrs: { role: 'group', 'aria-label': 'Quantidade' } }, dec, input, inc),
      setMax: function (m) { max = Math.max(1, m || 1); set(qty); },
    };
  }

  /* ================================================================== */
  /* Montagem                                                            */
  /* ================================================================== */
  function render() {
    var root = Roma.$('[data-pdp-root]');
    var cat = Roma.category(p.category);
    var available = Roma.productAvailable(p);
    var params = Roma.params();

    // título, descrição e dados estruturados
    document.title = p.name + ' — Use Roma';
    setMeta('description', (plainDescription() || p.name).slice(0, 155));
    var ld = h('script', { type: 'application/ld+json' });
    ld.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: p.name,
      sku: p.id,
      image: p.images.map(function (img) { return Roma.imageSrc(img, 1200); }),
      description: plainDescription(),
      brand: { '@type': 'Brand', name: 'Use Roma' },
      offers: { '@type': 'Offer', priceCurrency: 'BRL', price: (p.price / 100).toFixed(2), availability: available ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock' },
    });
    document.head.appendChild(ld);

    // migalhas
    var crumbs = Roma.$('[data-pdp-crumbs]');
    if (cat) crumbs.appendChild(h('li', h('a', { href: Roma.url('catalogo.html', { categoria: cat.id }) }, cat.name)));
    crumbs.appendChild(h('li', h('span', { attrs: { 'aria-current': 'page' } }, p.name)));

    gallery = buildGallery();

    // seletor de variantes (+ guia de medidas no tamanho)
    var hasSize = p.options.some(function (o) { return o.key === 'tamanho'; });
    var guideBtn = hasSize ? h('button.link.pdp__guide', { type: 'button', attrs: { 'aria-haspopup': 'dialog' } }, Roma.icon('ruler'), 'Guia de medidas') : null;
    var initial = params.get('variante') || (params.get('cor') ? { cor: params.get('cor') } : null);
    var stockMsg = h('p.pdp__stock', { attrs: { 'aria-live': 'polite' } });
    var err = h('p.field__error', { attrs: { role: 'alert' } });
    var qc = qtyControl();
    var addLabel = h('span', available ? 'Adicionar à sacola' : 'Esgotado');
    var addBtn = h('button.btn.btn--primary.btn--lg.pdp__add', { type: 'button', disabled: !available }, Roma.icon('bag-plus'), addLabel);

    function onVariant(st) {
      err.textContent = '';
      var v = st.variant;
      var max = v ? Roma.variantMax(v) : 10;
      qc.setMax(max);
      var low = v && v.stock != null && v.stock > 0 && v.stock <= ((Roma.config.demo && Roma.config.demo.lowStockThreshold) || 2);
      stockMsg.textContent = v && max <= 0 ? 'Esta combinação está esgotada.' : (low ? (v.stock === 1 ? 'Última unidade nesta combinação.' : 'Restam ' + v.stock + ' unidades nesta combinação.') : '');
      var color = st.selection.cor;
      if (color && (st.key === 'cor' || !st.key)) {
        var info = Roma.ui.colorPhoto(p, color);
        if (info.own) { gallery.goTo(info.index, false); gallery.setNote(''); }
        else gallery.setNote('Ainda sem foto da cor ' + color + (info.shownColor ? '. As fotos mostram a cor ' + info.shownColor + '.' : '.'));
        if (st.user) history.replaceState(null, '', Roma.url('produto.html', { id: p.id, cor: color }));
      }
      updateBar();
    }
    picker = Roma.ui.variantPicker(p, { idPrefix: 'pdp', initial: initial, extras: hasSize ? { tamanho: guideBtn } : null, onChange: onVariant });

    function add() {
      if (!picker.validate()) return;
      var v = picker.getVariant();
      if (!v || Roma.variantMax(v) <= 0) { err.textContent = 'Essa combinação está esgotada. Escolha outra opção.'; return; }
      Roma.ui.addToCart(p.id, v.id, qty, { sourceImg: gallery.currentImg(), returnFocus: addBtn });
    }
    addBtn.addEventListener('click', add);

    var waText = 'Olá! Tenho uma dúvida sobre a peça ' + p.name + '.';
    var wa = Roma.whatsappUrl(waText);
    if (guideBtn) guideBtn.addEventListener('click', function () {
      var g = document.getElementById('size-guide');
      var link = Roma.$('[data-guide-wa]', g);
      var url = Roma.whatsappUrl('Olá! Quero ajuda com o tamanho da peça ' + p.name + '.');
      if (link && url) link.setAttribute('href', url);
      Roma.dialog.open(g, { returnFocus: guideBtn, initialFocus: '#size-guide-title' });
    });

    // preço e parcelas
    var bi = Roma.bestInstallment(p);
    var instBtn = bi ? h('button.link.pdp__inst-btn', { type: 'button', attrs: { 'aria-haspopup': 'dialog' } }, 'Ver parcelas') : null;
    if (instBtn) instBtn.addEventListener('click', function () { openInstallments(instBtn); });
    var priceRow = h('div.pdp__price-row',
      h('div.pdp__prices',
        p.compareAt && p.compareAt > p.price ? h('s.pdp__compare', h('span.u-sr-only', 'De '), Roma.money(p.compareAt)) : null,
        h('p.pdp__price.price', h('span.u-sr-only', 'Preço: '), Roma.money(p.price)),
        bi ? h('p.pdp__inst', 'ou ' + bi.n + 'x de ' + Roma.money(bi.value) + (bi.interestFree ? ' sem juros' : ' com juros') + ' no cartão · ', instBtn) : h('p.pdp__inst', 'Pix ou cartão de crédito')
      ),
      h('div.pdp__actions',
        h('button.icon-btn.pdp__icon', { type: 'button', dataset: { favToggle: p.id }, attrs: { 'aria-pressed': 'false', 'aria-label': 'Adicionar ' + p.name + ' aos favoritos' } }, Roma.icon('heart')),
        h('button.icon-btn.pdp__icon', { type: 'button', attrs: { 'aria-label': 'Compartilhar esta peça' }, on: { click: share } }, Roma.icon('share'))
      )
    );

    var shipping = Roma.ui.shippingCalculator({
      idPrefix: 'pdp-frete',
      snapshot: function () {
        var v = picker.getVariant() || p.variants[0];
        return { lines: [{ productId: p.id, variantId: v.id, qty: qty, weightKg: p.weightKg || 0.3 }] };
      },
    });

    var details = [];
    if (p.material) details.push(h('p', h('strong', 'Material: '), p.material));
    if (p.highlights && p.highlights.length) details.push(h('ul.pdp__list', { attrs: { role: 'list' } }, p.highlights.map(function (x) { return h('li', x); })));
    var acc = [];
    if (p.description && p.description.length) acc.push({ id: 'pdp-descricao', title: 'Descrição', open: true, content: p.description.map(function (par) { return h('p', runs(par)); }) });
    if (details.length) acc.push({ id: 'pdp-detalhes', title: 'Composição e detalhes', content: details });
    acc.push({ id: 'pdp-envio', title: 'Envio e trocas', content: [
      h('p', 'O frete e o prazo são calculados pelo CEP antes de finalizar a compra.'),
      h('p', 'A política de trocas oficial da loja está em preparação. ', h('a.link', { href: 'politicas.html#trocas' }, 'Ver políticas da loja')),
    ] });

    var info = h('div.pdp__info', { attrs: { 'data-reveal-group': '' } },
      h('div.pdp__head', { attrs: { 'data-reveal': '' } },
        cat ? h('a.eyebrow.pdp__cat', { href: Roma.url('catalogo.html', { categoria: cat.id }) }, cat.name) : null,
        h('h1.pdp__title', p.name),
        priceRow
      ),
      h('div.pdp__buy', { attrs: { 'data-reveal': '' } },
        picker.el,
        stockMsg,
        h('div.pdp__cta', qc.el, addBtn),
        err,
        wa ? h('a.link-arrow.pdp__wa', { href: wa, target: '_blank', rel: 'noopener' }, Roma.icon('whatsapp'), available ? 'Tirar dúvida no WhatsApp' : 'Esgotada — falar no WhatsApp', h('span.u-sr-only', ' (abre em nova aba)')) : null,
        Roma.isDemo() ? h('p.drawer__demo', Roma.icon('info'), 'Demonstração: estoque copiado da loja; nenhuma compra é processada.') : null
      ),
      h('div.pdp__ship', { attrs: { 'data-reveal': '' } }, shipping.el),
      h('ul.benefits.benefits--inline.pdp__perks', { attrs: { role: 'list', 'data-reveal': '' } },
        perk('pix', 'Pix e cartão de crédito'), perk('truck', 'Frete calculado pelo CEP'), perk('whatsapp', 'Atendimento pelo WhatsApp')),
      h('div', { attrs: { 'data-reveal': '' } }, accordion(acc))
    );

    Roma.clear(root);
    root.removeAttribute('aria-busy');
    root.appendChild(gallery.el);
    root.appendChild(info);
    if (Roma.favorites) Roma.favorites.sync(root);
    // aplica a seleção inicial (foto/estoque)
    onVariant({ selection: picker.selection(), variant: picker.getVariant(), key: null });

    initBar(addBtn, function () {
      if (!picker.isComplete()) {
        picker.el.scrollIntoView({ behavior: Roma.reducedMotion() ? 'auto' : 'smooth', block: 'center' });
        setTimeout(function () { picker.validate(); }, 350);
        return;
      }
      add();
    });
  }

  function perk(icon, title) {
    return h('li.benefit', h('span.benefit__icon', { attrs: { 'aria-hidden': 'true' } }, Roma.icon(icon)), h('span.benefit__title', title));
  }

  function share() {
    var url = window.location.href;
    if (navigator.share) {
      navigator.share({ title: p.name + ' — Use Roma', url: url }).catch(function () {});
      return;
    }
    var done = function () { Roma.toast('Link da peça copiado.', { tone: 'success' }); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(done, fallback);
    else fallback();
    function fallback() {
      var ta = h('textarea', { value: url, readOnly: true, style: { position: 'fixed', opacity: '0' } });
      document.body.appendChild(ta);
      ta.select();
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      ta.remove();
      if (ok) done(); else Roma.toast('Não foi possível copiar o link.', { tone: 'error' });
    }
  }

  /* ================================================================== */
  /* Barra fixa (celular/tablet)                                         */
  /* ================================================================== */
  var bar = null;
  function updateBar() {
    if (!bar || !p) return;
    var v = picker && picker.getVariant();
    Roma.$('[data-bar-name]', bar).textContent = p.name + (v && Roma.variantLabel(p, v) ? ' · ' + Roma.variantLabel(p, v) : '');
    Roma.$('[data-bar-price]', bar).textContent = Roma.money(v ? v.price : p.price);
  }
  function initBar(mainBtn, onAdd) {
    bar = Roma.$('[data-pdp-bar]');
    if (!bar) return;
    var btn = Roma.$('[data-bar-add]', bar);
    if (!Roma.productAvailable(p)) { btn.disabled = true; btn.lastChild.textContent = 'Esgotado'; }
    btn.addEventListener('click', onAdd);
    bar.hidden = false;
    updateBar();
    var mq = window.matchMedia('(max-width: 1023.98px)');
    var visible = false;
    function set(v) {
      v = v && mq.matches;
      if (v === visible) return;
      visible = v;
      bar.classList.toggle('is-visible', v);
      bar.setAttribute('aria-hidden', v ? 'false' : 'true');
      btn.tabIndex = v ? 0 : -1;
      document.documentElement.style.setProperty('--bottom-offset', v ? bar.offsetHeight + 'px' : '0px');
    }
    set(false);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        var en = entries[0];
        set(!en.isIntersecting && en.boundingClientRect.top < 0);
      }).observe(mainBtn);
    }
    var onMq = function () { set(false); };
    if (mq.addEventListener) mq.addEventListener('change', onMq);
  }

  /* ================================================================== */
  /* Vitrines                                                            */
  /* ================================================================== */
  function renderRelated() {
    var sec = Roma.$('[data-related]');
    var track = Roma.$('[data-related-track]');
    if (!sec || !track) return;
    var same = Roma.catalog.products.filter(function (x) { return x.id !== p.id && x.category === p.category; });
    var others = Roma.catalog.products.filter(function (x) { return x.id !== p.id && x.category !== p.category; });
    var list = same.concat(others).slice(0, 8);
    if (!list.length) return;
    list.forEach(function (x) { track.appendChild(Roma.ui.productCard(x)); });
    sec.hidden = false;
    Roma.ui.initScrollers(sec);
    Roma.ui.refreshScrollers(sec);
  }
  function renderViewed() {
    var seen = Roma.store.get('viewed', []);
    seen = (Array.isArray(seen) ? seen : []).filter(function (id) { return id !== p.id && Roma.product(id); });
    Roma.store.set('viewed', [p.id].concat(seen).slice(0, 12));
    var sec = Roma.$('[data-viewed]');
    var grid = Roma.$('[data-viewed-grid]');
    if (!sec || !grid || !seen.length) return;
    seen.slice(0, 4).forEach(function (id) {
      var li = Roma.ui.productCard(Roma.product(id));
      li.setAttribute('data-reveal', '');
      grid.appendChild(li);
    });
    sec.hidden = false;
  }

  function notFound() {
    var root = Roma.$('[data-pdp-root]');
    root.removeAttribute('aria-busy');
    Roma.clear(root);
    document.title = 'Peça não encontrada — Use Roma';
    var sugg = Roma.catalog.products.filter(Roma.productAvailable).slice(0, 4);
    root.classList.add('pdp__layout--empty');
    root.appendChild(h('div.empty',
      h('div.empty__mark', { attrs: { 'aria-hidden': 'true' } }, Roma.icon('search')),
      h('h1.empty__title', 'Peça não encontrada'),
      h('p.empty__text', 'Ela pode ter saído do catálogo ou o link está incompleto. Veja outras peças da coleção.'),
      h('a.btn.btn--primary', { href: 'catalogo.html' }, 'Ver coleção')
    ));
    if (sugg.length) {
      root.appendChild(h('section.pdp__suggest', { attrs: { 'aria-labelledby': 'pdp-sug' } },
        h('h2.section-head__title', { id: 'pdp-sug' }, 'Sugestões'),
        h('ul.product-grid', { attrs: { role: 'list' } }, sugg.map(function (x) { return Roma.ui.productCard(x); }))));
    }
    if (Roma.motion) Roma.motion.refresh(root);
  }

  Roma.page('produto', function () {
    initZoom();
    var id = Roma.params().get('id');
    Roma.api.getProduct(id).then(function (prod) {
      // usa o objeto do catálogo local (mesma referência usada pela sacola)
      p = Roma.product(prod.id) || prod;
      render();
      renderRelated();
      renderViewed();
      if (Roma.motion) Roma.motion.refresh(document);
    }).catch(function () { notFound(); });
  });
})(window, document);
