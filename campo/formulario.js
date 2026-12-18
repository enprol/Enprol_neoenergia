/* Ficha de Campo NEOENERGIA — DEFINIÇÃO DAS PERGUNTAS (só dados; o motor está em index.html).
   Para mudar pergunta, opção ou ordem, mexa só aqui e suba VERSAO_FORM.
   Base: "Ficha de Campo Pré-Cadastro" (PDF do Fernando, 02/12/2026), tópicos 1 a 9.

   Tipos:  um      = escolha única (tocar de novo desmarca)
           varios  = várias escolhas
           listavarios = campo de lista (select) que aceita mais de uma escolha; guarda array, como "varios"
           texto / longo / data / gps / assinatura / select
           grupo   = bloco de campos (ex.: endereço)
           lista   = itens repetíveis (ex.: pessoas)
   Opções: outro:true      → acrescenta "Outro" com campo de texto
           nenhum:"..."    → opção que exclui as demais (ex.: "Não identificado")
           se:{q:"id", v:"valor"} → só aparece quando a pergunta id tem esse valor
           soSeTem:true    → campo aposentado: só aparece na ficha antiga que já trouxe o valor
           opcional:true   → fica fora da contagem da seção
           copiaDe:"pessoas" (grupo) → botão "Mesmo de correspondência": copia o endereço do proprietário */
window.VERSAO_FORM = 8;   // v8 (16/12): empreendimento em campo de lista; sem matrícula na Parte 1; endereço do imóvel "mesmo de
//        correspondência"; CAR e SIGEF só Possui / Não possui, com observação opcional
// v7   // v7 (10/12): empreendimento em lista fechada (um ou mais)
// v6   // v6 (03/12): fotos sem leitura de GPS (a coordenada já vem na foto)
// v5   // v5 (02/12): fotos de documentos do proprietário e da propriedade
// v4   // v4 (02/12): coordenada antes de UF/município, que o GPS preenche
// v3   // v3 (02/12): Cadastro nº; UF antes do município (lista do IBGE)
// v2   // v2 (02/12): empreendimento em texto livre; encerramento só com o técnico

// Empreendimentos (10/12/2026, Fernando: início das atividades de campo). Pode marcar mais de um.
// Para incluir um novo: acrescentar no fim da lista (não renomear os que já existem: as fichas guardam o texto).
window.EMPREENDIMENTOS = [
  "SECC230kV_CajazeirasII_C1-C2_CS",
  "SECC069kV_CajazeirasII_C1-C2_CS",
  "Levant_LT 230kV_CoremasII-Coremas_C1-C2_CS",
  "LT 500 kV Santa Luzia II - Milagres II C1"
];
var EMPREENDIMENTOS = window.EMPREENDIMENTOS;
var UFS = ["AC","AL","AM","AP","BA","CE","DF","ES","GO","MA","MG","MS","MT","PA","PB","PE","PI","PR","RJ","RN","RO","RR","RS","SC","SE","SP","TO"];
var ENDERECO = [
  { id:"logradouro", t:"Logradouro (rua, sítio, estrada)", tipo:"texto" },
  { id:"numero", t:"Número", tipo:"texto", curto:true },
  { id:"complemento", t:"Complemento", tipo:"texto", curto:true },
  { id:"bairro", t:"Bairro / localidade / distrito", tipo:"texto" },
  { id:"uf", t:"UF", tipo:"select", op:UFS, curto:true },
  { id:"municipio", t:"Município", tipo:"municipio", uf:"uf" },
  { id:"cep", t:"CEP", tipo:"texto", mascara:"cep", curto:true }
];

