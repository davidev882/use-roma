# Use Roma — Arquitetura e convenções

Loja estática em **HTML5 + CSS3 + JavaScript puro**. Sem framework, sem servidor, sem build obrigatório.
Abre direto pelo `index.html` (inclusive em `file://`, offline). Modo atual: **demonstração**
(nenhuma compra, pagamento ou envio é processado).

## 1. Mapa de arquivos

| Caminho | Papel |
|---|---|
| `index.html` … `*.html` | Páginas. Cada uma: `<body data-page="nome">` |
| `css/tokens.css` | Ordem das camadas, fontes locais, cores, tipografia, espaçamento, movimento |
| `css/layout.css` | Reset, base, contêiner, seções, barra de vantagens, cabeçalho, rodapé, utilitários `.u-*` |
| `css/components.css` | Componentes compartilhados (botões, card, formulários, diálogos, busca, sacola, avisos, toasts, acordeão, estados, vitrines, linha do tempo, etapas…) |
| `css/responsive.css` | Ajustes genéricos por largura (400/600/768/1024/1280) |
| `css/motion.css` | Entrada da logo, revelações, animações de diálogos, microinterações, `prefers-reduced-motion` |
| `css/pages/<pagina>.css` | Estilos exclusivos de uma página (camada `pages`) |
| `js/config.js` | **Única** configuração editável: contato, vantagens, frete demo, cupons de teste, adaptadores |
| `js/products.js` | Catálogo gerado a partir da loja (IDs estáveis, centavos, variantes, estoque, imagens) |
| `js/core.js` | `Roma.h` (DOM seguro), formatação, eventos, acessibilidade, diálogos, imagens, boot |
| `js/storage.js` | `Roma.store` (localStorage → sessionStorage → window.name → memória) |
| `js/services.js` | `Roma.api.*` — adaptadores (hoje `mock`) para catálogo, frete, checkout, rastreio |
| `js/cart.js` | `Roma.cart` (estado) e `Roma.cartUI` (gaveta da sacola) |
| `js/favorites.js` | `Roma.favorites` |
| `js/ui.js` | Toasts, busca, card de produto, seletor de variantes, adição rápida, vitrines, cabeçalho, menu |
| `js/motion.js` | Entrada, revelação por rolagem, parallax, inclinação, frase, moeda 3D, voo até a sacola |
| `js/<pagina>.js` | Lógica de uma página, registrada com `Roma.page('nome', fn)` |
| `_dev/partials/*.html` | Partes comuns (cabeçalho, rodapé, diálogos, sprite de ícones) |
| `_dev/sync-html.js` | Ferramenta **opcional** (Node) que copia as partes comuns para as páginas |
| `_dev/catalogo/` | Scripts **opcionais** que geram `js/products.js`, as imagens e o manifest a partir da loja (roteiro em `.claude/skills/roma-assets`) |
| `.claude/skills/` | Roteiros para manutenção com o Claude Code: `roma-motion`, `roma-assets`, `roma-qa` |
| `assets/` | Fotos (AVIF/WebP em várias larguras), logo, ícones, fontes, `manifest.json` |
| `_originais/` | Arquivos originais de alta resolução (não usados pela loja) |

## 2. Estrutura de uma página

```html
<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<!-- @partial:head -->
<!-- /@partial:head -->
<title>Título — Use Roma</title>
<meta name="description" content="…">
<link rel="stylesheet" href="css/pages/pagina.css">
<!-- @partial:scripts -->
<!-- /@partial:scripts -->
<script src="js/pagina.js" defer></script>
</head>
<body data-page="pagina">
<!-- @partial:sprite -->
<!-- /@partial:sprite -->
<a class="skip-link" href="#conteudo">Pular para o conteúdo</a>
<!-- @partial:announce -->
<!-- /@partial:announce -->
<!-- @partial:header -->
<!-- /@partial:header -->
<main id="conteudo" tabindex="-1"> … </main>
<!-- @partial:footer -->
<!-- /@partial:footer -->
<!-- @partial:overlays -->
<!-- /@partial:overlays -->
</body>
</html>
```

Depois de criar ou mudar uma página: `node _dev/sync-html.js pagina.html` (preenche os blocos).
Imagens estáticas: `<!-- @picture editorial-01 sizes="…" loading="eager" fetchpriority="high" -->` +
`<!-- /@picture -->` (chaves: `editorial-01..04` ou `produto:<id>:<n>`).

