---
name: roma-motion
description: Use ao criar ou mudar animações da loja Use Roma (entrada "moeda Roma", revelações por rolagem, parallax, inclinação, gavetas, microinterações). Garante os limites do guia (entrada ≤ 1,5 s, gaveta 200–350 ms, inclinação 4–6°), prefers-reduced-motion e as saídas de segurança sem JS.
---

# Movimento na Use Roma

Arquivos: `css/motion.css` (camada `motion`), `js/motion.js`, `css/tokens.css` (durações e curvas).

## Regras
1. Anime só `transform`, `opacity` e `clip-path` (e `translate`/`scale`/`rotate`). Nada de `top/left/width/height`.
2. Nunca atrase a compra: CTA, preço e sacola funcionam durante qualquer animação.
3. Sem sequestro de rolagem: efeitos ligados à rolagem só leem `scrollY` (listener `passive` + rAF via `onScroll` em motion.js).
4. `prefers-reduced-motion: reduce` deixa tudo estático (bloco no fim de `motion.css`) e `motion.js` não liga parallax/inclinação/letreiro.
5. Todo estado inicial escondido precisa de saída de segurança em CSS para quando o JS falhar
   (padrão: `html.js:not(.motion-ready) … { animation: ur-reveal-failsafe 1ms linear 2500ms forwards }`).
6. Limites do guia: entrada da logo ≤ 1,5 s e pulável (botão, clique, Esc, rolagem); gaveta/sacola 200–350 ms
   (`--dur-3` = 320 ms); zoom de card 1,03; inclinação 4–6° só com `(hover: hover) and (pointer: fine)`.

## Ferramentas prontas
- `data-reveal` · `data-reveal="fade"` · `data-reveal="mask"` (cortina + zoom da foto) · `data-reveal-group` (escalona filhos com `--i`).
- `data-parallax="0.08"` no elemento **interno** de um contêiner com `overflow: hidden` (deixe sobra: `inset: -6% 0`).
- `data-tilt="4"` (graus máximos). Não coloque no mesmo elemento de `data-reveal="mask"` (as duas usam `transition`).
- `data-statement` (palavras acendem de `--muted` para `--ink`: o contraste fica AA o tempo todo).
- `data-coin` (moeda 3D `.coin3d` que gira com a rolagem), `data-marquee="0.45"` (letreiro ligado à rolagem).
- `Roma.motion.refresh(raiz)` depois de inserir conteúdo com esses atributos. `Roma.motion.flyToCart(img)`.

## Armadilhas conhecidas
- O Chrome aplica o `clip-path` do próprio alvo no IntersectionObserver: `data-reveal="mask"` é observado pelo **pai** (já tratado em `motion.reveal`).
- Camadas: `motion` vem depois de `pages`. Propriedades de layout (ex.: `display` do `.wordmark`) ficam na página, não em `motion.css`.
- A entrada mede o tempo desde o início da navegação (`performance.now()`); em carga lenta (> 800 ms) ela é pulada em vez de aparecer cortada.

## Como verificar
Rode o roteiro `roma-qa`. Para a entrada: medir dentro da página quando `#intro` sai do DOM (deve ser ~1,5 s após a navegação) e testar com `reducedMotion: 'reduce'` no Playwright.