window.FORM = [
  /* ===================== PARTE 1 — VISTORIA ===================== */
  { parte:1, id:"cab", t:"Empreendimento e vistoria", q:[
    { id:"empreendimento", t:"Empreendimento", tipo:"listavarios", obrig:true, op:EMPREENDIMENTOS,
      dica:"Escolha na lista. Se a área tiver mais de um, escolha de novo para acrescentar." },
    { id:"cadastro", t:"Cadastro nº", tipo:"texto", curto:true, obrig:true },
    { id:"ponto", t:"Coordenada geográfica do ponto vistoriado", tipo:"gps", obrig:true, preenche:{ uf:"uf", municipio:"municipio" },
      dica:"Ao capturar, UF e município são preenchidos pela malha do IBGE (confira)." },
    { id:"uf", t:"UF", tipo:"select", op:UFS, curto:true, obrig:true },
    { id:"municipio", t:"Município", tipo:"municipio", uf:"uf", obrig:true },
    { id:"data", t:"Data da vistoria", tipo:"data", obrig:true }
  ]},
  { parte:1, id:"ident", n:1, t:"Identificação preliminar da área / imóvel", q:[
    { id:"localidade", t:"Nome da localidade", tipo:"texto" },
    { id:"endereco", t:"Endereço", tipo:"texto" },
    { id:"ocupante", t:"Nome do ocupante", tipo:"texto" },
    { id:"ocupacao", t:"Tipo de ocupação identificada", tipo:"um", obrig:true, outro:true, op:[
      "Propriedade rural", "Propriedade urbana", "Área de expansão urbana", "Área pública aparente",
      "Posse/ocupação sem comprovação aparente", "Área sem ocupação identificada" ] },
    { id:"fonte", t:"Fonte da informação obtida em campo", tipo:"varios", obrig:true, nenhum:"Não informado", op:[
      "Observação direta", "Informação de morador/ocupante", "Informação de vizinho/confrontante",
      "Informação de corretor/local", "Informação de órgão/localidade" ] }
  ], nota:"As informações coletadas têm caráter preliminar e destinam-se exclusivamente ao apoio dos estudos pré-leilão." },
  { parte:1, id:"acesso", n:2, t:"Acesso ao local", q:[
    { id:"forma", t:"Forma de acesso principal", tipo:"um", obrig:true, outro:true, op:[
      "Rodovia federal", "Rodovia estadual", "Estrada municipal", "Estrada vicinal",
      "Caminho interno de propriedade", "Acesso inexistente ou não identificado" ] },
    { id:"condicao", t:"Condição do acesso", tipo:"um", obrig:true, op:[
      "Boa", "Regular", "Ruim", "Restrita", "Intransitável no momento da vistoria" ] },
    { id:"revestimento", t:"Tipo de revestimento", tipo:"varios", obrig:true, outro:true, op:[
      "Pavimentado", "Primário / cascalhado", "Terra natural", "Trilha / caminho informal" ] },
    { id:"restricao", t:"Há restrições físicas ao acesso?", tipo:"um", obrig:true, op:["Não","Sim"] },
    { id:"restricoes", t:"Quais restrições?", tipo:"varios", outro:true, se:{q:"restricao", v:"Sim"}, op:[
      "Porteira", "Cerca", "Curso d’água", "Declividade acentuada", "Área alagável", "Vegetação densa", "Benfeitoria / construção" ] },
    { id:"torres", t:"Possibilidade preliminar de acesso às futuras torres / área da SE", tipo:"um", obrig:true, op:[
      "Favorável", "Parcialmente favorável", "Restrita", "Crítica", "Não avaliada" ] },
    { id:"descricao", t:"Descrição complementar do acesso", tipo:"longo" }
  ]},
  { parte:1, id:"terra", n:3, t:"Descrição preliminar da terra", q:[
    { id:"uso", t:"Uso predominante do solo", tipo:"varios", obrig:true, outro:true, op:[
      "Pastagem", "Agricultura temporária", "Cultura permanente", "Silvicultura", "Vegetação nativa",
      "Área urbana/loteamento", "Área industrial/comercial", "Área sem uso aparente" ] },
    { id:"relevo", t:"Condição geral da área", tipo:"varios", obrig:true, op:[
      "Plana", "Suavemente ondulada", "Ondulada", "Forte ondulada", "Área de baixada", "Área alagável", "Área pedregosa/rochosa" ] },
    { id:"aptidao", t:"Aptidão aparente / característica produtiva", tipo:"um", obrig:true, op:["Baixa","Média","Alta","Não avaliada"] },
    { id:"aptidao_just", t:"Justificativa da aptidão", tipo:"longo" },
    { id:"hidrico", t:"Existência aparente de corpos hídricos ou áreas úmidas", tipo:"varios", obrig:true, nenhum:"Não identificado", op:[
      "Rio / riacho", "Açude / barragem", "Lagoa", "Nascente", "Vereda / área úmida", "Canal / drenagem" ] },
    { id:"hidrico_desc", t:"Descrição dos corpos hídricos", tipo:"longo" },
    { id:"ambiental", t:"Indícios de restrição ambiental", tipo:"varios", obrig:true, nenhum:"Não identificado", outro:true, op:[
      "APP", "Reserva Legal aparente", "Vegetação nativa relevante", "Área protegida", "Área sujeita a alagamento" ] },
    { id:"descricao", t:"Descrição geral da terra e da ocupação observada", tipo:"longo" }
  ]},
  { parte:1, id:"benf", n:4, t:"Benfeitorias preliminarmente identificadas na servidão da LT", q:[
    { id:"ha", t:"Foram identificadas benfeitorias na área de influência da LT/SE?", tipo:"um", obrig:true, op:["Não","Sim"] },
    { id:"nrep", t:"4.1 Benfeitorias não reprodutivas", tipo:"varios", outro:true, se:{q:"ha", v:"Sim"}, op:[
      "Casa / moradia", "Galpão / depósito", "Curral", "Cercas", "Porteiras", "Estradas internas", "Poço / cisterna",
      "Rede elétrica interna", "Sistema de irrigação", "Reservatório / caixa d’água", "Instalação industrial/agroindustrial" ] },
    { id:"rep", t:"4.2 Benfeitorias reprodutivas", tipo:"varios", outro:true, se:{q:"ha", v:"Sim"}, op:[
      "Pastagem cultivada", "Pastagem nativa melhorada", "Cultura temporária", "Cultura permanente", "Pomar", "Reflorestamento" ] },
    { id:"fito", t:"Estado fitossanitário aparente", tipo:"um", se:{q:"ha", v:"Sim"}, op:["Bom","Regular","Ruim","Não avaliado"] },
    { id:"descricao", t:"Descrição preliminar das benfeitorias atingidas pela LT", tipo:"longo", se:{q:"ha", v:"Sim"} }
  ]},
  { parte:1, id:"interf", n:5, t:"Interferências e restrições observadas na servidão da LT", q:[
    { id:"fundiarias", t:"Interferências territoriais / fundiárias aparentes", tipo:"varios", obrig:true, nenhum:"Não identificado", outro:true, op:[
      "Sobreposição aparente de ocupações", "Área com ocupação consolidada", "Núcleo urbano ou periurbano",
      "Loteamento implantado ou em implantação", "Área pública aparente", "Conflito possessório informado" ] },
    { id:"ambientais", t:"Interferências ambientais aparentes", tipo:"varios", obrig:true, nenhum:"Não identificado", outro:true, op:[
      "APP", "Corpo hídrico", "Vegetação nativa", "Área de preservação/conservação", "Área alagável" ] },
    { id:"infra", t:"Interferências com infraestrutura existente", tipo:"varios", obrig:true, nenhum:"Não identificado", outro:true, op:[
      "Rodovia", "Ferrovia", "Linha de transmissão", "Rede de distribuição", "Duto / adutora", "Antena / telecomunicação", "Aeroporto / aeródromo" ] },
    { id:"descricao", t:"Descrição das interferências observadas na LT", tipo:"longo" }
  ]},
  { parte:1, id:"complex", n:6, t:"Classificação preliminar de complexidade fundiária", q:[
    { id:"nivel", t:"Complexidade preliminar da área / trecho", tipo:"um", obrig:true, op:["Baixa","Média","Alta","Crítica"] },
    { id:"fatores", t:"Fatores que justificam a classificação", tipo:"varios", outro:true, op:[
      "Grande número de propriedades", "Dificuldade de acesso", "Ocupação urbana/expansão", "Benfeitorias relevantes",
      "Culturas produtivas relevantes", "Interferências ambientais", "Infraestruturas existentes",
      "Indícios de conflito fundiário", "Ausência de informação dominial aparente" ] }
  ]},
  { parte:1, id:"obs", n:7, t:"Observações gerais do técnico", q:[
    { id:"texto", t:"Informações relevantes não contempladas nos campos anteriores", tipo:"longo" }
  ]},

  /* ===================== PARTE 2 — PROPRIETÁRIO E PROPRIEDADE ===================== */
  { parte:2, id:"pessoas", t:"Proprietário(s) / possuidor(es)", q:[
    { id:"lista", tipo:"lista", item:"pessoa", min:1, novo:"+ Outro proprietário / possuidor", campos:[
      { id:"papel", t:"Papel", tipo:"um", op:["Proprietário(a)","Possuidor(a) / posseiro(a)","Ocupante","Herdeiro(a)","Representante"] },
      { id:"nome", t:"Nome completo", tipo:"texto", obrig:true },
      { id:"rg", t:"RG", tipo:"texto", curto:true },
      { id:"rg_orgao", t:"Órgão emissor / UF", tipo:"texto", curto:true },
      { id:"cpf", t:"CPF", tipo:"texto", mascara:"cpf", curto:true, obrig:true },
      { id:"estado_civil", t:"Estado civil", tipo:"select", op:["Solteiro(a)","Casado(a)","União estável","Divorciado(a)","Separado(a)","Viúvo(a)"] },
      { id:"conjuge_nome", t:"Cônjuge / companheiro(a) — nome", tipo:"texto", se:{q:"estado_civil", v:["Casado(a)","União estável"]} },
      { id:"conjuge_cpf", t:"Cônjuge — CPF", tipo:"texto", mascara:"cpf", curto:true, se:{q:"estado_civil", v:["Casado(a)","União estável"]} },
      { id:"telefone", t:"Telefone", tipo:"texto", mascara:"tel", curto:true },
      { id:"end", t:"Endereço completo (para correspondência)", tipo:"grupo", campos:ENDERECO }
    ]}
  ]},
  { parte:2, id:"imovel", t:"Imóvel", q:[
    { id:"denominacao", t:"Denominação do imóvel", tipo:"texto", obrig:true },
    { id:"matricula", t:"Matrícula", tipo:"texto", curto:true, obrig:true },
    { id:"matricula_vistoria", t:"Matrícula anotada na vistoria (formulário antigo, diferente da acima)", tipo:"texto", soSeTem:true, opcional:true },
    { id:"livro", t:"Livro", tipo:"texto", curto:true },
    { id:"folha", t:"Folha", tipo:"texto", curto:true },
    { id:"cartorio", t:"Cartório de registro de imóveis", tipo:"texto" },
    { id:"end", t:"Endereço completo do imóvel", tipo:"grupo", campos:ENDERECO, copiaDe:"pessoas" },
    { id:"car_tem", t:"CAR", tipo:"um", op:["Possui","Não possui"] },
    { id:"car_obs", t:"CAR — observação (opcional)", tipo:"texto", opcional:true, dica:"Se quiser, o número do recibo." },
    { id:"sigef_tem", t:"SIGEF", tipo:"um", op:["Possui","Não possui"] },
    { id:"sigef_obs", t:"SIGEF — observação (opcional)", tipo:"texto", opcional:true, dica:"Se quiser, o código da parcela." }
  ]},

  /* ===================== PARTE 3 — FOTOGRAFIAS ===================== */
  // v6 (03/12/2026, Fernando): as fotos já vêm com a coordenada gravada na imagem pelo aplicativo de câmera usado em campo;
  // a ficha não lê o GPS ao anexar, não marca "sem GPS" e não conta pendência de coordenada (sem gps:true).
  { parte:3, id:"fotos", t:"Relatório fotográfico", tipo:"fotos", classe:"campo", obrig:true,
    grupos:["Área vistoriada","Acesso","Uso do solo","Benfeitorias","Interferências","Pontos críticos","Áreas de restrição","Referência de mercado"],
    nota:"Fotografias da área vistoriada, acessos, uso do solo, benfeitorias, interferências, pontos críticos, áreas de restrição e referências de mercado, quando houver. A coordenada já vem na foto, pelo aplicativo de câmera." },

  { parte:3, id:"docpessoa", t:"Documentos do proprietário / possuidor", tipo:"fotos", classe:"doc_pessoa", porPessoa:true, rotulo:"Doc",
    grupos:["RG","CPF","CNH","Comprovante de endereço","Certidão de nascimento","Certidão de casamento","Certidão de óbito",
      "Escritura / declaração de união estável","Procuração","Dados bancários","Outro documento pessoal"],
    nota:"Foto de cada documento (uma página por foto). Escolha de quem é o documento e o tipo." },
  { parte:3, id:"docimovel", t:"Documentos da propriedade", tipo:"fotos", classe:"doc_imovel", rotulo:"Doc",
    grupos:["Matrícula / certidão de inteiro teor","Escritura","Contrato de compra e venda / cessão de posse","Título (INCRA)",
      "ITR","CCIR","NIRF / CIB","CAR (recibo)","SIGEF / memorial descritivo","IPTU","Planta / croqui","Outro documento do imóvel"],
    nota:"Foto de cada documento do imóvel (uma página por foto)." },

  /* ===================== ENCERRAMENTO ===================== */
  { parte:4, id:"fim", t:"Técnico responsável", q:[
    { id:"tecnico", t:"Técnico responsável", tipo:"texto", obrig:true },
  ]}
];

