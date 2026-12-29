---
name: roma-qa
description: Use antes de entregar ou publicar qualquer mudança na loja Use Roma. Roteiro de verificação com Playwright + axe-core (instalados fora do projeto) nas larguras 360/390/768/1024/1440, fluxos de compra, estados, acessibilidade WCAG 2.2 AA, movimento reduzido e regras de segurança/conteúdo.
---

# QA da Use Roma

## Preparar (fora do projeto)
```bash
mkdir -p "$TMP/roma-qa" && cd "$TMP/roma-qa"
npm i playwright-core@1 axe-core@4
cp "<raiz do projeto>/.claude/skills/roma-qa/scripts/qa-sweep.js" .
node qa-sweep.js                      # todas as páginas nas 5 larguras
node qa-sweep.js 390,1440             # só algumas larguras
```
Usa o Chrome instalado (`C:/Program Files/Google/Chrome/Application/chrome.exe`) e abre as páginas por `file://`.
Nunca instale Playwright, axe ou `package.json` dentro do projeto. Ajuste a constante `ROOT` do script se o projeto mudar de lugar.

## O que a varredura confere
- Zero erros de console, `pageerror` e recursos que falharam.
  Ignore só o ruído do próprio axe: "Access to XMLHttpRequest … css" / "Couldn't load preload assets" (ele tenta baixar o CSS por XHR, bloqueado em `file://`).
- Sem rolagem horizontal (`scrollWidth <= innerWidth`) e sem elementos passando da borda.
- axe-core (WCAG 2.0/2.1/2.2 A e AA + boas práticas) em 390 e 1440 px: meta = **0 violações**.

## Fluxos que precisam passar (clicando de verdade)
1. Home: entrada da moeda (some até ~1,5 s após a navegação; "Pular" funciona; não aparece de novo na sessão; não aparece com movimento reduzido).
2. Busca: `/` abre, setas navegam (`aria-activedescendant`), Enter abre, Esc limpa e depois fecha, "calsa" acha a calça.
3. Coleção: filtro de cor + tamanho, ordenação, busca sem resultado, limpar, gaveta de filtros no celular, URL atualizada.
4. Produto: trocar cor (aviso de cor sem foto na Blusa Marrom), validar tamanho, adicionar (voo + gaveta), frete com CEP válido e `00000-000` (erro + tentar de novo), zoom, barra fixa no celular, `?id=` inválido.
5. Sacola: cupom inválido e `DEMO10`, frete escolhido mantido ao mudar quantidade, remover + Desfazer.
6. Checkout: erros por campo, dados de exemplo, frete obrigatório, pagamento obrigatório, confirmação, sacola limpa, pedido salvo.
7. Rastreio `UR-DEMO-0001` + "Simular próxima etapa"; conta (apelido, apagar dados atualiza contadores); favoritos (remover + desfazer); contato (abre WhatsApp).

## Revisão visual
Tire capturas em 390 e 1440 px e **olhe** para elas. Em captura de página inteira, cabeçalho fixo, link "Pular para o conteúdo" e WhatsApp flutuante podem aparecer no meio: é efeito da captura, confira com captura da janela.

## Regras de conteúdo e segurança (checar no diff)
- Sem `innerHTML`/`insertAdjacentHTML` com dados; sem chaves, tokens, analytics, cookies, CDNs.
- Nenhum pedido de cartão, CVV, CPF ou dado pessoal real; formulários avisam "use dados fictícios".
- Nada inventado (medidas, políticas, promoções, avaliações, prazos reais).
- Textos em português do Brasil.
