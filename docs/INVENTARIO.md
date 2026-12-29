# Inventário — Use Roma (demonstração)

## Produtos (`js/products.js`, cópia da loja em 11/12/2026)

| Peça | Preço | Categoria | Fotos | Variantes (estoque) |
|---|---|---|---|---|
| Body Poá | R$ 49,90 | Bodies | 4 | Branco 3 · Marrom 3 · Preto 3 |
| Body Viena | R$ 59,90 | Bodies | 4 | Branco 3 · Amarelo 3 · Preto 3 · Rosa 3 |
| Bata Bali | R$ 59,90 | Batas e blusas | 2 | Único 6 |
| Camisa Listrada Linho | R$ 79,90 | Camisas | 2 | Azul e Rosa × P/M/G (estoque não controlado pela loja; limite de 10 na demo) |
| Bata Peplum Renda | R$ 89,90 | Batas e blusas | 3 | Único 6 |
| Calça Balloon Sarja | R$ 139,90 | Calças | 3 | P 3 · M 3 · G 2 |
| Blusa Curta Manga Longa Bordada | R$ 89,90 | Batas e blusas | 5 | Amarelo P4/M4/G1 · Marrom P4/M4/G0 · Caramelo P4/M4/G0 |

## Imagens (`assets/`, detalhes e SHA-256 em `assets/manifest.json`)

| Grupo | Conteúdo | Tamanho |
|---|---|---|
| `assets/products/` | 23 fotos de produto · AVIF 400–1200 e WebP 400–2000 px · prévia desfocada e cor média | 38 MB |
| `assets/banners/` | 4 fotos editoriais (hero e looks) · AVIF/WebP 640–2000 px | 9,3 MB |
| `assets/logo/` | Logo em WebP (160–1024) e PNG (256, 512) | 160 KB |
| `assets/icons/` | Favicons e ícones de app | 84 KB |
| `assets/fonts/` | Zalando Sans Expanded e Zalando Sans (variáveis, OFL) | 180 KB |
| `_originais/` | Originais 4284×5712 (não publicar) | 125 MB |

## Funcionalidades × estados

| Funcionalidade | Carregando | Vazio | Erro / tentar de novo | Indisponível | Sucesso |
|---|---|---|---|---|---|
| Coleção (filtros, ordem, busca) | esqueleto | "Nenhuma peça…" + limpar filtros | "Tentar de novo" | selo Esgotado | contagem anunciada |
| Busca rápida | — | sugestões e lançamentos | ajuda no WhatsApp | "Esgotado" no item | setas + Enter |
| Produto | esqueleto | "Peça não encontrada" + sugestões | — | tamanho desabilitado, CTA "Esgotado" | voo até a sacola + gaveta |
| Frete por CEP | "Calculando…" | — | CEP inválido / serviço fora + tentar de novo | — | opções fictícias |
| Sacola / gaveta | — | sacola vazia + sugestões | estoque limitado avisado | peça esgotada bloqueia finalizar | desfazer remoção |
| Cupom | botão carregando | — | cupom inválido | — | desconto aplicado |
| Checkout | botão carregando | sacola vazia | resumo de erros por campo | peça esgotada | pedido fictício + confirmação |
| Rastreio | "Buscando…" | instrução | pedido não encontrado + exemplo | — | linha do tempo + simular etapa |
| Favoritos | — | sugestões | — | selo Esgotado | remover com desfazer |
| Newsletter / contato | botão carregando | — | e-mail/mensagem inválidos | — | confirmação (nada enviado) |

## Movimento

| Efeito | Onde | Duração |
|---|---|---|
| Entrada "moeda Roma" (rotação 3D, borda dourada, brilho, voo até o cabeçalho) | Home, 1ª visita da sessão | ≤ 1,5 s, pulável |
| Cortina nas fotos + letras do logotipo subindo | Hero | 1,1–2,4 s (escalonado) |
| Letreiro que corre com a rolagem | Home | ligado à rolagem |
| Revelação por máscara e por subida | Seções, cards, looks | 0,9–1,25 s |
| Parallax leve | Hero e looks | ligado à rolagem |
| Inclinação 3D (mouse) | Categorias, coleção completa | 0,12–0,5 s |
| Frase que acende + moeda 3D que gira | Nossa história | ligado à rolagem |
| Gaveta/folha/modal | Sacola, menu, filtros, adição rápida, parcelas | 220–320 ms |
| Voo até a sacola + contador pulsando | Adicionar à sacola | 620 ms |
| Selo/moeda girando + check | Pedido confirmado | 1,2 s |

Com "reduzir movimento" ativo, tudo fica estático e a entrada não aparece.
