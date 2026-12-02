# Aba Campo — especificação (proposta para validar)

Versão 0, 02/12/2026. **Lista de campos a validar com o Fernando** (e, no que couber, com o cliente: o modelo de
formulário de levantamento físico precisa da aprovação dele).

O Campo tem duas partes:
1. **Ficha de Campo no celular** (`campo/`): offline, uma ficha por propriedade, feita na vistoria. **Primeira entrega.**
2. **Aba Campo no escritório**: recebe a ficha, organiza fotos e itens, mostra no mapa, aponta o que falta. Depois.

## 1. O que muda em relação à ficha de campo da INFRA
| INFRA (`campo.html`) | NEOENERGIA |
|---|---|
| Fotos em `localStorage` (limite de ~5 MB por aparelho) | Fotos em **IndexedDB** (centenas de fotos por ficha) |
| Benfeitorias em texto, por tópico | **Inventário item a item**, cada um com tipo, quantidade, unidade, estado e **coordenada UTM** |
| Coordenada lida do carimbo da foto (OCR, no escritório) | **GPS do aparelho gravado no momento da foto** (e o da foto, se houver) |
| Data da vistoria opcional | **Data e hora da visita obrigatórias**, automáticas; cada ida a campo é uma visita |
| Sem autorização de passagem | **Autorização de passagem** (assinada, verbal justificada ou tentativas registradas) |
| Assinatura do responsável | Assinatura do responsável **e "de acordo" do proprietário/posseiro** |
| Envio: um JSON com tudo em base64 | Envio: **pacote .zip** (ficha.json + fotos com nome = hash + origem.json) |

## 2. Seções da ficha (ordem do trabalho em campo)

### 0 · Visita *(obrigatória, abre a ficha)*
- data e hora de início (automática, editável só com justificativa), equipe (nomes), aparelho;
- coordenada de chegada (GPS);
- situação: realizada / proprietário ausente / acesso negado / reagendada (+ observação).
- Cada nova ida à mesma propriedade **acrescenta** uma visita; nunca apaga a anterior.

### 1 · Identificação
- empreendimento (LT), trecho, município/UF, **código da propriedade** (formato a definir pela NEOENERGIA);
- denominação do imóvel, endereço/localidade;
- proprietário e/ou posseiro **como informado em campo** (nome, apelido, telefone) e informante (nome, relação com o imóvel).
  Documentos pessoais (CPF, RG, certidões) ficam no **Cadastro Documental**, não na ficha de campo.

### 2 · Autorização de passagem
- assinada: foto do termo assinado **ou** assinatura no aparelho + nome de quem assinou;
- verbal: quem autorizou + justificativa;
- recusa: lista de tentativas (data, hora, com quem falou, resultado), assinada pelo técnico.

### 3 · Caracterização do imóvel
- capacidade de uso das terras (classe I a VIII) e aptidão;
- relevo/declividade, solo, cobertura vegetal;
- uso atual e **vocação da área da faixa** (mata nativa, pasto/pecuária, agricultura, chácara/sítio, outro);
- acesso (bom/ruim, tipo de via) e **distância ao centro consumidor** (sede do município ou povoado);
- energia elétrica e água (sim/não, fonte);
- reserva legal, APP e mata nativa atingidas pela faixa (sim/não, estimativa de área);
- outras restrições de uso; observações sobre o remanescente.

### 4 · Inventário (na faixa e o que interage com ela) — lista de itens
Cada item: **tipo**, descrição, quantidade + unidade, estado, idade aparente, **dentro da faixa / fora mas interfere**,
**UTM** (botão GPS, ou marcar depois no mapa do escritório), fotos do item, observação.