Scripts são clássicos com `defer`, nesta ordem: config → products → core → storage → services → cart → favorites → ui → motion → página.

## 3. Camadas CSS

`@layer reset, base, layout, components, responsive, pages, motion, overrides;`

- Camadas posteriores vencem as anteriores **independente de especificidade**.
- `pages` vem depois de `responsive`: a página pode ajustar qualquer componente.
- `motion` vem depois de `pages`: estados de revelação não são sobrescritos por engano.
- `!important` em camada **anterior** vence o de camada posterior (por isso `[hidden]` sempre esconde).
- Classes BEM curtas (`.card__media`, `.btn--ghost`); estados com `.is-*`.
- Sempre use os tokens (`var(--s-4)`, `var(--ink)`, `var(--fs-lg)`, `var(--ease-out)`, `var(--dur-3)`).

## 4. API JavaScript (resumo)

### DOM seguro
- `Roma.h('tag.classe#id', { text, attrs, dataset, style: { '--var': x, 'margin-top': '8px' }, on: { click }, ref, …props }, ...filhos)`
  - **Nunca** use `innerHTML`/`insertAdjacentHTML` com dados. `Roma.h` lança erro se receber `html`.
  - Props como `id, type, value, checked, disabled, hidden, href, src, alt, name, placeholder, htmlFor, tabIndex, loading, width, height, min, max, required` viram propriedades; o resto vira atributo (`role`, `aria-*`, `inputmode`…).
- `Roma.icon('nome')` → `<svg class="icon"><use href="#i-nome">`. Ícones: veja `_dev/partials/sprite.html`.
- `Roma.$(sel, raiz)`, `Roma.$$(sel, raiz)` (array), `Roma.clear(el)`.
- `Roma.picture(imagem, { sizes, alt, loading, fetchpriority, className, fallbackWidth })`.

### Formatação e utilidades
`Roma.money(centavos)`, `Roma.plural(n, 'peça', 'peças')`, `Roma.date(d)`, `Roma.dateTime(d)`, `Roma.norm(texto)` (sem acento),
`Roma.formatCep`, `Roma.onlyDigits`, `Roma.debounce`, `Roma.raf`, `Roma.wait`, `Roma.uid`, `Roma.params()`, `Roma.url(pagina, params)`, `Roma.productUrl(id)`.

### Catálogo (síncrono)
`Roma.catalog` (`products`, `categories`, `colors`, `editorial`), `Roma.product(id)`, `Roma.variant(p, vid)`, `Roma.category(id)`,
`Roma.colorInfo(nome)`, `Roma.variantMax(v)` (estoque utilizável; `stock: null` = sem controle → limite demo),
`Roma.productAvailable(p)`, `Roma.productStock(p)`, `Roma.variantLabel(p, v)`, `Roma.bestInstallment(p)`.

Produto: `{ id, name, category, price, compareAt, description: [[{t, b?}]], highlights[], material, options: [{ name, key: 'cor'|'tamanho', values }], variants: [{ id, options: { cor, tamanho }, stock, available, price, image (1-based|null) }], images: [...], installments: { gateway, options: [{ n, value, total, interestFree }] }, weightKg, sizeChart: null }`.

### Serviços (sempre Promise; erros `RomaError` com `.code` e `.message` prontos para o visitante)
`Roma.api.getProducts()`, `getProduct(id)`, `quoteShipping(cep, Roma.cart.snapshot())`, `createCheckout(snapshot, dados)`,
`getTracking(id)`, `advanceTracking(id)`, `validateCoupon(code, snapshot)`, `subscribeNewsletter(email)`.
A latência simulada (`config.demo.latencyMs`) permite mostrar estados de carregamento. CEP `00000000` simula falha (testar "tentar de novo").

### Sacola, favoritos, armazenamento
- `Roma.cart.add/setQty/remove/restore/lines/count/totals/snapshot/applyCoupon/removeCoupon/setShipping/clearShipping`; evento `cart:change`.
- `Roma.cartUI.open({ highlight, returnFocus })`, `lineElement(linha, { size: 'full' })`, `emptyState()`, `stepper()`.
- `Roma.favorites.list/has/toggle/count/sync(raiz)`; botões `[data-fav-toggle="id"]` funcionam por delegação.
- `Roma.store.get(k, padrão)/set/remove`, `Roma.store.session.*`, `Roma.store.clearAll()`.
  Chaves usadas: `cart, favorites, orders, tracking, checkout, recent` (buscas), `viewed` (vistos recentemente), `profile`.

