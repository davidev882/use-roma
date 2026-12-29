---
name: roma-assets
description: Use para atualizar produtos, preços, estoque, fotos ou a logo da loja Use Roma (regenerar js/products.js, assets/ e assets/manifest.json a partir da loja Nuvemshop). Explica o fluxo de extração, o processamento AVIF/WebP com LQIP e as regras de licença e honestidade dos dados.
---

# Ativos e catálogo da Use Roma

## Onde fica cada coisa
- `js/products.js` — **gerado** (não editar à mão em mudanças grandes). IDs estáveis (`body-poa`, `body-poa--preto`), preços em **centavos**, `stock: null` = estoque não controlado.
- `assets/products/<slug>/<slug>-NN-{400…2000}.{avif,webp}` e `assets/banners/editorial-0N-*` — derivadas.
- `_originais/` — originais 4284×5712 (não publicar).
- `assets/manifest.json` — origem, SHA-256, dimensões, derivadas, texto alternativo e licença de cada arquivo.
- Scripts e dados intermediários: `_dev/catalogo/` (Node 18+; dependências **só de desenvolvimento**, instale numa pasta temporária, nunca no projeto: `npm i cheerio@1 sharp@0.34`).

## Fluxo para atualizar
1. Baixar páginas públicas (só leitura): `node _dev/catalogo/fetch-pages.js <pasta> <url-da-home> <urls-de-produto…>`.
   Evite o parâmetro `preview_theme_installation_id` (o robots.txt o bloqueia para robôs).
2. Extrair: `node _dev/catalogo/extract-catalog.js <pasta> dados/catalog-raw.json` (lê `LS.variants`, JSON-LD e `#single-product`).
3. Baixar originais: `node _dev/catalogo/download-assets-jpg.js dados/catalog-raw.json <pasta-originais>` (o sufixo `<base>.jpg` traz o original; `-1024-1024` é limitado).
4. Processar: `node _dev/catalogo/process-images.js dados/catalog-raw.json <pasta-originais>/_downloads.json "<raiz do projeto>" dados/images.json` (rodar a partir da pasta que contém `dados/`).
5. Gerar: `node _dev/catalogo/build-products.js dados/catalog-raw.json dados/images.json "<raiz do projeto>"`.
   Edite em `build-products.js` os mapas `META` (slug, categoria, material, destaques, textos alternativos), `FEATURED` (ordem da vitrine), `EDITORIAL` e `VARIANT_IMAGE_OVERRIDES`.
6. Rode `node _dev/sync-html.js` (as imagens estáticas `<!-- @picture … -->` são regeneradas) e o roteiro `roma-qa`.

## Regras
- Só ativos autorizados da Use Roma; registrar a licença no manifest (hoje "confirmar" — ver PENDENCIAS.md).
- Não inventar tamanhos, medidas, promoções ou avaliações. Nunca exibir marcadores vazios do tema ("R$ 0,00", "0% OFF", "Última peça!", "Seu texto aqui").
- Se uma cor não tem foto própria, use `image: null` na variante (o site avisa "Ainda sem foto da cor…").
- Cor média (não a dominante) como fundo provisório; texto alternativo descreve peça, cor e contexto.
- Fotos sempre 3:4.
