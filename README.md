# Use Roma — loja virtual (versão de demonstração)

Nova vitrine da **Use Roma** feita em **HTML, CSS e JavaScript puros**: sem framework, sem servidor e sem
instalação. Abre direto no navegador, inclusive offline.

**Ver online:** https://davidev882.github.io/use-roma/ (GitHub Pages, atualiza a cada push na branch `main`)

> **Modo demonstração:** nenhuma compra, pagamento ou envio é processado. Frete, pedidos e rastreio são
> fictícios e ficam salvos só no navegador de quem testa. A configuração de pagamento ficou para a etapa final.

## Como abrir

1. Dê dois cliques em `index.html` (Chrome, Edge, Firefox ou Safari atualizados).
2. Pronto. Não precisa de internet, servidor nem instalar nada.

Para publicar, envie a pasta inteira (sem `_originais/` e `_dev/`, que são só de trabalho) para qualquer
hospedagem de arquivos estáticos. Antes da versão real, remova a linha `noindex` em `_dev/partials/head.html`
e rode `node _dev/sync-html.js` (veja `PENDENCIAS.md`).

## Para testar a demonstração

| O quê | Como |
|---|---|
| Entrada da logo (moeda 3D) | Abra a home numa aba nova. Aparece 1× por sessão; botão **Pular**, Esc ou clique encerram. |
| Busca | Ícone de lupa, tecla **/** ou **Ctrl + K**. Aceita palavras sem acento e 1 erro de digitação ("calsa"). |
| Cupons de teste | `DEMO10` (10% de desconto) e `DEMOFRETE` (frete grátis). |
| Frete | Qualquer CEP com 8 números. O CEP `00000-000` simula falha (para ver o "Tentar de novo"). |
| Checkout | Botão **Preencher com dados de exemplo**. Não pede cartão, CVV nem CPF. |
| Rastreio | Pedido de exemplo `UR-DEMO-0001` ou o número gerado no checkout. **Simular próxima etapa** avança o status. |
| Limpar tudo | Minha conta › Dados da demonstração › **Apagar dados desta demonstração**. |

## Páginas

| Página | Arquivo | Destaques |
|---|---|---|
| Home | `index.html` | Entrada "moeda Roma", hero editorial em díptico, letreiro que corre com a rolagem, categorias, lançamentos, looks com as peças das fotos, história da marca (moeda 3D + frase que acende), vantagens, newsletter (só valida) |
| Coleção | `catalogo.html` | Filtros combináveis (cor, tamanho, preço, disponibilidade) com contagem, ordenação, busca, filtros na URL, gaveta no celular |
| Produto | `produto.html?id=…` | Galeria com zoom, cor/tamanho com estoque real, aviso de cor sem foto, parcelas, guia de medidas (sem medidas inventadas), frete, barra fixa no celular, sugestões e vistos recentemente |
| Sacola | `carrinho.html` | Quantidades com limite de estoque, desfazer remoção, cupom, frete, resumo |
| Checkout | `checkout.html` | 4 etapas acessíveis com dados fictícios, confirmação animada |
| Rastreio | `rastreio.html` | Linha do tempo do pedido fictício |
| Minha conta | `conta.html` | Pedidos, favoritos, apelido opcional, apagar dados (sem login e sem senha) |
| Favoritos | `favoritos.html` | Grade com remover/desfazer |
| Contato | `contato.html` | WhatsApp e Instagram, mensagem pronta para o WhatsApp, perguntas frequentes |
| Políticas | `politicas.html` | Envio, trocas, pagamento e privacidade, com pendências sinalizadas |

Em todas: barra de vantagens, cabeçalho com busca/favoritos/sacola, menu no celular, gaveta da sacola,
adição rápida, WhatsApp flutuante e rodapé.

## Onde mudar cada coisa

| Quero mudar… | Arquivo |
|---|---|
| WhatsApp, Instagram, textos de vantagens, cupons de teste, frete de demonstração | `js/config.js` |
| Produtos, preços, estoque, fotos | `js/products.js` (gerado a partir da loja; veja `.claude/skills/roma-assets`) |
| Cores, fontes, espaçamentos, velocidade das animações | `css/tokens.css` |
| Cabeçalho, rodapé, menu, diálogos comuns | `_dev/partials/*.html` + `node _dev/sync-html.js` |
| Uma página específica | `<pagina>.html`, `css/pages/<pagina>.css`, `js/<pagina>.js` |

Detalhes técnicos, APIs internas e regras do projeto: **[docs/ARQUITETURA.md](docs/ARQUITETURA.md)**.

## Qualidade

- **Acessibilidade (WCAG 2.2 AA):** navegação completa por teclado, foco visível e devolvido ao fechar
  diálogos, rótulos reais, avisos para leitores de tela, contraste verificado com axe-core (0 violações nas
  10 páginas em 390 e 1440 px).
- **Responsivo:** testado em 360, 390, 768, 1024 e 1440 px, sem rolagem horizontal.
- **Movimento:** animações só com `transform`, `opacity` e `clip-path`; nada bloqueia a compra; quem ativa
  "reduzir movimento" no sistema vê tudo estático. Se o JavaScript falhar, o CSS mostra o conteúdo sozinho.
- **Segurança e privacidade:** sem chaves, tokens, analytics, cookies ou recursos externos; conteúdo montado
  com `textContent` (sem `innerHTML` com dados); nada de dados de cartão ou documentos.
- **Imagens:** AVIF + WebP em várias larguras, com dimensões fixas e prévia desfocada (sem "pulos" na tela).

## Pastas

```
index.html … politicas.html   páginas
css/                          tokens, layout, componentes, responsivo, movimento, pages/
js/                           config, catálogo, núcleo, serviços, sacola, favoritos, interface, movimento, páginas
assets/                       fotos (AVIF/WebP), logo, ícones, fontes (OFL), manifest.json
docs/                         arquitetura, auditoria, inventário
_dev/                         partes comuns + ferramenta opcional de sincronização (Node)
_originais/                   fotos originais em alta resolução (não publicadas)
.claude/skills/               roteiros para manutenção com o Claude Code (movimento, imagens, QA)
```

Pendências e perguntas para a loja: **[PENDENCIAS.md](PENDENCIAS.md)**.
