# Aba Campo — ficha de celular

Versão 7, 10/12/2026. Base: **"Ficha de Campo Pré-Cadastro"** (PDF do Fernando, tópicos 1 a 9), pré-leilão.
Perguntas e opções ficam em `campo/formulario.js` (só dados); o motor em `campo/index.html`.

## 1. Como está organizada (3 partes + encerramento)
| Parte | Conteúdo | Origem |
|---|---|---|
| 1 · Vistoria | **Empreendimento — lista fechada, uma ou mais opções** (10/12: SECC230kV_CajazeirasII_C1-C2_CS, SECC069kV_CajazeirasII_C1-C2_CS, Levant_LT 230kV_CoremasII-Coremas_C1-C2_CS, LT 500 kV Santa Luzia II - Milagres II C1; lista em `EMPREENDIMENTOS`, `formulario.js`), **Cadastro nº**, **coordenada (GPS) — ao capturar, preenche UF e município pela malha do IBGE**, UF e município (lista do IBGE da UF escolhida; vale também nos endereços), data da vistoria, coordenada (GPS) + tópicos 1–5, 8 e 9 do PDF, renumerados 1–7 | PDF |
| 2 · Proprietário e imóvel | Pessoas (lista: papel, nome, RG + órgão, CPF validado, estado civil, cônjuge se casado/união estável, telefone, endereço completo) e Imóvel (denominação, matrícula, livro, folha, cartório, endereço completo, SIGEF, CAR) | pedido do Fernando |
| 3 · Fotos e docs | **Relatório fotográfico** (exige ≥ 1 foto e coordenada), **Documentos do proprietário/possuidor** (cada foto: de quem é + tipo: RG, CPF, CNH, comprovante de endereço, certidões, união estável, procuração, dados bancários…) e **Documentos da propriedade** (matrícula, escritura, contrato/cessão de posse, título INCRA, ITR, CCIR, NIRF/CIB, CAR, SIGEF, IPTU, planta…). Numeração própria (Foto 01… / Doc 01…); documentos não pedem coordenada. Só da galeria (02/12: sem o botão de câmera); foto numerada, grupo (área vistoriada, acesso, uso do solo, benfeitorias, interferências, pontos críticos, restrição, referência de mercado), observação | tópico 7 do PDF |
| Encerrar | Conferência do que falta, técnico responsável (só o nome; a data é a da vistoria); "nova visita"; exportar; arquivar | tópico 9 do PDF (sem assinatura nem registro, 02/12) |

**Numeração:** o PDF pula do 5 para o 7 (não tem 6). No app: 1 Identificação, 2 Acesso, 3 Terra, 4 Benfeitorias,
5 Interferências, 6 Complexidade, 7 Observações; fotos viraram a parte 3.

**Escolha única × várias** (o PDF não diz; decidido assim, mudar em `formulario.js`):
- única: tipo de ocupação, forma de acesso principal, condição do acesso, há restrições, acesso às torres, aptidão,
  há benfeitorias, estado fitossanitário, complexidade;
- várias: fonte da informação, revestimento, quais restrições, uso do solo, condição da área, corpos
  hídricos, restrição ambiental, benfeitorias 4.1/4.2, as três interferências, fatores de complexidade.
- "Não identificado"/"Não informado" desmarca as outras; "Outro" abre campo "Qual?".

## 2. Garantias
- Funciona sem sinal (PWA instalável); salva a cada toque no IndexedDB do aparelho (fotos não têm o limite de 5 MB da ficha da INFRA).
- **Data da vistoria** obrigatória (vem com a data de hoje); cada "nova visita" fica registrada na lista de visitas.
- **Histórico**: toda mudança de campo grava antes/depois/quando (texto: ao sair do campo).
- **Origem de cada foto**: nome original, tamanho, data do arquivo, hash do original e da cópia, aparelho, GPS do
  aparelho (foto recém-tirada) e GPS/data do EXIF (quando a foto traz). Foto repetida é recusada.
- "Tirar" foto e "Arquivar" ficha guardam o registro. **Excluir** (02/12, pedido do Fernando): na lista, arrastar a ficha
  para a esquerda mostra a lixeira; confirmando, a ficha e as fotos que só ela usa são apagadas do aparelho (sem volta;
  o aviso diz se ela ainda não foi exportada).
- **Teclado (03/12):** enquanto um campo está em foco a barra das partes some; `interactive-widget=resizes-content` (Android);
  tocar numa opção só redesenha a seção quando outra pergunta depende dela (UF, estado civil, "Outro"…); a máscara
  (CPF, CEP, telefone, data) não joga mais o cursor para o fim.
