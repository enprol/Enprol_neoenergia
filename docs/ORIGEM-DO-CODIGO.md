# Origem do código

Toda peça trazida do sistema da INFRA (`enprol/infra`, área de trabalho `Documents\Pagina Infra`) entra aqui.
Serve para saber, quando algo for corrigido lá, se vale trazer para cá (e vice-versa).

| Data | Arquivo aqui | Veio de (INFRA) | Commit de lá | O que mudou |
|---|---|---|---|---|
| 02/12/2026 | `identidade/logo-enprol.jpg`, `campo/logo-enprol.jpg` | `app-html/src/js/088-ccu-tabela-glebas.js` (constante `LOGO_ENPROL`) | `37b996d` | extraído do base64 |
| 02/12/2026 | `campo/index.html` (ideias, não código) | `app-html/campo.html`, `campo-sw.js` | `37b996d` | reescrito: IndexedDB no lugar de localStorage, formulário declarativo, GPS/EXIF/hash por foto, exportação .zip; mesma estratégia de service worker (rede primeiro, cache de reserva) |
| 02/12/2026 | `campo/municipios.js` | `app-html/dados/municipios-ibge.js` (IBGE, 5.571 municípios) | `ce74a19` | sem mudança |
| 02/12/2026 | `campo/malhas/*.json` | — (novo; IBGE, API de malhas v3) | — | gerado por `ferramentas/malhas-ibge.js` |
| 10/12/2026 | `escritorio/docpdf.js` | `app-html/src/js/097-docpdf-motor-de-documento-pdf.js` (DOCPDF) | `be9138c` | cópia enxuta: mesmos tokens de página, cabeçalho, rodapé (endereços ENPROL), tópico, tabela e figura; sem capa DESP; logo do contratante = NEOENERGIA; fonte helvetica (sem Carlito); `documento()` com fluxo e quebra de página |
| 10/12/2026 | `escritorio/index.html` (ideias) | `app-html/campo-mapa.html` | `a018303` | mesma solução: página estática, satélite Esri (World_Imagery + rótulos) via Leaflet; jsPDF 2.5.1 do mesmo CDN com o mesmo SRI |
| 18/12/2026 | `escritorio/carimbo.js` (parte central) | `app-html/src/js/130-*` (leitura do carimbo da câmera por OCR) | `2c47601` | trecho de `var UA = 6378137.0` até antes de `function gravarGps(` copiado **sem mudança** (UTM↔geográfica, recorte do carimbo, votação das leituras, correção de dígito pela mediana, zona); acrescentado aqui: `interpretar` (UTM, decimal e GMS digitados; hemisfério pelo N), terceira passada na faixa inteira e `CARIMBO.ler` |
| 18/12/2026 | `escritorio/mapa.js` (ideias) | `app-html/src/js/130-*`, `campo-mapa.html` | `2c47601` | alfinete em gota com número e cor do grupo, lista de fotos ao lado do mapa, "Digitar/Corrigir" coordenada; reescrito; correção manual guardada em registro que só cresce |
| 18/12/2026 | `campo/index.html` (exportação) | `app-html/campo.html` (compartilhar a ficha) | `2c47601` | só a lição: o Android não aceita `.zip` no compartilhamento e o iPhone apaga o arquivo temporário ao fechar a folha — aqui o pacote é **salvo** no aparelho e anexado no WhatsApp como Documento |
| 18/12/2026 | `campo/index.html` (envio e visual) | `app-html/campo.html` | `faa8012` | envio: arquivo pronto antes do toque, diálogo próprio (sem `confirm`), tipo de arquivo que o Android aceita (.zip.txt aqui; .txt lá); visual: `svg()` com os mesmos ícones de linha, bolinha de internet, barra de progresso, aviso de instalar, "Ir ao primeiro campo vazio", cartão "Revisão e envio", botão verde "Enviar ficha" |
| 18/12/2026 | `campo/mapa.html` | `app-html/campo-mapa.html` | `faa8012` | mesmo CSS e mesma estrutura (painel, legenda, botões, GPS, satélite Esri); trocado o conteúdo: em vez de km de estaca e CTD, torre mais próxima, eixo, faixa e subestação da NEO, e as fichas deste celular; dados de `projeto/neo-projeto.json` |
