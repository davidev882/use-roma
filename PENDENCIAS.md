# Pendências — Use Roma

Itens que dependem da loja ou ficaram combinados para depois. Nada disso foi inventado no site:
onde falta informação, a página mostra um aviso de pendência e oferece o WhatsApp.

## 1. Informações que a loja precisa enviar

| # | Item | Onde aparece hoje | O que falta |
|---|---|---|---|
| 1 | **Autorização das fotos e da logo** | Todo o site | Confirmar por escrito que as fotos e a logo tiradas da loja atual podem ser usadas (licença registrada como "confirmar" em `assets/manifest.json`). |
| 2 | **Política de trocas e devoluções** | `politicas.html#trocas`, produto, contato | Prazo, estado da peça, como solicitar, quem paga o frete. Hoje só citamos o direito de arrependimento (CDC, art. 49). |
| 3 | **Envio** | `politicas.html#envio` | Prazo de postagem, transportadoras, regiões atendidas, frete grátis (se houver). |
| 4 | **Tabela de medidas** | Guia de medidas no produto | Medidas reais por peça e tamanho (o campo `sizeChart` está vazio em todos os produtos). |
| 5 | **Cuidados com as peças** | — | Instruções de lavagem por material (não exibimos nada para não inventar). |
| 6 | **E-mail e endereço** | `contato.html` | A loja atual só informa WhatsApp e Instagram. |
| 7 | **Fotos da Blusa Bordada nas cores Marrom e Caramelo** | Produto e adição rápida | Na loja atual todas as cores apontam para a foto amarela; o site avisa "Ainda sem foto da cor…". |
| 8 | **Categorias** | Menu, coleção, home | Criadas a partir dos nomes (Bodies, Batas e blusas, Camisas, Calças). Confirmar nomes e agrupamento. |
| 9 | **Regras de parcelamento** | Produto (Ver parcelas), políticas | Valores copiados da loja (Nuvem Pago, com juros). Confirmar parcelas e se há desconto no Pix. |
| 10 | **Dados legais** | Rodapé | Razão social e CNPJ para o rodapé da versão real. |
| 11 | **Política de privacidade (LGPD)** | `politicas.html#privacidade` | Texto oficial para a versão real. |

## 2. Etapa final combinada: pagamento e integração

- **Pagamento real:** escolher o caminho (checkout hospedado da Nuvemshop / Nuvem Pago é o mais seguro para
  site estático). O adaptador `nuvemshop` em `js/services.js` já existe como esboço e hoje responde "não
  configurado". **Nunca** colocar tokens ou chaves no front-end.
- **Catálogo e estoque ao vivo:** hoje `js/products.js` é uma cópia da loja (11/12/2026). Para sincronizar,
  avaliar a API da Nuvemshop (exige habilitação, token no servidor e CORS), ou regenerar o arquivo
  periodicamente (roteiro em `.claude/skills/roma-assets`).
- **Frete real:** trocar o adaptador `mock` de `quoteShipping` pela cotação da plataforma/transportadora.
- **Rastreio e conta reais:** dependem da plataforma (hoje são demonstração, sem login).
- **Newsletter:** hoje só valida. Escolher a ferramenta (exige aprovação, por envolver dados pessoais).

## 3. Antes de publicar a versão real

- [ ] Remover `noindex` em `_dev/partials/head.html` e rodar `node _dev/sync-html.js`.
- [ ] Trocar `mode: 'demo'` em `js/config.js` quando houver integrações reais (e revisar todos os textos "demonstração").
- [ ] Revisar `js/config.js` (contato, vantagens, formas de pagamento).
- [ ] Não publicar as pastas `_originais/` (125 MB) e `_dev/`.
- [ ] Rodar o roteiro de QA (`.claude/skills/roma-qa`).

## 4. Pendências do processo

- **Auditoria das referências:** a captura de WePink e Zara foi interrompida pelo limite de uso antes do
  relatório final; a da Dethalie tem medições de interação salvas. Detalhes em `docs/AUDITORIA.md`.
  Recomendado refazer só a síntese (as capturas brutas estão guardadas).
- **Testes em aparelhos reais:** a verificação foi feita no Chrome (Playwright) nas 5 larguras do guia. Vale
  conferir em iPhone (Safari) e Android antes de publicar.