- Sem zoom de dois toques (`touch-action: manipulation`); campos com letra de 16 px (o iPhone dá zoom em letra menor).
- Exportar: pacote `.zip` (ver §5).

## 3. Para depois (fase de cadastro, pós-leilão)
Inventário item a item com UTM (inclusive madeiras com DAP/altura), autorização de passagem, "de acordo" do
proprietário, croqui. Entram como seções novas em `formulario.js` quando o pré-cadastro estiver rodando.

## 4. Perguntas em aberto
1. As escolhas única × várias acima estão certas?
2. Guardar também o original da foto (mais espaço no aparelho) ou só a cópia de 2000 px?
3. Como a ficha chega ao escritório: arquivo .zip pelo WhatsApp/e-mail por enquanto, ou já o servidor?

## 5. Pacote de exportação (celular → sistema do escritório)
Decisão (02/12): **.zip**, lido pelo sistema do escritório como a INFRA lê a ficha de campo hoje, só que sem base64.
Um único módulo, `campo/pacote.js`, **escreve** no celular e **lê** no escritório — o formato não diverge.

| Arquivo no .zip | Conteúdo |
|---|---|
| `pacote.json` | formato `ENPROL-NEO-Campo-pacote`, versão, id da ficha, lista de arquivos com SHA-256 |
| `ficha.json` | respostas, visitas, pessoas, fotos (metadados), histórico |
| `origem.json` | origem de cada foto (nome original, hash do original, aparelho, quando entrou, como foi reduzida) |
| `fotos/<sha256>.jpg` | fotos; o nome é o hash do próprio arquivo |

Por que .zip e não um JSON só (como a ficha da INFRA): fotos em binário (JSON com base64 fica ~33% maior, e com
dezenas de fotos passa fácil do limite de envio do WhatsApp), um arquivo só, abre no Windows para conferir.
Na importação `PACOTE_CAMPO.ler(arquivo)` confere tudo pelo SHA-256 (arquivo alterado ou corrompido é recusado),
aceita o .zip recompactado no computador (deflate, com pasta na frente) e avisa o que faltar. Testes: `node --test test/pacote.test.js`.

## 6. Corrigir ou complementar uma ficha já enviada
Fluxo (02/12): o escritório devolve o próprio .zip ao técnico (ou o técnico usa o que exportou).
1. Na tela inicial, **📥 Importar .zip** → o app confere o pacote (SHA-256) e pergunta **Corrigir** ou **Complementar**
   e, opcional, o que precisa ser feito.
2. A ficha abre com uma faixa "Correção — revisão N: …". Corrige campos, acrescenta fotos, registra nova visita;
   cada mudança vai para o histórico com antes e depois.
3. **Exportar** gera `NEO_Campo_Cad<nº>_<data>_rev<N>.zip` com o **mesmo id da ficha**, `revisao` = N e a lista
   `revisoes` (tipo, motivo, de qual arquivo veio, aparelho, quando foi exportada).
4. Se o aparelho já tinha a mesma ficha, a cópia dele vai para as arquivadas (id `<id>-antes-…`), não é apagada.
5. Ficha exportada e alterada depois, sem importar, também vira revisão na próxima exportação ("Alteração após exportar").

**No escritório:** feito (revisões na Rastreabilidade). Antes: mesmo id = mesmo cadastro → a revisão entra como nova versão; a anterior fica guardada;
mostrar o que mudou a partir do `historico` (entradas depois da última importação).

## 7. UF e município pelo GPS
- `campo/malhas/`: limites do IBGE (qualidade intermediária, coordenadas com 4 casas ≈ 11 m): `BR.json` (UFs) e `<UF>.json`
  (municípios), gerados por `node ferramentas/malhas-ibge.js [UFs]`. Nomes iguais aos de `municipios.js` (conferido: 0 diferenças).
- Ao capturar a coordenada: acha a UF em `BR.json` e o município no arquivo da UF; preenche os dois (histórico registra o
  que havia antes) e grava `cab.local_ibge` (código IBGE, fonte, quando). Perto de divisa, conferir.
- Sem internet: `BR.json` e as UFs de `UFS_OFFLINE` (`formulario.js`: PB, CE, PE, RN) são baixados quando o app abre
  com sinal e ficam guardados; outra UF precisa de sinal uma vez. Sem malha, o app avisa e a escolha é manual.

