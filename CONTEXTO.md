# CONTEXTO — Cadastros NEOENERGIA

> Estado atual, curto (≤ 8 KB). Reescrito, nunca acumulado.

18/12/2026 (tarde): **envio pelo WhatsApp refeito como o campo da INFRA** (só local, sem push). A v8 publicada (65d82c5) ainda
tem o envio em dois passos, que não funcionou no uso. Agora: arquivo montado e conferido sozinho ao abrir Encerrar; botão verde
**Enviar ficha** abre o compartilhar no mesmo toque; pendências em diálogo próprio (sem `confirm`); no Android o .zip vai como
`.zip.txt` (o Chrome não compartilha .zip; a INFRA faz o mesmo com .txt) e o escritório importa os dois (`docs/CAMPO.md` §11).
Visual alinhado ao campo da INFRA (ícones de linha, bolinha de internet, progresso, aviso de instalar, revisão e envio).
**Mapa de campo** novo (`campo/mapa.html`, desenho do `campo-mapa.html` da INFRA): torre mais próxima, eixo, dentro/fora da faixa,
fichas do celular (§12). Corrigido no conversor do QGIS: coordenada das torres (comentário no meio da linha) e eixo das camadas
Ver.03 (vinha como faixa; afetava também o mapa do PDF do escritório).
Antes (16/12, publicado): ficha v8 (empreendimento em lista, sem matrícula na Parte 1, "mesmo de correspondência", CAR/SIGEF
possui/não possui) e escritório v2 (mapa das fotos com OCR do carimbo, camadas QGIS, relatório de campo em PDF).

## Onde estamos
- Decisão: página e repositório próprios, separados da INFRA (`docs/ARQUITETURA.md`).
- `campo/` (ficha de celular, https://enprol.github.io/Enprol_neoenergia/campo/ — push em `main` publica em ~1 min):
  `index.html` (motor; IndexedDB `neo-campo` v2 com loja `pacotes`), `formulario.js` (perguntas, `EMPREENDIMENTOS`,
  `MIGRAR_RESPOSTAS`), `pacote.js` (escreve e lê o .zip; o escritório usa o mesmo), `municipios.js`, `malhas/`,
  `mapa.html` (mapa de campo), `projeto/neo-projeto.json` (projeto da linha, público), `sw.js` (cache `neo-campo-v11`). Especificação: `docs/CAMPO.md`.
- `escritorio/`: `index.html`, `escritorio.js` (importar, fila, abas, conferência; IndexedDB `neo-escritorio` v2 com lojas
  `coordenadas` e `camadas`), `mapa.js` (mapa das fotos, mapa do PDF, camadas), `carimbo.js` (OCR do carimbo, cópia de INFRA js/130),
  `relatorios.js`, `docpdf.js`, `logos.js` (logos embutidos), `exemplo.js`. Especificação: `docs/ESCRITORIO.md`.
- Camadas QGIS: `py ferramentas/camadas-qgis.py "<.qgz>"` → `_privado/camadas/NEO_camadas.js` (522 feições, nomes de proprietários:
  **nunca publicar**) e `campo/projeto/neo-projeto.json` (343 feições, só a linha: público). Base só lida: pasta `#Arquivos_QGIS` do contrato, projeto `ENP_NEO-IV_COREMAS-E-CAJAZEIRAS.qgz`.
- Testado (18/12, navegador): migração v6→v8, lista, mesmo endereço (copia, acompanha, desmarca), montar pacote (painel de envio);
  escritório com exemplo fictício: OCR = EXIF nas 3 fotos com as duas (0 m), 6/6 no mapa, camadas, PDF completo (8 páginas)
  conferido página a página, mapa do PDF sobre a linha real.
  **Não testado:** celular de verdade (salvar + WhatsApp no Android e iPhone), OCR em fotos reais, abrir por `file://`.

## Testes
`node --test test/pacote.test.js` (ida e volta do pacote, adulteração, zip recompactado).

## Testar no computador
`.claude/launch.json` → `neo-site` serve a raiz na porta 3102: `http://127.0.0.1:3102/campo/` e `/escritorio/`.

## Próximos passos
1. Fernando confere o novo envio e o mapa de campo; push com OK. Depois, testar no celular: Enviar ficha → WhatsApp → baixar no
   computador → importar no escritório (Android manda `.zip.txt`).
2. Teste em campo (Android e iPhone): salvar o pacote, anexar no WhatsApp como Documento, importar no escritório.
3. Recebimento no servidor: gravar na base Z: (nome = hash, origem, revisões) para todas as máquinas verem a mesma fila. Só com OK.
4. Perguntas em aberto da ficha: `docs/CAMPO.md` §4.

## Confidencial
TR, análise e camadas QGIS convertidas em `_privado/` (fora do git). Repositório público: nada de dados reais (exemplos fictícios).
