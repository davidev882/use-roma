/*!
 * Use Roma — configuração central
 * ------------------------------------------------------------
 * Todo o site lê este objeto. Por padrão roda em MODO DEMONSTRAÇÃO:
 * nenhuma compra é processada, nenhum dado é enviado e nada sai do navegador.
 *
 * Regras:
 * - Nada de chaves, tokens, endpoints privados ou dados de cartão aqui.
 * - Contatos e links abaixo foram conferidos na loja oficial em 11/12/2026.
 * - Campos marcados com "verified: false" precisam ser confirmados pela Use Roma.
 */
window.ROMA_CONFIG = {
  mode: 'demo', // 'demo' | 'production' (produção exige adaptadores reais, ver js/services.js)

  store: {
    name: 'Use Roma',
    tagline: 'Seu novo look favorito está aqui!',
    about:
      'A Use Roma nasceu para transformar versatilidade em estilo. Looks autênticos, modernos e cheios de personalidade para acompanhar você em todos os momentos. Seu novo look favorito está aqui!',
    officialUrl: 'https://useroma2.lojavirtualnuvem.com.br/',
    platform: 'Nuvemshop',
    nuvemshopStoreId: 8313986,
    locale: 'pt-BR',
    currency: 'BRL',
    copyrightYear: 2026,
  },

  contact: {
    // Número público exibido no botão de WhatsApp da loja oficial.
    whatsapp: '5531995885039',
    whatsappDisplay: '(31) 99588-5039',
    whatsappGreeting: 'Olá, Use Roma! Vim pelo site e gostaria de ajuda.',
    instagram: 'useroma__',
    email: null, // não publicado na loja oficial: deixe null até a loja informar
    address: null, // idem
  },

  // Benefícios reais, todos verificáveis na loja oficial (nada de frete grátis ou promoções inventadas).
  benefits: [
    { icon: 'pix', title: 'Pix e cartão de crédito', text: 'As formas de pagamento aceitas pela loja.' },
    { icon: 'card', title: 'Parcelamento no cartão', text: 'Parcelas conforme o valor da compra.' },
    { icon: 'truck', title: 'Frete calculado pelo CEP', text: 'Prazo e valor antes de finalizar.' },
    { icon: 'whatsapp', title: 'Atendimento pelo WhatsApp', text: 'Tire dúvidas de tamanho e pedidos.' },
  ],

  payments: {
    // Bandeiras e métodos exibidos no rodapé da loja oficial.
    methods: ['Pix', 'Visa', 'Mastercard', 'Elo', 'American Express', 'Hipercard', 'Diners Club', 'Discover', 'Aura'],
    // Configuração definitiva fica para a etapa final (pedido do cliente).
    installments: {
      gateway: 'Nuvem Pago',
      source: 'Tabela observada nas páginas de produto em 11/12/2026',
      verified: false,
    },
  },

  shipping: {
    // Opções FICTÍCIAS para a demonstração. Não consultam transportadoras.
    demoOptions: [
      { id: 'economico', name: 'Econômico', baseCents: 1990, perKgCents: 600, days: [6, 9] },
      { id: 'expresso', name: 'Expresso', baseCents: 3490, perKgCents: 900, days: [2, 4] },
    ],
    // CEP que simula falha do serviço, para testar o estado de erro.
    demoErrorCep: '00000000',
  },

  coupons: {
    // Regras LOCAIS de teste. Sempre sinalizadas como simulação na interface.
    demo: [
      { code: 'DEMO10', type: 'percent', value: 10, label: '10% de desconto (cupom de teste)' },
      { code: 'DEMOFRETE', type: 'free_shipping', value: 0, label: 'Frete grátis (cupom de teste)' },
    ],
  },

  // Adaptadores de integração. 'mock' = demonstração local.
  adapters: {
    catalog: 'mock',
    shipping: 'mock',
    checkout: 'mock',
    tracking: 'mock',
  },

  // Links para serviços reais: só aparecem na interface quando preenchidos.
  integrations: {
    checkoutUrl: null, // ex.: checkout hospedado da Nuvemshop, quando aprovado
    trackingUrl: null,
    accountUrl: null,
  },

  demo: {
    maxQtyPerItem: 10, // limite por item quando a loja não controla estoque da variante
    latencyMs: [320, 820], // atraso simulado dos serviços mock (mostra estados de carregamento)
    lowStockThreshold: 2, // "Restam N" só quando o estoque real da variante é <= 2 (evita urgência artificial: vários itens têm 3)
    sampleOrderId: 'UR-DEMO-0001',
  },

  motion: {
    intro: true, // entrada 3D da logo (primeira visita da sessão, só na home)
    introMaxMs: 1500,
  },
};