### Interface
- `Roma.toast(msg, { tone: 'info'|'success'|'error', action: { label, onClick }, timeout })` (já anuncia para leitores de tela).
- `Roma.announce(msg, 'polite'|'assertive')`.
- `Roma.dialog.open(dialogEl, { returnFocus, initialFocus, onClose })`, `Roma.dialog.close(el, { restoreFocus, onClosed })`.
  Diálogos usam `<dialog class="dialog dialog--drawer|--left|--modal|--sheet|--lightbox">`; botões `[data-dialog-close]` fecham.
- `Roma.ui.productCard(p, { headingLevel, eager, asListItem })` → `<li>` com card (preço e botão visíveis).
- `Roma.ui.variantPicker(p, { idPrefix, initial, extras: { tamanho: elemento }, onChange })` → `{ el, getVariant, selection, isComplete, validate, set, onChange }`.
- `Roma.ui.addToCart(pid, vid, qtd, { sourceImg, returnFocus })` (voo até a sacola + gaveta).
- `Roma.ui.quickAdd(pid, { returnFocus })`; botões `[data-quick-add="id"]` funcionam por delegação.
- `Roma.ui.colorPhoto(p, cor)` → evita mostrar a foto de outra cor sem aviso.
- `Roma.ui.skeletonCards(n)`, `Roma.ui.highlight(texto, busca)`, `Roma.search.query(texto)`.
- Vitrines: `<div class="scroller" data-scroller><ul class="scroller__track">…` + botões `[data-scroller-prev]/[data-scroller-next]` na mesma `<section>`; depois de renderizar, `Roma.ui.refreshScrollers(secao)`.

### Movimento
- `data-reveal` (sobe e aparece), `data-reveal="fade"`, `data-reveal="mask"` (cortina + zoom da foto); `data-reveal-group` escalona os filhos.
- `data-tilt="4"` (inclinação 3D só com mouse), `data-parallax="0.08"` (no elemento interno de um contêiner com `overflow: hidden`).
- Conteúdo criado por JS: chame `Roma.motion.refresh(raiz)` depois de inserir.
- `Roma.motion.flyToCart(img)`.
- Tudo respeita `prefers-reduced-motion` e tem saída de segurança em CSS se o JS falhar.

### Boot
`Roma.ready(fn)` (módulos comuns) → `Roma.page('nome', fn)` (página do `data-page`). Erros em um módulo não derrubam os outros.

## 5. Regras não negociáveis

1. **Segurança:** nada de chaves, tokens, endpoints privados ou dados de cartão no front-end. Sem `innerHTML` com dados.
2. **Dados reais:** não pedir número de cartão, CVV, CPF nem dados pessoais reais. Não gerar QR de pagamento. Perfil sem autenticação real; não armazenar senhas. Formulários de demonstração avisam para usar dados fictícios.
3. **Conteúdo honesto:** não inventar tamanhos, medidas, avaliações, promoções, prazos ou políticas. Onde a loja ainda não forneceu a informação, mostrar aviso de pendência e o caminho de atendimento (WhatsApp). Frete e pedidos da demonstração sempre identificados como fictícios.
4. **Sem rastreamento:** sem analytics, cookies de marketing, fontes/CDNs externos ou formulários de terceiros.
5. **Estados completos:** vazio, carregando, sucesso, erro, indisponível e tentar de novo.
6. **Acessibilidade (WCAG 2.2 AA):** teclado completo, foco visível e devolvido ao fechar diálogos, rótulos reais, `aria-live` para mudanças, alvos ≥ 24 px (preferir 44 px), contraste AA, idioma pt-BR.
7. **Layout:** fotos 3:4, grades 2/3/4 colunas, preço e CTA visíveis sem hover, sem rolagem horizontal em 360/390/768/1024/1440.
8. **Movimento:** só `transform`/`opacity`/`clip-path`; nada bloqueia a compra; sem sequestro de rolagem.
9. **Texto da interface em português do Brasil.**