## 8. Empreendimento (v7, 10/12/2026)
- Primeiro campo da ficha, várias escolhas, obrigatório. Novo empreendimento: acrescentar no fim de `EMPREENDIMENTOS`
  (não renomear os existentes: a ficha guarda o texto marcado).
- Fichas antigas (texto livre, v2–v6): ao abrir, o texto que bate com um nome da lista vira marcação; o texto original fica em
  `cab.empreendimento_texto_antigo` e no histórico. O escritório mostra o aviso.

## 9. Lista de fichas
Cada ficha mostra: Cadastro nº (e denominação, se houver), **proprietário/possuidor (ou ocupante da Parte 1)**, município,
data, fotos, revisão, exportada, pendências.

## 10. Ficha v8 (18/12/2026)
- **Empreendimento**: lista (escolhe na lista; para mais de um, escolhe de novo; ✕ tira). Texto antigo vira escolha (§8).
- **Parte 1 — Identificação preliminar**: sem Matrícula (fica só em Proprietário › Imóvel). Ficha antiga: a matrícula da Parte 1
  vai para Imóvel › Matrícula; se lá já havia outra, fica em "Matrícula informada na vistoria". Histórico registra a mudança.
- **Imóvel › Endereço completo**: botão **Mesmo de correspondência** copia o endereço do proprietário (com mais de uma pessoa,
  escolhe de quem). Enquanto marcado, mudar o endereço da pessoa muda o do imóvel; mexer no endereço do imóvel desmarca.
- **CAR e SIGEF**: só *Possui / Não possui* (não é pendência) e observação opcional para o código. Texto antigo vira
  "Possui" + observação.

## 11. Enviar pelo WhatsApp (18/12/2026, como o campo da INFRA)
A v8 (16/12) separava "montar" e "salvar no celular" e não funcionou no uso. A INFRA, que funciona, ensinou três coisas
(`Pagina Infra/app-html/campo.html`, `enviar`/`arquivoCompartilhavel`):
1. **O arquivo tem de estar pronto antes do toque.** O compartilhar (`navigator.share`) só é aceito no mesmo toque do usuário,
   sem nada demorado antes. Aqui o pacote é montado e conferido (SHA-256, `PACOTE_CAMPO.ler`) **sozinho** quando a parte
   Encerrar abre, e de novo a cada mudança da ficha; a linha embaixo do botão diz "Arquivo pronto e conferido".
2. **Nada de `confirm()` no meio.** A janela do navegador "gasta" o toque e o Android bloqueia o compartilhar. Pendências e
   avisos aparecem num diálogo próprio, e o botão "Enviar mesmo assim" dele é o novo toque.
3. **O Android não compartilha .zip.** O Chrome só aceita alguns tipos; a INFRA manda o .json como .txt. Aqui o mesmo .zip
   vai como `<nome>.zip.txt` (tipo texto) quando o celular recusa .zip; no iPhone vai como .zip. O escritório importa os dois
   (o conteúdo é o mesmo e é conferido pelo SHA-256); a ficha também reimporta o .zip.txt.
Na tela (parte Encerrar): cartão **Revisão e envio** (% preenchida, fotos, o que está em branco) e o botão verde **Enviar ficha**
→ escolher o WhatsApp do escritório. Se o celular não tiver compartilhar, o arquivo é salvo e o aviso diz para mandar como
Documento. **Salvar no celular** continua como opção. Cada saída fica em `envios` da ficha (quando, como, arquivo, tamanho,
revisão; só cresce). A revisão "Alteração após exportar" só entra na ficha quando o arquivo sai do celular.

## 12. Mapa de campo (`campo/mapa.html`, 18/12/2026)
Mesmo desenho do mapa de campo da INFRA (`campo-mapa.html`), botão "Mapa do projeto" na tela inicial. No painel de cima:
**torre mais próxima** (número e distância), **distância e lado do eixo** (sentido do traçado) e **dentro/fora da faixa de
servidão** (meia largura medida no QGIS naquele ponto) ou dentro da subestação. Botões dos 4 empreendimentos, legenda que
liga/desliga camadas, GPS seguindo, e os **pontos das fichas deste celular** (tocar abre a ficha).
Dados: `campo/projeto/neo-projeto.json`, gerado por `py ferramentas/camadas-qgis.py "<.qgz>"` junto com o arquivo privado do
escritório. É público: só o projeto da linha (eixo, faixa, torres com o número, subestação) — **sem imóveis e sem nomes**.
Funciona sem internet depois de aberto uma vez (o painel funciona pelo GPS; o satélite precisa de sinal).
