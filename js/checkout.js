/*!
 * Use Roma — checkout de DEMONSTRAÇÃO (checkout.html)
 * Etapas: 1 Contato · 2 Entrega · 3 Pagamento · 4 Revisão -> pedido fictício.
 * Não pede CPF, telefone, cartão nem gera QR Code. Contato e endereço ficam
 * só na memória da página; no navegador guardamos apenas etapa, frete e método.
 */
(function (window, document) {
  'use strict';
  var Roma = window.Roma;
  var h = Roma.h;

  var STEPS = [
    { key: 'contato', label: 'Contato' },
    { key: 'entrega', label: 'Entrega' },
    { key: 'pagamento', label: 'Pagamento' },
    { key: 'revisao', label: 'Revisão' },
  ];
  var UFS = ['AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS', 'MG', 'PA', 'PB', 'PR', 'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO'];
  var EXAMPLE = {
    contact: { name: 'Cliente Demonstração', email: 'cliente@exemplo.com' },
    address: { cep: '30130-100', rua: 'Rua de Exemplo', numero: '100', complemento: 'Apto 1', bairro: 'Centro', cidade: 'Belo Horizonte', uf: 'MG' },
  };

  var saved = Roma.store.get('checkout', {}) || {};
  var data = {
    step: Roma.clamp(parseInt(saved.step, 10) || 0, 0, 3),
    contact: { name: '', email: '' },
    address: { cep: '', rua: '', numero: '', complemento: '', bairro: '', cidade: '', uf: '' },
    payment: saved.payment === 'pix' || saved.payment === 'cartao' ? saved.payment : '',
  };
  var root, mainEl, asideEl, stepsEl, stepRoot;

  function persist() { Roma.store.set('checkout', { step: data.step, payment: data.payment }); }

  /* ================================================================== */
  /* Campos                                                              */
  /* ================================================================== */
  function field(id, label, opts) {
    opts = opts || {};
    var err = h('p.field__error', { id: id + '-erro' });
    var input = opts.options
      ? h('select.select', { id: id, name: id, required: !opts.optional, attrs: { 'aria-describedby': id + '-erro' } },
          h('option', { value: '' }, 'Selecione'), opts.options.map(function (o) { return h('option', { value: o }, o); }))
      : h('input.input', {
          id: id, name: id, type: opts.type || 'text', required: !opts.optional, placeholder: opts.placeholder || '',
          autocomplete: opts.autocomplete || 'off', maxLength: opts.max || 120,
          attrs: { 'aria-describedby': id + '-erro', inputmode: opts.inputmode || null },
        });
    if (opts.value) input.value = opts.value;
    var wrap = h('div.field' + (opts.cls ? '.' + opts.cls : ''),
      h('label.label', { htmlFor: id }, label, opts.optional ? h('span.label__opt', ' (opcional)') : null), input, err);
    input.addEventListener('input', function () { if (input.getAttribute('aria-invalid') === 'true') { input.removeAttribute('aria-invalid'); err.textContent = ''; } });
    return { wrap: wrap, input: input, err: err, label: label };
  }
  function setError(f, msg) {
    f.input.setAttribute('aria-invalid', 'true');
    f.err.textContent = msg;
  }
  function errorSummary(list) {
    var box = h('div.notice.notice--error.co-errors', { attrs: { role: 'alert', tabindex: '-1' } }, Roma.icon('alert'),
      h('div', h('span.notice__title', list.length === 1 ? 'Confira 1 campo' : 'Confira ' + list.length + ' campos'),
        h('ul.co-errors__list', { attrs: { role: 'list' } }, list.map(function (f) {
          return h('li', h('a.link', { href: '#' + f.input.id, on: { click: function (e) { e.preventDefault(); f.input.focus(); } } }, f.label + ': ' + f.err.textContent));
        }))));
    return box;
  }

  /* ================================================================== */
  /* Etapas                                                              */
  /* ================================================================== */
  function renderSteps() {
    Roma.clear(stepsEl);
    STEPS.forEach(function (s, i) {
      var state = i < data.step ? 'is-done' : (i === data.step ? 'is-current' : '');
      var inner = i < data.step
        ? h('button.co-steps__btn', { type: 'button', attrs: { 'aria-label': 'Voltar para ' + s.label + ' (concluída)' }, on: { click: function () { go(i); } } }, s.label)
        : h('span', s.label);
      stepsEl.appendChild(h('li.steps__item' + (state ? '.' + state : ''), { attrs: { 'aria-current': i === data.step ? 'step' : null } }, inner));
    });
  }

  /**
   * Etapa = cabeçalho + erros + (conteúdo fora do formulário, ex.: calculadora
   * de frete, que é um <form> próprio) + formulário com campos e ações.
   */
  function stepShell(title, intro, body, actions, before) {
    var heading = h('h2.co-step__title', { attrs: { tabindex: '-1' } }, title);
    var errBox = h('div.co-step__errors');
    var form = h('form.co-step__form', { attrs: { novalidate: '', 'aria-label': title } }, body, h('div.co-step__actions', actions));
    var wrap = h('section.co-step',
      h('div.co-step__head', h('p.co-step__num', 'Etapa ' + (data.step + 1) + ' de 4'), heading, intro ? h('p.co-step__intro', intro) : null),
      errBox, before || null, form);
    return { el: wrap, form: form, heading: heading, errBox: errBox };
  }
  function backBtn() {
    if (data.step === 0) return h('a.btn.btn--ghost', { href: 'carrinho.html' }, Roma.icon('arrow-left'), 'Voltar à sacola');
    return h('button.btn.btn--ghost', { type: 'button', on: { click: function () { go(data.step - 1); } } }, Roma.icon('arrow-left'), 'Voltar');
  }

  function stepContato() {
    var name = field('co-nome', 'Nome', { placeholder: 'Ex.: Maria Teste', value: data.contact.name, max: 80 });
    var email = field('co-email', 'E-mail', { type: 'email', placeholder: 'teste@exemplo.com', inputmode: 'email', value: data.contact.email, max: 120 });
    var fill = h('button.btn.btn--sm.btn--lilac', { type: 'button' }, Roma.icon('sparkle'), 'Preencher com dados de exemplo');
    fill.addEventListener('click', function () {
      data.contact = Object.assign({}, EXAMPLE.contact);
      data.address = Object.assign({}, EXAMPLE.address);
      name.input.value = data.contact.name;
      email.input.value = data.contact.email;
      Roma.announce('Dados de exemplo preenchidos.');
    });
    var s = stepShell('Contato', 'Use dados fictícios: esta é uma demonstração e nada é enviado.',
      h('div.co-grid', h('div.co-fill', fill), name.wrap, email.wrap),
      [backBtn(), h('button.btn.btn--primary', { type: 'submit' }, 'Continuar', Roma.icon('arrow-right'))]);
    s.form.addEventListener('submit', function (e) {
      e.preventDefault();
      var bad = [];
      data.contact.name = name.input.value.trim();
      data.contact.email = email.input.value.trim();
      if (data.contact.name.length < 2) { setError(name, 'Digite um nome (pode ser fictício).'); bad.push(name); }
      if (!Roma.validEmail(data.contact.email)) { setError(email, 'Digite um e-mail válido, como teste@exemplo.com.'); bad.push(email); }
      if (bad.length) return showErrors(s, bad);
      go(1);
    });
    return s;
  }

  function stepEntrega() {
    var a = data.address;
    var sel = Roma.cart.shipping();
    var calc = Roma.ui.shippingCalculator({
      idPrefix: 'co-frete',
      label: 'CEP de entrega',
      cep: a.cep || (sel && sel.cep) || '',
      selectable: true,
      selectedId: function () { var s2 = Roma.cart.shipping(); return s2 && s2.option ? s2.option.id : null; },
      autoRun: true,
      snapshot: function () { return Roma.cart.snapshot(); },
      onQuote: function (q) {
        a.cep = q.cep;
        if (!uf.input.value && q.uf && q.uf.length === 2) uf.input.value = q.uf;
      },
      onSelect: function (q, o) { Roma.cart.setShipping(q, o); shipErr.textContent = ''; },
    });
    var rua = field('co-rua', 'Rua', { value: a.rua, placeholder: 'Rua de Exemplo', cls: 'co-span2' });
    var numero = field('co-numero', 'Número', { value: a.numero, inputmode: 'numeric', max: 10 });
    var comp = field('co-complemento', 'Complemento', { value: a.complemento, optional: true });
    var bairro = field('co-bairro', 'Bairro', { value: a.bairro });
    var cidade = field('co-cidade', 'Cidade', { value: a.cidade });
    var uf = field('co-uf', 'Estado', { options: UFS, value: a.uf });
    var shipErr = h('p.field__error', { id: 'co-frete-escolha' });
    var s = stepShell('Entrega', 'Endereço fictício para simular o frete. Valores e prazos da demonstração não são reais.',
      h('div.co-grid', rua.wrap, numero.wrap, comp.wrap, bairro.wrap, cidade.wrap, uf.wrap),
      [backBtn(), h('button.btn.btn--primary', { type: 'submit' }, 'Continuar', Roma.icon('arrow-right'))],
      h('div.co-ship', calc.el, shipErr));
    s.form.addEventListener('submit', function (e) {
      e.preventDefault();
      var bad = [];
      [[rua, 'rua'], [numero, 'numero'], [bairro, 'bairro'], [cidade, 'cidade'], [uf, 'uf']].forEach(function (pair) {
        var v = pair[0].input.value.trim();
        a[pair[1]] = v;
        if (!v) { setError(pair[0], 'Campo obrigatório.'); bad.push(pair[0]); }
      });
      a.complemento = comp.input.value.trim();
      var cepDigits = Roma.onlyDigits(calc.input.value);
      if (cepDigits.length !== 8) {
        bad.unshift({ input: calc.input, label: 'CEP de entrega', err: { textContent: 'Digite um CEP com 8 números.' } });
        calc.input.setAttribute('aria-invalid', 'true');
      } else a.cep = Roma.formatCep(cepDigits);
      var shipSel = Roma.cart.shipping();
      if (!shipSel || !shipSel.option) {
        shipErr.textContent = 'Calcule o frete e escolha uma opção.';
        bad.push({ input: calc.input, label: 'Frete', err: { textContent: 'calcule e escolha uma opção' } });
      }
      if (bad.length) return showErrors(s, bad);
      go(2);
    });
    return s;
  }

  function stepPagamento() {
    var opts = [
      { id: 'pix', icon: 'pix', title: 'Pix', text: 'Na loja real, o código Pix é gerado no ambiente seguro da plataforma.' },
      { id: 'cartao', icon: 'card', title: 'Cartão de crédito', text: 'Parcelamento conforme as regras da loja. Os dados do cartão são digitados só no ambiente seguro da plataforma.' },
    ];
    var err = h('p.field__error', { id: 'co-pag-erro' });
    var set = h('fieldset.co-pay-set', { attrs: { 'aria-describedby': 'co-pag-erro' } }, h('legend.u-sr-only', 'Forma de pagamento'),
      opts.map(function (o) {
        var id = 'co-pag-' + o.id;
        var radio = h('input', { type: 'radio', id: id, name: 'pagamento', value: o.id, checked: data.payment === o.id,
          on: { change: function () { data.payment = o.id; err.textContent = ''; persist(); } } });
        return h('label.co-pay-opt', { htmlFor: id }, radio,
          h('span.co-pay-opt__icon', { attrs: { 'aria-hidden': 'true' } }, Roma.icon(o.icon)),
          h('span.co-pay-opt__text', h('strong', o.title), h('span', o.text)));
      }), err);
    var s = stepShell('Pagamento', null,
      h('div.co-pay-wrap',
        h('div.notice.notice--demo', Roma.icon('lock'), h('div', h('span.notice__title', 'Sem dados de pagamento nesta demonstração'),
          'Não pedimos número de cartão, CVV ou CPF e não geramos QR Code. A configuração do pagamento real (Nuvemshop / Nuvem Pago) fica para a etapa final do projeto.')),
        set),
      [backBtn(), h('button.btn.btn--primary', { type: 'submit' }, 'Revisar pedido', Roma.icon('arrow-right'))]);
    s.form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!data.payment) {
        err.textContent = 'Escolha Pix ou cartão de crédito.';
        var first = Roma.$('input', set);
        return showErrors(s, [{ input: first, label: 'Forma de pagamento', err: err }]);
      }
      go(3);
    });
    return s;
  }

  function stepRevisao() {
    var a = data.address;
    var ship = Roma.cart.shipping();
    var t = Roma.cart.totals();
    function block(title, lines, stepIndex) {
      return h('div.co-review__block',
        h('div.co-review__head', h('h3.co-review__title', title),
          h('button.link', { type: 'button', attrs: { 'aria-label': 'Editar ' + title.toLowerCase() }, on: { click: function () { go(stepIndex); } } }, 'Editar')),
        h('div.co-review__body', lines.filter(Boolean).map(function (l) { return h('p', l); })));
    }
    var errBox = h('div');
    var confirm = h('button.btn.btn--primary.btn--lg', { type: 'submit' }, Roma.icon('check'), h('span', 'Confirmar pedido (demonstração)'));
    var s = stepShell('Revisão', 'Confira tudo antes de confirmar. O pedido é fictício e fica salvo só neste navegador.',
      h('div.co-review',
        block('Contato', [data.contact.name, data.contact.email], 0),
        block('Entrega', [
          [a.rua, a.numero].filter(Boolean).join(', ') + (a.complemento ? ' — ' + a.complemento : ''),
          [a.bairro, a.cidade, a.uf].filter(Boolean).join(' · '),
          'CEP ' + a.cep,
          ship && ship.option ? ship.option.name + ' · ' + Roma.ui.daysLabel(ship.option.days) + ' · ' + (t.freeShipping ? 'grátis (cupom de teste)' : Roma.money(ship.option.priceCents)) : null,
        ], 1),
        block('Pagamento', [data.payment === 'pix' ? 'Pix' : 'Cartão de crédito', 'Nenhum valor será cobrado.'], 2),
        errBox),
      [backBtn(), confirm]);
    s.form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (confirm.classList.contains('is-loading')) return;
      Roma.clear(errBox);
      confirm.classList.add('is-loading');
      confirm.setAttribute('aria-disabled', 'true');
      var snap = Roma.cart.snapshot();
      var sh = Roma.cart.shipping();
      Roma.api.createCheckout(snap, {
        customer: { name: data.contact.name, email: data.contact.email },
        address: Object.assign({}, data.address),
        shipping: sh && sh.option ? { id: sh.option.id, name: sh.option.name, priceCents: snap.totals.shipping, days: sh.option.days, cep: sh.cep, demo: true } : null,
        payment: { method: data.payment, demo: true },
      }).then(success).catch(function (er) {
        confirm.classList.remove('is-loading');
        confirm.removeAttribute('aria-disabled');
        var back = er && /estoque|indisponivel|sacola/.test(er.code || '') ? h('a.link', { href: 'carrinho.html' }, 'Revisar a sacola') : null;
        errBox.appendChild(h('div.notice.notice--error', { attrs: { role: 'alert' } }, Roma.icon('alert'),
          h('div', h('span.notice__title', 'Não foi possível confirmar'), h('p', (er && er.message) || 'Tente novamente.'), back)));
      });
    });
    return s;
  }

  function showErrors(s, list) {
    Roma.clear(s.errBox);
    list.forEach(function (f) { if (f.input && f.input.setAttribute && !f.input.getAttribute('aria-invalid') && f.err && f.err.textContent) f.input.setAttribute('aria-invalid', 'true'); });
    var box = errorSummary(list);
    s.errBox.appendChild(box);
    box.focus();
  }

  function go(i) {
    if (i > 0 && !(data.contact.name && Roma.validEmail(data.contact.email))) i = 0;
    data.step = i;
    persist();
    renderSteps();
    var s = [stepContato, stepEntrega, stepPagamento, stepRevisao][i]();
    Roma.clear(stepRoot);
    stepRoot.appendChild(s.el);
    if (!Roma.reducedMotion()) s.el.classList.add('co-step--enter');
    if (go.started) {
      s.heading.focus({ preventScroll: true });
      var top = root.getBoundingClientRect().top + window.scrollY - 100;
      if (window.scrollY > top) window.scrollTo({ top: top, behavior: Roma.reducedMotion() ? 'auto' : 'smooth' });
    }
    go.started = true;
  }

  /* ================================================================== */
  /* Resumo lateral                                                      */
  /* ================================================================== */
  function renderAside() {
    if (!asideEl) return;
    var lines = Roma.cart.lines().filter(function (l) { return l.available; });
    var t = Roma.cart.totals();
    var c = Roma.cart.coupon();
    var s = Roma.cart.shipping();
    Roma.clear(asideEl);
    asideEl.appendChild(h('div.co-card',
      h('div.co-card__row', h('h2.co-card__title', 'Seu pedido'), h('a.link', { href: 'carrinho.html' }, 'Editar sacola')),
      h('ul.co-items', { attrs: { role: 'list' } }, lines.map(function (l) {
        return h('li.co-item',
          h('span.co-item__media', Roma.picture(l.imageObj, { sizes: '56px', alt: '', fallbackWidth: 400 }), h('span.co-item__qty', { attrs: { 'aria-hidden': 'true' } }, String(l.qty))),
          h('span.co-item__info', h('span.co-item__name', l.name), h('span.co-item__variant', [l.variantLabel, 'Qtd. ' + l.qty].filter(Boolean).join(' · '))),
          h('span.co-item__price.price', Roma.money(l.total)));
      })),
      h('dl.summary',
        h('div.summary__row', h('dt', 'Subtotal'), h('dd', Roma.money(t.subtotal))),
        t.discount ? h('div.summary__row.is-discount', h('dt', 'Cupom ' + c.code), h('dd', '− ' + Roma.money(t.discount))) : null,
        h('div.summary__row' + (t.shipping == null ? '.summary__row--muted' : ''), h('dt', 'Frete' + (s && s.option ? ' · ' + s.option.name : '')), h('dd', t.shipping == null ? 'na etapa de entrega' : (t.freeShipping ? 'grátis (cupom de teste)' : Roma.money(t.shipping)))),
        h('div.summary__row.summary__row--total', h('dt', 'Total'), h('dd', Roma.money(t.total)))),
      h('p.drawer__demo', Roma.icon('info'), 'Demonstração: nenhum pagamento, cobrança ou envio acontece.')
    ));
  }

  /* ================================================================== */
  /* Sucesso                                                             */
  /* ================================================================== */
  function success(order) {
    Roma.cart.clear();
    Roma.store.remove('checkout');
    var title = Roma.$('[data-co-title]');
    if (title) title.textContent = 'Pedido confirmado';
    document.title = 'Pedido ' + order.id + ' — Use Roma';
    Roma.clear(root);
    root.classList.add('co__layout--done');
    var heading = h('h2.co-done__title', { attrs: { tabindex: '-1' } }, 'Pedido recebido!');
    root.appendChild(h('section.co-done', { attrs: { 'aria-labelledby': 'co-done-t' } },
      h('div.co-done__seal', { attrs: { 'aria-hidden': 'true' } },
        h('img.co-done__coin', { src: 'assets/logo/use-roma-logo-320.webp', alt: '', width: 320, height: 320 }),
        h('span.co-done__check', Roma.icon('check'))),
      h('p.eyebrow.co-done__eyebrow', 'Demonstração concluída'),
      (function () { heading.id = 'co-done-t'; return heading; })(),
      h('p.co-done__id', 'Número do pedido: ', h('strong.tnum', order.id)),
      h('p.co-done__text', 'Este pedido é fictício: nada foi cobrado e nada será enviado. Ele fica salvo só neste navegador para você testar o rastreio e a área da conta.'),
      h('dl.summary.co-done__sum',
        h('div.summary__row', h('dt', Roma.plural(order.items.reduce(function (n, i) { return n + i.qty; }, 0), 'peça', 'peças')), h('dd', Roma.money(order.totals.subtotal))),
        order.totals.discount ? h('div.summary__row.is-discount', h('dt', 'Desconto'), h('dd', '− ' + Roma.money(order.totals.discount))) : null,
        h('div.summary__row', h('dt', 'Frete · ' + (order.shipping ? order.shipping.name : '')), h('dd', order.totals.shipping ? Roma.money(order.totals.shipping) : 'grátis')),
        h('div.summary__row.summary__row--total', h('dt', 'Total'), h('dd', Roma.money(order.totals.total)))),
      h('div.co-done__actions',
        h('a.btn.btn--primary.btn--lg', { href: Roma.url('rastreio.html', { pedido: order.id }) }, Roma.icon('package'), 'Acompanhar pedido'),
        h('a.btn.btn--ghost.btn--lg', { href: 'index.html' }, 'Voltar à loja'))
    ));
    heading.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: Roma.reducedMotion() ? 'auto' : 'smooth' });
    Roma.announce('Pedido de demonstração ' + order.id + ' confirmado.');
  }

  /* ================================================================== */
  /* Início                                                              */
  /* ================================================================== */
  function emptyState() {
    Roma.clear(root);
    root.classList.add('co__layout--empty');
    root.appendChild(h('div.empty',
      h('div.empty__mark', { attrs: { 'aria-hidden': 'true' } }, Roma.icon('bag')),
      h('h2.empty__title', 'Sua sacola está vazia'),
      h('p.empty__text', 'Adicione peças para simular a compra.'),
      h('a.btn.btn--primary', { href: 'catalogo.html' }, 'Ver coleção')));
  }

  Roma.page('checkout', function () {
    root = Roma.$('[data-checkout]');
    root.removeAttribute('aria-busy');
    if (Roma.cart.isEmpty()) { emptyState(); return; }
    if (Roma.cart.totals().hasUnavailable) {
      Roma.clear(root);
      root.appendChild(h('div.notice.notice--warning', Roma.icon('alert'), h('div', h('span.notice__title', 'Há peças esgotadas na sacola'), 'Remova-as antes de finalizar. ', h('a.link', { href: 'carrinho.html' }, 'Ir para a sacola'))));
      return;
    }
    Roma.clear(root);
    stepsEl = h('ol.steps.co-steps', { attrs: { 'aria-label': 'Etapas do checkout' } });
    stepRoot = h('div.co-step-root');
    mainEl = h('div.co__main', stepsEl, stepRoot);
    asideEl = h('aside.co__aside', { attrs: { 'aria-label': 'Resumo do pedido' } });
    root.appendChild(mainEl);
    root.appendChild(asideEl);
    renderAside();
    go(0);
    Roma.on('cart:change', function () {
      if (root.classList.contains('co__layout--done')) return;
      if (Roma.cart.isEmpty()) { emptyState(); return; }
      renderAside();
    });
  });
})(window, document);