| Tipo | Campos próprios |
|---|---|
| Construção / instalação | material, área (m²), padrão, estado de conservação, uso |
| Cultura permanente | espécie, nº de plantas ou área, idade, estado fitossanitário |
| Cultura temporária | espécie, área (ha), fase, estado fitossanitário |
| **Madeira / árvore** (faixa de segurança) | espécie, quantidade, DAP (cm), altura (m), **fora da faixa mas alcança os cabos** |
| Cerca | tipo (arame, madeira, mista), nº de fios, extensão (m) |
| Estrada / acesso / caminho | tipo, largura, extensão (m) |
| Linha elétrica / telefônica | tipo, extensão (m) |
| Poço / açude / fonte / jazida | tipo, dimensão/volume |
| Equipamento comunitário | tipo (escola, igreja, posto…), distância |
| Outro | descrição livre |

### 5 · Fotos gerais
Acesso, divisas, uso da faixa, vista geral. Cada foto guarda: **data/hora, UTM do aparelho**, rumo (se o aparelho
informar), legenda, nome original, hash. O relatório usa uma cópia com carimbo (data, UTM, código da propriedade);
o original fica intacto.

### 6 · Croqui *(opcional no celular)*
Desenho à mão livre sobre fundo em branco ou foto, com distância da LT às benfeitorias principais. O croqui oficial
sai da Técnica; este é a anotação de campo.

### 7 · De acordo e encerramento
- "de acordo" do proprietário/posseiro com o inventário: assinatura no aparelho + nome, ou recusa com motivo;
- responsável técnico (nome, registro), assinatura, hora de término;
- conferência do que falta antes de fechar (sem bloquear: pendência fica marcada).

## 3. Dados (formato)
```jsonc
{
  "_app": "ENPROL-NEO-Campo", "_v": 1,
  "id": "…", "criadaEm": "ISO", "aparelho": "…",
  "propriedade": { "lt": "", "trecho": "", "municipio": "", "uf": "", "codigo": "", "denominacao": "" },
  "visitas": [ { "inicio": "ISO", "fim": "ISO", "equipe": [""], "gps": {"lat":0,"lon":0,"prec":0}, "situacao": "realizada", "obs": "" } ],
  "pessoas": [ { "papel": "proprietario|posseiro|informante", "nome": "", "apelido": "", "telefone": "" } ],
  "autorizacao": { "tipo": "assinada|verbal|recusa", "...": "" },
  "caracterizacao": { },
  "itens": [ { "id": "", "tipo": "madeira", "descricao": "", "qtd": 0, "un": "", "estado": "", "naFaixa": true,
               "utm": {"zona":"24S","E":0,"N":0,"origem":"gps|mapa"}, "fotos": ["<hash>"], "extra": {} } ],
  "fotos": [ { "hash": "sha256", "grupo": "acesso|divisa|faixa|geral|item", "legenda": "", "em": "ISO",
               "gps": {}, "original": {"nome": "", "tamanho": 0, "modificado": "ISO"} } ],
  "deAcordo": { }, "encerramento": { },
  "historico": [ { "em": "ISO", "quem": "", "campo": "", "antes": "", "depois": "" } ]
}
```
Pacote de envio: `NEO_<codigo>_<data>.zip` = `ficha.json` + `fotos/<hash>.jpg` + `origem.json`.

## 4. Requisitos do aplicativo
- Funciona **sem sinal** do início ao fim; instala como app (PWA) no Android e no iPhone.
- Salva a cada alteração; nada se perde se o aparelho desligar.
- Várias fichas no mesmo aparelho; ficha enviada fica marcada (não some).
- Foto comprimida para o relatório (lado ~2000 px) **mais** o original? → decidir (espaço no aparelho × prova).
- Coordenadas em SIRGAS 2000 / UTM (zona automática), com precisão do GPS registrada.
- Visual no padrão ENPROL, legível ao sol, botões grandes.

## 5. Perguntas para validar
1. A lista de seções e de tipos de item está completa? Falta ou sobra algo?
2. Documentos pessoais ficam fora da ficha de campo (só no Cadastro Documental)?
3. Guardar o original da foto além da cópia comprimida?
4. Croqui no celular vale a pena ou só no escritório?
5. Quem preenche: só o técnico de campo, ou a assistente social também usa a mesma ficha?
