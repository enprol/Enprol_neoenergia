# CONTEXTO — Cadastros NEOENERGIA

> Estado atual, curto (≤ 8 KB). Reescrito, nunca acumulado.

02/12/2026: **ficha de campo de celular (formulário v2)** em `campo/` (pré-cadastro, a partir do PDF do Fernando). Só local: sem push, sem publicação.

## Onde estamos
- Decisão: página e repositório próprios, separados da INFRA (`docs/ARQUITETURA.md`).
- `campo/`: `index.html` (motor), `formulario.js` (perguntas — mudar aqui), `pacote.js` (exporta e importa o .zip; o escritório usa o mesmo), `sw.js`, `manifest.webmanifest`, `icone.svg`, `logo-enprol.jpg`.
- Especificação e decisões: `docs/CAMPO.md`. Perguntas em aberto lá no §4.
- Testado no navegador do computador (375 px): escolhas, condicionais, CPF, lista de pessoas, foto, persistência, .zip.
  **Não testado ainda:** celular de verdade, GPS real, funcionamento offline (o service worker só roda em HTTPS ou localhost real).

## Testes
`node --test test/pacote.test.js` (ida e volta do pacote, adulteração, zip recompactado).

## Testar no computador
`node <servidor estático> campo` na porta 3101 (qualquer servidor de arquivos serve). Abrir `http://127.0.0.1:3101/`.

## Próximos passos
1. Fernando confere a ficha e responde `docs/CAMPO.md` §4.
2. Com OK: push e GitHub Pages (`https://enprol.github.io/Enprol_neoenergia/campo/`) para abrir no celular e instalar.
3. Teste em campo (Android e iPhone): GPS, fotos, offline, exportação pelo WhatsApp.
4. Aba Campo no escritório: importar o .zip com `PACOTE_CAMPO.ler` (pronto e testado), ver fotos no mapa, pendências.
5. Decidir o servidor (`docs/ARQUITETURA.md` §5). Base: `Z:\#Banco_de_dados_Neoenergia` (vazia; gravar só com OK).

## Confidencial
TR e análise em `_privado/` (fora do git). Repositório público: nada de dados reais.