/* Ficha de formulário antigo → formato de hoje. Usado no celular (ao abrir ou importar) e no escritório (só para mostrar:
   lá o pacote guardado não muda). Devolve a lista do que mudou, no formato do histórico: nada se perde. */
window.MIGRAR_RESPOSTAS = function(r){
  var mud = [], em = new Date().toISOString(); r = r || {};
  function reg(campo, antes, depois, motivo){ mud.push({ em:em, campo:campo, antes:antes, depois:depois, motivo:motivo }); }
  // v7: empreendimento virou lista fechada. O texto livre que bate com um nome da lista vira marcação; o original fica guardado.
  var c = r.cab;
  if(c && c.empreendimento != null && !Array.isArray(c.empreendimento)){
    var txt = String(c.empreendimento), norm = function(x){ return String(x).toLowerCase().replace(/[^a-z0-9]/g, ""); };
    var marc = (window.EMPREENDIMENTOS || []).filter(function(o){ return txt.split(/[;\n]/).some(function(t){ return norm(t) && norm(t) === norm(o); }); });
    c.empreendimento = marc; if(txt.trim()) c.empreendimento_texto_antigo = txt;
    reg("cab.empreendimento", txt, marc, "formulário v7: empreendimento em lista");
  }
  // v8: matrícula só no Imóvel
  var id = r.ident;
  if(id && id.matricula != null){
    var m = String(id.matricula).trim(), im = r.imovel = r.imovel || {};
    if(m){ var alvo = !im.matricula ? "matricula" : (String(im.matricula).trim() !== m ? "matricula_vistoria" : null);
      if(alvo){ im[alvo] = m; } reg("ident.matricula", m, alvo ? "imovel." + alvo : "(igual a imovel.matricula)", "formulário v8: matrícula só no Imóvel"); }
    delete id.matricula;
  }
  // v8: CAR e SIGEF = Possui / Não possui + observação (o código que estava escrito vai para a observação)
  ["car","sigef"].forEach(function(k){ var i = r.imovel; if(!i || i[k] == null) return; var v = String(i[k]).trim();
    if(v){ if(!i[k + "_tem"]) i[k + "_tem"] = "Possui"; i[k + "_obs"] = [i[k + "_obs"], v].filter(Boolean).join(" · "); reg("imovel." + k, v, "Possui · " + v, "formulário v8: possui ou não possui, com observação"); }
    delete i[k]; });
  return mud;
};

// UFs cujos limites de município ficam guardados no aparelho para funcionar sem internet (as outras: baixadas no 1º uso com sinal)
window.UFS_OFFLINE = ["PB", "CE", "PE", "RN"];

window.PARTES = [
  { n:1, t:"Vistoria", ic:"①" },
  { n:2, t:"Proprietário", ic:"②" },
  { n:3, t:"Fotos e docs", ic:"③" },
  { n:4, t:"Encerrar", ic:"✓" }
];
