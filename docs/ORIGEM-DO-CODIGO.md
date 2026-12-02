# Origem do código

Toda peça trazida do sistema da INFRA (`enprol/infra`, área de trabalho `Documents\Pagina Infra`) entra aqui.
Serve para saber, quando algo for corrigido lá, se vale trazer para cá (e vice-versa).

| Data | Arquivo aqui | Veio de (INFRA) | Commit de lá | O que mudou |
|---|---|---|---|---|
| 02/12/2026 | `identidade/logo-enprol.jpg`, `campo/logo-enprol.jpg` | `app-html/src/js/088-ccu-tabela-glebas.js` (constante `LOGO_ENPROL`) | `37b996d` | extraído do base64 |
| 02/12/2026 | `campo/index.html` (ideias, não código) | `app-html/campo.html`, `campo-sw.js` | `37b996d` | reescrito: IndexedDB no lugar de localStorage, formulário declarativo, GPS/EXIF/hash por foto, exportação .zip; mesma estratégia de service worker (rede primeiro, cache de reserva) |
| 02/12/2026 | `campo/municipios.js` | `app-html/dados/municipios-ibge.js` (IBGE, 5.571 municípios) | `ce74a19` | sem mudança |
| 02/12/2026 | `campo/malhas/*.json` | — (novo; IBGE, API de malhas v3) | — | gerado por `ferramentas/malhas-ibge.js` |
