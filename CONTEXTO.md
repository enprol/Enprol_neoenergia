# CONTEXTO — Cadastros NEOENERGIA

> Estado atual, curto (≤ 8 KB). Reescrito, nunca acumulado.

02/12/2026: **ficha de campo de celular v1** em `campo/` (pré-cadastro, a partir do PDF do Fernando). Só local: sem push, sem publicação.

## Onde estamos
- Decisão: página e repositório próprios, separados da INFRA (`docs/ARQUITETURA.md`).
- `campo/`: `index.html` (motor), `formulario.js` (perguntas — mudar aqui), `sw.js`, `manifest.webmanifest`, `icone.svg`, `logo-enprol.jpg`.
- Especificação e decisões: `docs/CAMPO.md`. Perguntas em aberto lá no §4.
- Testado no navegador do computador (375 px): escolhas, condicionais, CPF, lista de pessoas, foto, persistência, .zip.
  **Não testado ainda:** celular de verdade, GPS real, funcionamento offline (o service worker só roda em HTTPS ou localhost real).

## Testar no computador
`node <servidor estático> campo` na porta 3101 (qualquer servidor de arquivos serve). Abrir `http://127.0.0.1:3101/`.

## Próximos passos
1. Fernando confere a ficha e responde `docs/CAMPO.md` §4.
2. Com OK: push e GitHub Pages (`https://enprol.github.io/Enprol_neoenergia/campo/`) para abrir no celular e instalar.
3. Teste em campo (Android e iPhone): GPS, fotos, offline, exportação pelo WhatsApp.
4. Aba Campo no escritório: importar o .zip, ver fotos no mapa, pendências.
5. Decidir servidor e pasta da base no Z: (`docs/ARQUITETURA.md` §5).

## Confidencial
TR e análise em `_privado/` (fora do git). Repositório público: nada de dados reais.
