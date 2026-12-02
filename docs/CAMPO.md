# Aba Campo — ficha de celular

Versão 1, 02/12/2026. Base: **"Ficha de Campo Pré-Cadastro"** (PDF do Fernando, tópicos 1 a 9), pré-leilão.
Perguntas e opções ficam em `campo/formulario.js` (só dados); o motor em `campo/index.html`.

## 1. Como está organizada (3 partes + encerramento)
| Parte | Conteúdo | Origem |
|---|---|---|
| 1 · Vistoria | Empreendimento (várias), município/UF, data da vistoria, coordenada (GPS) + tópicos 1–5, 8 e 9 do PDF, renumerados 1–7 | PDF |
| 2 · Proprietário e imóvel | Pessoas (lista: papel, nome, RG + órgão, CPF validado, estado civil, cônjuge se casado/união estável, telefone, endereço completo) e Imóvel (denominação, matrícula, livro, folha, cartório, endereço completo, SIGEF, CAR) | pedido do Fernando |
| 3 · Fotos | Câmera ou galeria; foto numerada, grupo (área vistoriada, acesso, uso do solo, benfeitorias, interferências, pontos críticos, restrição, referência de mercado), observação | tópico 7 do PDF |
| Encerrar | Conferência do que falta, técnico, registro, assinatura no aparelho, data; "nova visita"; exportar; arquivar | tópico 9 do PDF |

**Numeração:** o PDF pula do 5 para o 7 (não tem 6). No app: 1 Identificação, 2 Acesso, 3 Terra, 4 Benfeitorias,
5 Interferências, 6 Complexidade, 7 Observações; fotos viraram a parte 3.

**Escolha única × várias** (o PDF não diz; decidido assim, mudar em `formulario.js`):
- única: tipo de ocupação, forma de acesso principal, condição do acesso, há restrições, acesso às torres, aptidão,
  há benfeitorias, estado fitossanitário, complexidade;
- várias: empreendimento, fonte da informação, revestimento, quais restrições, uso do solo, condição da área, corpos
  hídricos, restrição ambiental, benfeitorias 4.1/4.2, as três interferências, fatores de complexidade.
- "Não identificado"/"Não informado" desmarca as outras; "Outro" abre campo "Qual?".

## 2. Garantias
- Funciona sem sinal (PWA instalável); salva a cada toque no IndexedDB do aparelho (fotos não têm o limite de 5 MB da ficha da INFRA).
- **Data da vistoria** obrigatória (vem com a data de hoje); cada "nova visita" fica registrada na lista de visitas.
- **Histórico**: toda mudança de campo grava antes/depois/quando (texto: ao sair do campo).
- **Origem de cada foto**: nome original, tamanho, data do arquivo, hash do original e da cópia, aparelho, GPS do
  aparelho (foto recém-tirada) e GPS/data do EXIF (quando a foto traz). Foto repetida é recusada.
- Nada é apagado: "Tirar" foto e "Arquivar" ficha guardam o registro.
- Exportar: `NEO_Campo_<nome>_<data>.zip` = `ficha.json` + `origem.json` + `fotos/<hash>.jpg` (cópia ≤ 2000 px).

## 3. Para depois (fase de cadastro, pós-leilão)
Inventário item a item com UTM (inclusive madeiras com DAP/altura), autorização de passagem, "de acordo" do
proprietário, croqui. Entram como seções novas em `formulario.js` quando o pré-cadastro estiver rodando.

## 4. Perguntas em aberto
1. As escolhas única × várias acima estão certas?
2. Guardar também o original da foto (mais espaço no aparelho) ou só a cópia de 2000 px?
3. Como a ficha chega ao escritório: arquivo .zip pelo WhatsApp/e-mail por enquanto, ou já o servidor?
4. A lista de empreendimentos é só do Lote 07? Outros lotes virão (dá para trocar a lista por lote)?
