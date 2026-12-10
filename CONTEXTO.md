# CONTEXTO — Cadastros NEOENERGIA

> Estado atual, curto (≤ 8 KB). Reescrito, nunca acumulado.

10/12/2026: atividades de campo começando. **Ficha v7**: Empreendimento virou lista fechada (uma ou mais) com os 4 empreendimentos.
**Nova página `escritorio/`**: recebimento e conferência das fichas (importar .zip, ver, mapa, PDFs, baixar). Só local, ainda sem push.

## Onde estamos
- Decisão: página e repositório próprios, separados da INFRA (`docs/ARQUITETURA.md`).
- `campo/` (ficha de celular, publicada em https://enprol.github.io/Enprol_neoenergia/campo/ — push em `main` publica em ~1 min):
  `index.html` (motor), `formulario.js` (perguntas e `EMPREENDIMENTOS` — mudar aqui), `pacote.js` (escreve e lê o .zip; o escritório
  usa o mesmo), `municipios.js`, `malhas/`, `sw.js` (cache `neo-campo-v9`). Especificação: `docs/CAMPO.md`.
- `escritorio/` (recebimento): `index.html` (tela), `escritorio.js` (importar, fila, abas, conferência, IndexedDB `neo-escritorio`),
  `relatorios.js` (PDF ficha / fotográfico / documentos), `docpdf.js` (moldura copiada do DOCPDF da INFRA), `exemplo.js` (fichas
  fictícias). Especificação: `docs/ESCRITORIO.md`. Dados só no navegador da máquina; nada vai para servidor nem para Z:.
- Testado no navegador (1440 px e 375 px): ficha v7 (marcar várias, migração de texto antigo), escritório com exemplo fictício
  (importar, recusar pacote adulterado, reenvio, revisões, fotos, mapa, situação persistindo, PDFs conferidos página a página).
  **Não testado ainda:** .zip real vindo de celular, celular de verdade, pré-visualização de PDF fora do Chrome/Edge.

## Testes
`node --test test/pacote.test.js` (ida e volta do pacote, adulteração, zip recompactado).

## Testar no computador
`.claude/launch.json` → `neo-site` serve a raiz na porta 3102: `http://127.0.0.1:3102/campo/` e `/escritorio/`.

## Próximos passos
1. Fernando confere a ficha v7 e a página do escritório; push (publica as duas) com OK.
2. Teste em campo (Android e iPhone): GPS, fotos, offline, exportação pelo WhatsApp → importar no escritório.
3. Recebimento no servidor: gravar na base `Z:\#Banco_de_dados_Neoenergia` (nome = hash, origem, revisões) para todas as máquinas
   verem a mesma fila. Decidir o servidor (`docs/ARQUITETURA.md` §5). Gravar só com OK.
4. Perguntas em aberto da ficha: `docs/CAMPO.md` §4.

## Confidencial
TR e análise em `_privado/` (fora do git). Repositório público: nada de dados reais (exemplos só fictícios).
