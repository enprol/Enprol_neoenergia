# CONTEXTO — Cadastros NEOENERGIA

> Estado atual, curto (≤ 8 KB). Reescrito, nunca acumulado.

18/12/2026: **ficha v8** e **escritório v2**, só local (sem push). Em produção ainda está a v7 (commit ec6bd3a, publicado 10/12).
- Ficha v8: Empreendimento em lista; Matrícula saiu da Parte 1 (fica em Imóvel); "Mesmo de correspondência" no endereço do
  imóvel; CAR/SIGEF = Possui/Não possui + observação opcional; **exportação em dois passos** (montar e conferir o .zip → salvar no
  celular → anexar no WhatsApp como Documento). Causa do "arquivo não está mais no telefone": arquivo temporário do compartilhamento
  apagado pelo iPhone (`docs/CAMPO.md` §11). Fichas antigas migram sozinhas, com histórico.
- Escritório v2: resumo e índice na aba Ficha; **mapa das fotos** com alfinetes (coordenada do EXIF, do GPS ou **lida do carimbo da
  foto por OCR**, corrigível à mão com registro); camadas do QGIS do contrato; **Relatório de campo (PDF)** em papel timbrado
  ENPROL/NEOENERGIA com mapa de localização e relatório fotográfico. Corrigido erro de sintaxe em `docpdf.js` que impedia
  **todos** os PDFs na versão publicada.

## Onde estamos
- Decisão: página e repositório próprios, separados da INFRA (`docs/ARQUITETURA.md`).
- `campo/` (ficha de celular, https://enprol.github.io/Enprol_neoenergia/campo/ — push em `main` publica em ~1 min):
  `index.html` (motor; IndexedDB `neo-campo` v2 com loja `pacotes`), `formulario.js` (perguntas, `EMPREENDIMENTOS`,
  `MIGRAR_RESPOSTAS`), `pacote.js` (escreve e lê o .zip; o escritório usa o mesmo), `municipios.js`, `malhas/`,
  `sw.js` (cache `neo-campo-v10`). Especificação: `docs/CAMPO.md`.
- `escritorio/`: `index.html`, `escritorio.js` (importar, fila, abas, conferência; IndexedDB `neo-escritorio` v2 com lojas
  `coordenadas` e `camadas`), `mapa.js` (mapa das fotos, mapa do PDF, camadas), `carimbo.js` (OCR do carimbo, cópia de INFRA js/130),
  `relatorios.js`, `docpdf.js`, `logos.js` (logos embutidos), `exemplo.js`. Especificação: `docs/ESCRITORIO.md`.
- Camadas QGIS: `py ferramentas/camadas-qgis.py "<.qgz>"` → `_privado/camadas/NEO_camadas.js` (522 feições, nomes de proprietários:
  **nunca publicar**). Base só lida: pasta `#Arquivos_QGIS` do contrato, projeto `ENP_NEO-IV_COREMAS-E-CAJAZEIRAS.qgz`.
- Testado (18/12, navegador): migração v6→v8, lista, mesmo endereço (copia, acompanha, desmarca), montar pacote (painel de envio);
  escritório com exemplo fictício: OCR = EXIF nas 3 fotos com as duas (0 m), 6/6 no mapa, camadas, PDF completo (8 páginas)
  conferido página a página, mapa do PDF sobre a linha real.
  **Não testado:** celular de verdade (salvar + WhatsApp no Android e iPhone), OCR em fotos reais, abrir por `file://`.

## Testes
`node --test test/pacote.test.js` (ida e volta do pacote, adulteração, zip recompactado).

## Testar no computador
`.claude/launch.json` → `neo-site` serve a raiz na porta 3102: `http://127.0.0.1:3102/campo/` e `/escritorio/`.

## Próximos passos
1. Fernando confere v8 / escritório v2; push com OK (publica as duas; a versão publicada hoje não gera PDF).
2. Teste em campo (Android e iPhone): salvar o pacote, anexar no WhatsApp como Documento, importar no escritório.
3. Recebimento no servidor: gravar na base Z: (nome = hash, origem, revisões) para todas as máquinas verem a mesma fila. Só com OK.
4. Perguntas em aberto da ficha: `docs/CAMPO.md` §4.

## Confidencial
TR, análise e camadas QGIS convertidas em `_privado/` (fora do git). Repositório público: nada de dados reais (exemplos fictícios).
