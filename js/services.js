/*!
 * Use Roma — serviços (integrações desacopladas)
 * ------------------------------------------------------------
 * Interface pública (sempre Promises):
 *   Roma.api.getProducts()               -> lista de produtos
 *   Roma.api.getProduct(id)              -> produto ou erro 'produto_nao_encontrado'
 *   Roma.api.quoteShipping(cep, cart)    -> opções de frete (FICTÍCIAS no modo demo)
 *   Roma.api.createCheckout(cart, data)  -> pedido fictício salvo neste navegador
 *   Roma.api.getTracking(id)             -> linha do tempo do pedido fictício
 *   Roma.api.validateCoupon(code, cart)  -> cupom de teste
 *   Roma.api.subscribeNewsletter(email)  -> só valida; nada é enviado/armazenado
 *
 * Cada interface escolhe um adaptador em ROMA_CONFIG.adapters. Hoje só existe
 * 'mock'. O adaptador 'nuvemshop' é um esboço documentado: integrações reais
 * (checkout hospedado, Storefront API) exigem habilitação na conta e avaliação
 * de segurança/CORS. Nunca coloque tokens ou segredos neste arquivo.
 */
(function (window) {
  'use strict';
  var Roma = (window.Roma = window.Roma || {});
  var C = Roma.config || {};

  /** Erro com código estável para a interface tratar cada caso. */
  function RomaError(code, message, extra) {
    var e = new Error(message);
    e.name = 'RomaError';
    e.code = code;
    if (extra) e.extra = extra;
    return e;
  }
  Roma.RomaError = RomaError;

  function latency() {
    var r = (C.demo && C.demo.latencyMs) || [300, 800];
    return Roma.wait(Math.round(r[0] + Math.random() * (r[1] - r[0])));
  }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  /* ================================================================== */
  /* Regiões por faixa inicial de CEP (Correios)                         */
  /* ================================================================== */
  var CEP_REGIONS = {
    0: { name: 'São Paulo', uf: 'SP', factor: 1.15, extraDays: 1 },
    1: { name: 'São Paulo', uf: 'SP', factor: 1.15, extraDays: 1 },
    2: { name: 'Rio de Janeiro e Espírito Santo', uf: 'RJ/ES', factor: 1.15, extraDays: 1 },
    3: { name: 'Minas Gerais', uf: 'MG', factor: 1, extraDays: 0 },
    4: { name: 'Bahia e Sergipe', uf: 'BA/SE', factor: 1.3, extraDays: 2 },
    5: { name: 'Pernambuco, Alagoas, Paraíba e Rio Grande do Norte', uf: 'PE/AL/PB/RN', factor: 1.45, extraDays: 3 },
    6: { name: 'Região Norte, Ceará, Piauí e Maranhão', uf: 'N/CE/PI/MA', factor: 1.6, extraDays: 4 },
    7: { name: 'Centro-Oeste, Tocantins e Rondônia', uf: 'DF/GO/TO/MT/MS/RO', factor: 1.3, extraDays: 2 },
    8: { name: 'Paraná e Santa Catarina', uf: 'PR/SC', factor: 1.3, extraDays: 2 },
    9: { name: 'Rio Grande do Sul', uf: 'RS', factor: 1.45, extraDays: 3 },
  };
  Roma.cepRegion = function (cep) {
    var d = Roma.onlyDigits(cep);
    return d.length === 8 ? CEP_REGIONS[d.charAt(0)] : null;
  };

  /* ================================================================== */
  /* Adaptadores MOCK                                                    */
  /* ================================================================== */
  var mock = {
    getProducts: function () {
      return latency().then(function () { return clone(Roma.catalog.products); });
    },

    getProduct: function (id) {
      return latency().then(function () {
        var p = Roma.product(String(id || ''));
        if (!p) throw RomaError('produto_nao_encontrado', 'Não encontramos esta peça. Ela pode ter saído do catálogo.');
        return clone(p);
      });
    },

    quoteShipping: function (cep, cart) {
      var digits = Roma.onlyDigits(cep);
      return latency().then(function () {
        if (digits.length !== 8) throw RomaError('cep_invalido', 'Digite um CEP com 8 números.');
        if (digits === ((C.shipping && C.shipping.demoErrorCep) || '00000000')) {
          throw RomaError('servico_indisponivel', 'O cálculo de frete não respondeu. Tente novamente.');
        }
        var region = CEP_REGIONS[digits.charAt(0)];
        var lines = (cart && cart.lines) || [];
        var kg = lines.reduce(function (sum, l) { return sum + (l.weightKg || 0.3) * l.qty; }, 0) || 0.3;
        var options = ((C.shipping && C.shipping.demoOptions) || []).map(function (o) {
          var raw = (o.baseCents + o.perKgCents * Math.ceil(kg)) * region.factor;
          var price = Math.floor(raw / 100) * 100 + 90; // termina em ,90
          return {
            id: o.id,
            name: o.name,
            label: o.name + ' (demonstração)',
            priceCents: price,
            days: [o.days[0] + region.extraDays, o.days[1] + region.extraDays],
            demo: true,
          };
        });
        return { cep: Roma.formatCep(digits), region: region.name, uf: region.uf, weightKg: Math.round(kg * 10) / 10, options: options, demo: true };
      });
    },

    createCheckout: function (cart, data) {
      data = data || {};
      return latency().then(function () {
        if (!cart || !cart.lines || !cart.lines.length) throw RomaError('sacola_vazia', 'Sua sacola está vazia.');
        // Revalida estoque de demonstração no momento da confirmação.
        cart.lines.forEach(function (l) {
          var p = Roma.product(l.productId);
          var v = Roma.variant(p, l.variantId);
          if (!p || !v) throw RomaError('item_indisponivel', 'Uma peça da sacola não está mais disponível.');
          if (l.qty > Roma.variantMax(v)) throw RomaError('estoque_insuficiente', 'A quantidade de "' + p.name + '" passou do estoque disponível.', { productId: p.id });
        });
        if (!data.shipping) throw RomaError('frete_pendente', 'Escolha uma opção de frete.');
        if (!data.payment || ['pix', 'cartao'].indexOf(data.payment.method) < 0) throw RomaError('pagamento_pendente', 'Escolha Pix ou cartão.');

        var orders = Roma.store.get('orders', []);
        var id;
        var now = new Date();
        var stamp = String(now.getFullYear()).slice(2) + String(now.getMonth() + 1).padStart(2, '0') + String(now.getDate()).padStart(2, '0');
        do { id = 'UR-' + stamp + '-' + String(Math.floor(1000 + Math.random() * 9000)); }
        while (orders.some(function (o) { return o.id === id; }));

        var order = {
          id: id,
          demo: true,
          createdAt: now.toISOString(),
          stage: 0,
          items: cart.lines.map(function (l) {
            return { productId: l.productId, variantId: l.variantId, name: l.name, variantLabel: l.variantLabel, qty: l.qty, unit: l.unit, total: l.total, image: l.image };
          }),
          totals: clone(cart.totals),
          coupon: cart.coupon ? { code: cart.coupon.code, label: cart.coupon.label } : null,
          shipping: clone(data.shipping),
          payment: clone(data.payment),
          customer: clone(data.customer || { name: 'Cliente Demonstração' }),
          address: clone(data.address || null),
        };
        orders.unshift(order);
        Roma.store.set('orders', orders.slice(0, 20));
        return clone(order);
      });
    },

    getTracking: function (id) {
      var key = String(id || '').trim().toUpperCase();
      return latency().then(function () {
        if (!key) throw RomaError('pedido_vazio', 'Digite o número do pedido.');
        var order = findOrder(key);
        if (!order) throw RomaError('pedido_nao_encontrado', 'Não encontramos um pedido com esse número neste navegador.');
        return buildTracking(order);
      });
    },

    validateCoupon: function (code, cart) {
      var key = String(code || '').trim().toUpperCase();
      return latency().then(function () {
        if (!key) throw RomaError('cupom_vazio', 'Digite um cupom.');
        var found = ((C.coupons && C.coupons.demo) || []).find(function (c) { return c.code === key; });
        if (!found) throw RomaError('cupom_invalido', 'Cupom não encontrado. Nesta demonstração, teste DEMO10 ou DEMOFRETE.');
        if (cart && cart.lines && !cart.lines.length) throw RomaError('sacola_vazia', 'Adicione uma peça antes de aplicar o cupom.');
        return clone(found);
      });
    },

    subscribeNewsletter: function (email) {
      var value = String(email || '').trim();
      return latency().then(function () {
        if (!Roma.validEmail(value)) throw RomaError('email_invalido', 'Digite um e-mail válido, como nome@exemplo.com.');
        // Demonstração: nada é enviado nem armazenado.
        return { ok: true, demo: true };
      });
    },
  };

  /* ---------- pedidos fictícios ---------- */
  function sampleOrder() {
    var created = new Date(Date.now() - 3 * 24 * 3600 * 1000 - 5 * 3600 * 1000);
    var p = Roma.product('body-viena') || Roma.catalog.products[0];
    var v = p.variants[0];
    return {
      id: (C.demo && C.demo.sampleOrderId) || 'UR-DEMO-0001',
      demo: true,
      sample: true,
      createdAt: created.toISOString(),
      stage: 3,
      items: [{ productId: p.id, variantId: v.id, name: p.name, variantLabel: Roma.variantLabel(p, v), qty: 1, unit: p.price, total: p.price, image: p.images[(v.image || 1) - 1].file }],
      totals: { subtotal: p.price, discount: 0, shipping: 2290, total: p.price + 2290 },
      shipping: { option: { id: 'economico', label: 'Econômico (demonstração)', priceCents: 2290, days: [6, 9] }, cep: '30140-071', region: 'Minas Gerais' },
      payment: { method: 'pix', installments: 1 },
      customer: { name: 'Cliente Demonstração' },
      address: null,
    };
  }
  function findOrder(key) {
    var sample = sampleOrder();
    if (key === sample.id) {
      var saved = Roma.store.get('tracking', {});
      if (saved[sample.id] != null) sample.stage = saved[sample.id];
      return sample;
    }
    return Roma.store.get('orders', []).find(function (o) { return o.id === key; }) || null;
  }
  var STAGES = [
    { key: 'recebido', label: 'Pedido recebido', text: 'Recebemos seu pedido fictício.', offsetH: 0 },
    { key: 'pagamento', label: 'Pagamento aprovado', text: 'Aprovação simulada, nenhum valor foi cobrado.', offsetH: 0.2 },
    { key: 'separacao', label: 'Em separação', text: 'As peças estão sendo preparadas.', offsetH: 20 },
    { key: 'enviado', label: 'Enviado', text: 'Pedido entregue à transportadora fictícia.', offsetH: 44 },
    { key: 'rota', label: 'Saiu para entrega', text: 'O pedido está a caminho do endereço.', offsetH: 110 },
    { key: 'entregue', label: 'Entregue', text: 'Entrega concluída.', offsetH: 130 },
  ];
  function buildTracking(order) {
    var created = new Date(order.createdAt).getTime();
    var stage = Roma.clamp(order.stage || 0, 0, STAGES.length - 1);
    return {
      id: order.id,
      demo: true,
      sample: !!order.sample,
      stage: stage,
      status: STAGES[stage].label,
      carrier: 'Transportadora fictícia',
      trackingCode: stage >= 3 ? 'DEMO' + order.id.replace(/\D/g, '').slice(-8) + 'BR' : null,
      createdAt: order.createdAt,
      order: clone(order),
      steps: STAGES.map(function (s, i) {
        return {
          key: s.key, label: s.label, text: s.text,
          date: i <= stage ? new Date(created + s.offsetH * 3600 * 1000).toISOString() : null,
          done: i < stage, current: i === stage,
        };
      }),
    };
  }
  /** Avança a etapa do pedido fictício (controle explícito da demonstração). */
  mock.advanceTracking = function (id) {
    var key = String(id || '').trim().toUpperCase();
    return latency().then(function () {
      var sample = sampleOrder();
      if (key === sample.id) {
        var saved = Roma.store.get('tracking', {});
        var cur = saved[key] != null ? saved[key] : sample.stage;
        saved[key] = Math.min(STAGES.length - 1, cur + 1);
        Roma.store.set('tracking', saved);
        sample.stage = saved[key];
        return buildTracking(sample);
      }
      var orders = Roma.store.get('orders', []);
      var o = orders.find(function (x) { return x.id === key; });
      if (!o) throw RomaError('pedido_nao_encontrado', 'Pedido não encontrado.');
      o.stage = Math.min(STAGES.length - 1, (o.stage || 0) + 1);
      Roma.store.set('orders', orders);
      return buildTracking(o);
    });
  };

  /* ================================================================== */
  /* Adaptador NUVEMSHOP (esboço para produção futura)                   */
  /* ================================================================== */
  function notConfigured() {
    return Promise.reject(RomaError('nao_configurado', 'Integração com a Nuvemshop ainda não configurada. Use o modo demonstração.'));
  }
  var nuvemshop = {
    // Futuro: catálogo via Storefront API (exige habilitação/token e avaliação de CORS).
    getProducts: notConfigured,
    getProduct: notConfigured,
    // Futuro: cálculo de frete da própria plataforma.
    quoteShipping: notConfigured,
    // Futuro preferido: redirecionar para o checkout HOSPEDADO da Nuvemshop
    // (ROMA_CONFIG.integrations.checkoutUrl), sem tratar pagamento no front-end.
    createCheckout: notConfigured,
    getTracking: notConfigured,
    validateCoupon: notConfigured,
    subscribeNewsletter: notConfigured,
    advanceTracking: notConfigured,
  };

  var ADAPTERS = { mock: mock, nuvemshop: nuvemshop };
  var GROUP = {
    getProducts: 'catalog', getProduct: 'catalog',
    quoteShipping: 'shipping',
    createCheckout: 'checkout', validateCoupon: 'checkout', subscribeNewsletter: 'checkout',
    getTracking: 'tracking', advanceTracking: 'tracking',
  };
  function route(method) {
    return function () {
      var name = (C.adapters && C.adapters[GROUP[method]]) || 'mock';
      var impl = (ADAPTERS[name] || mock)[method] || mock[method];
      return impl.apply(null, arguments);
    };
  }
  Roma.api = {};
  Object.keys(GROUP).forEach(function (m) { Roma.api[m] = route(m); });

  /* ---------- utilidades ligadas a serviços ---------- */
  Roma.validEmail = function (s) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(s || '').trim()); };
  /** Link do WhatsApp da loja com mensagem pronta (só abre se o visitante clicar). */
  Roma.whatsappUrl = function (text) {
    var n = C.contact && C.contact.whatsapp;
    if (!n) return null;
    return 'https://wa.me/' + n + '?text=' + encodeURIComponent(text || C.contact.whatsappGreeting || '');
  };
  Roma.instagramUrl = function () {
    var u = C.contact && C.contact.instagram;
    return u ? 'https://instagram.com/' + u : null;
  };
  Roma.isDemo = function () { return (C.mode || 'demo') === 'demo'; };
})(window);
