# CONTEXTO — Cadastros NEOENERGIA

> Estado atual, curto (≤ 8 KB). Reescrito, nunca acumulado.

02/12/2026: **ficha de campo de celular (formulário v4)** em `campo/` (pré-cadastro, a partir do PDF do Fernando). **Publicada** em https://enprol.github.io/Enprol_neoenergia/campo/ (GitHub Pages, push em `main` publica em ~1 min).

## Onde estamos
- Decisão: página e repositório próprios, separados da INFRA (`docs/ARQUITETURA.md`).
- `campo/`: `index.html` (motor), `formulario.js` (perguntas — mudar aqui), `pacote.js` (exporta e importa o .zip; o escritório usa o mesmo), `municipios.js` (IBGE por UF), `malhas/` (limites IBGE para o GPS achar UF/município; `ferramentas/malhas-ibge.js`), `sw.js`, `manifest.webmanifest`, `icone.svg`, `logo-enprol.jpg`.
- Corrigir/complementar: importar o .zip no celular → revisão N (`docs/CAMPO.md` §6).
- Especificação e decisões: `docs/CAMPO.md`. Perguntas em aberto lá no §4.
- Testado no navegador do computador (375 px): escolhas, condicionais, CPF, lista de pessoas, foto, persistência, .zip.
  No endereço publicado o service worker ativa (offline). **Não testado ainda:** celular de verdade, GPS real, instalação.

## Testes
`node --test test/pacote.test.js` (ida e volta do pacote, adulteração, zip recompactado).

## Testar no computador
`node <servidor estático> campo` na porta 3101 (qualquer servidor de arquivos serve). Abrir `http://127.0.0.1:3101/`.

## Próximos passos
1. Fernando confere a ficha e responde `docs/CAMPO.md` §4.
3. Teste em campo (Android e iPhone): GPS, fotos, offline, exportação pelo WhatsApp.
4. Aba Campo no escritório: importar o .zip com `PACOTE_CAMPO.ler` (pronto e testado), ver fotos no mapa, pendências.
5. Decidir o servidor (`docs/ARQUITETURA.md` §5). Base: `Z:\#Banco_de_dados_Neoenergia` (vazia; gravar só com OK).

## Confidencial
TR e análise em `_privado/` (fora do git). Repositório público: nada de dados reais.
