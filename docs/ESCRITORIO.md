# Recebimento de Campo (escritório)

Versão 1, 10/12/2026. Página `escritorio/` (publicada em `https://enprol.github.io/Enprol_neoenergia/escritorio/` quando houver push).
Primeiro passo do recebimento: **ver e conferir** as fichas que chegam do celular. Não grava em servidor nem na base Z:.

## 1. O que faz
| Parte | O quê |
|---|---|
| Importar | Arrastar os `.zip` para a página ou "Importar .zip" (vários de uma vez). `PACOTE_CAMPO.ler` (o mesmo `campo/pacote.js` do celular) confere cada arquivo pelo SHA-256; pacote alterado, corrompido ou que não é ficha é **recusado**. Mesmo .zip de novo: "já estava aqui". |
| Fila (esquerda) | Uma linha por ficha (versão mais nova): cadastro, proprietário, município, data, empreendimentos (cores), situação, pendências. Filtro por empreendimento, por situação e busca. |
| Ficha | Todas as respostas na ordem do formulário (`campo/formulario.js`), obrigatórias em branco destacadas, lista de pendências, visitas e revisões. |
| Fotos / Documentos | Grade na numeração do celular (Foto 01…, Doc 01…), filtro por grupo; caixa de foto com observação, data, coordenada (EXIF) + UTM, nome original, hashes, aparelho; baixar uma ou todas (.zip com `LEIA-indice.csv`). |
| Mapa | Satélite Esri: ponto vistoriado (com raio de precisão) e fotos com coordenada no arquivo; clicar abre a foto. Sem ficha selecionada: painel geral (contagens por situação e por empreendimento, mapa de todas as fichas). |
| Rastreabilidade | Pacote recebido (arquivo, SHA-256, quando, quem, máquina), arquivos conferidos, envios da mesma ficha (revisões), registro da conferência, histórico do celular (em azul: o que mudou desde o envio anterior). |
| Relatórios | PDF da **ficha**, **relatório fotográfico** (2 fotos/página) e **documentos digitalizados** (1/página): pré-visualizar e baixar. Moldura do padrão da INFRA (`escritorio/docpdf.js`). Também: dados (JSON) e o pacote original como chegou. |
| Planilha | CSV (Excel, `;`) com uma linha por ficha: cadastro, empreendimentos, local, coordenada, ocupação, complexidade, proprietários, imóvel, contagens, pendências, revisão, situação, técnico, datas, SHA-256. |
| Conferência | Situação por ficha: Recebida → Em conferência → Conferida / Devolvida p/ correção (com o motivo). Cada mudança vai para um registro que só cresce (quando, quem, máquina, pacote). Nova revisão de uma ficha devolvida volta para "Recebida". |

## 2. Onde ficam os dados
Só no navegador da máquina (IndexedDB `neo-escritorio`): o `.zip` original de cada envio, inteiro, e o registro da conferência.
Nada é sobrescrito: reenvio da mesma ficha entra como outro pacote. **Outra máquina não vê** o que esta recebeu; limpar os dados
do navegador apaga a fila. É provisório até o servidor (`ARQUITETURA.md` §5).

## 3. Exemplo fictício
Botão "Exemplo fictício": duas fichas inventadas (Cajazeiras e Coremas, uma com revisão), fotos desenhadas na hora, montadas por
`PACOTE_CAMPO.montar` como no celular. "Tirar os exemplos fictícios" remove só elas.

## 4. Testar no computador
Servir a raiz do repositório (a página usa `../campo/`): `.claude/launch.json` → `neo-site`, porta 3102, e abrir
`http://127.0.0.1:3102/escritorio/`. Precisa de internet para o mapa (Leaflet + Esri), o PDF (jsPDF) e as fontes.

## 5. Próximo passo (a decidir)
Gravar o recebido na base `Z:\#Banco_de_dados_Neoenergia` pelo servidor (nome do arquivo = hash, origem, revisões), para
todas as máquinas verem a mesma fila. Só com o OK do Fernando.
