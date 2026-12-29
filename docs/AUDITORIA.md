# Auditoria — loja atual e referências

Base: captura com REA (navegador real) da loja atual em 11/12/2026 e capturas das referências.
Cada referência tem um papel definido pelo guia: **Zara** só fotografia, **WePink** estrutura comercial,
**Dethalie** UI/UX e entrada 3D/movimento. Nada de código, marca ou foto das referências foi copiado.

## 1. Loja atual (useroma2.lojavirtualnuvem.com.br — Nuvemshop)

### O que foi extraído e usado
- **Catálogo completo:** 7 produtos (1 não aparecia na home), variantes reais (cor/tamanho), estoque, preços
  em centavos, parcelamento (Nuvem Pago) e fotos originais em 4284×5712.
- **Identidade:** logo circular (disco lilás `#D89CCC`, letras douradas), lilás do título do hero,
  fontes do tema (Zalando Sans Expanded / Zalando Sans, licença OFL), texto "Seu novo look favorito está aqui!".
- **Contato:** WhatsApp (31) 99588-5039 e Instagram @useroma__ (únicos canais informados).
- **Pagamento:** Pix + 8 bandeiras de cartão.

### Problemas encontrados (e como o novo site resolve)
| Problema | Solução |
|---|---|
| Marcadores do tema sem dados: "R$ 0,00", "0% OFF", "Última peça!", "Seu texto aqui" | Nunca renderizados. Selo de estoque só com estoque real ≤ 2 (evita urgência artificial). |
| Todas as cores da Blusa Bordada usam a foto amarela | Aviso honesto "Ainda sem foto da cor…" (pendência registrada). |
| Sem políticas, tabela de medidas, cuidados, e-mail ou endereço | Página de políticas com o que é factual + avisos de pendência; guia de medidas só com "como medir" + WhatsApp. |
| Uma peça ausente da vitrine da home | Todas as peças na coleção, com busca e filtros. |
| Sem categorias navegáveis | Categorias derivadas dos nomes (a confirmar). |
| Fotos servidas no máximo em 1024 px | Originais recuperados; AVIF/WebP de 400 a 2000 px com prévia desfocada. |

## 2. Dethalie — UI/UX e movimento (medições salvas)

Observado com o navegador (timings lidos das animações em execução):
- **Gaveta do carrinho:** painel lateral de 448 px desliza em **150 ms** com escurecimento do fundo; total e
  "Finalizar compra" sempre visíveis.
- **Microinterações:** transições de **150 ms** com `cubic-bezier(0.4, 0, 0.2, 1)` em botões, tamanhos e FAQ
  (ícone "+" gira 45°).
- **Menu:** sublinhado que entra e sai em **450 ms** (some para a direita, volta da esquerda).
- **CTA:** ao passar o mouse, sobe 1 px, cresce 1% e a sombra aumenta.
- **Hero:** fundo em degradê e uma **palavra gigante ao fundo** que troca conforme a linha escolhida.
- **Tabela de tamanhos** com linhas selecionáveis (estado `aria-pressed`).

**Aplicado (com criação própria):** gaveta da sacola em 320 ms (faixa 200–350 ms do guia) com foco e
`aria-live`; sublinhado de menu que entra da esquerda; botões com preenchimento que varre; acordeões com
"+" que gira; logotipo gigante "USE ROMA" no hero e letreiro que corre com a rolagem; entrada 3D própria
("moeda Roma": o logo circular vira uma moeda dourada, gira, pousa e voa até o cabeçalho, em até 1,5 s).

## 3. WePink — estrutura comercial

A captura (home desktop/celular, menu e busca no celular) foi interrompida pelo limite de uso antes da
síntese; as capturas brutas estão guardadas. Do guia, aplicamos a estrutura comercial esperada:
barra de vantagens no topo, cabeçalho com busca/favoritos/sacola sempre à mão, categorias visuais logo após
o hero, vitrine de lançamentos com preço e botão visíveis, adição rápida sem sair da página, vantagens e
atendimento antes do rodapé.

## 4. Zara — fotografia

Captura de home e categorias também interrompida antes da síntese. Princípios aplicados (do guia): foto
grande e limpa como protagonista, proporção 3:4 consistente, pouco texto sobre a imagem, troca de foto ao
passar o mouse, grades de 2/3/4 colunas e páginas de produto com fotos grandes e miniaturas discretas.

## 5. Evidências

Capturas e medições brutas ficaram na pasta temporária da sessão (fora do projeto):
`research/useroma`, `research/dethalie` (2.465 arquivos, incluindo `explore-desktop/log.txt` e
`measures.json`), `research/wepink` e `research/zara`. Elas não fazem parte da entrega.
