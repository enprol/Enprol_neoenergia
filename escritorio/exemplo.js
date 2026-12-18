/* Exemplo FICTÍCIO para ver a página funcionando (botão "Exemplo fictício"). Tudo inventado: nomes, CPF de teste,
   coordenadas aproximadas das regiões dos empreendimentos, fotos desenhadas aqui mesmo (canvas).
   Os pacotes passam pelo MESMO caminho de um envio real: PACOTE_CAMPO.montar (como no celular) → PACOTE_CAMPO.ler. */
(function(){
  function foto(w, h, titulo, sub, carimbo, tom){
    var c = document.createElement("canvas"); c.width = w; c.height = h; var x = c.getContext("2d");
    var g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, tom[0]); g.addColorStop(.55, tom[1]); g.addColorStop(.56, tom[2]); g.addColorStop(1, tom[3]); x.fillStyle = g; x.fillRect(0, 0, w, h);
    for(var i = 0; i < 40; i++){ x.fillStyle = "rgba(40,60,20," + (Math.random() * .25) + ")"; x.beginPath(); x.ellipse(Math.random() * w, h * .56 + Math.random() * h * .44, 30 + Math.random() * 120, 10 + Math.random() * 30, 0, 0, 7); x.fill(); }
    x.strokeStyle = "rgba(60,60,60,.8)"; x.lineWidth = 4; x.beginPath(); x.moveTo(w * .7, h * .56); x.lineTo(w * .74, h * .15); x.lineTo(w * .78, h * .56); x.moveTo(w * .71, h * .3); x.lineTo(w * .77, h * .3); x.stroke();
    x.fillStyle = "rgba(255,255,255,.92)"; x.font = "bold " + Math.round(h * .07) + "px sans-serif"; x.fillText(titulo, w * .05, h * .14);
    x.font = Math.round(h * .04) + "px sans-serif"; x.fillText(sub, w * .05, h * .21);
    x.save(); x.translate(w / 2, h / 2); x.rotate(-.35); x.font = "bold " + Math.round(h * .11) + "px sans-serif"; x.fillStyle = "rgba(255,255,255,.22)"; x.textAlign = "center"; x.fillText("EXEMPLO FICTÍCIO", 0, 0); x.restore();
    x.font = "bold " + Math.round(h * .034) + "px Arial, sans-serif"; x.textAlign = "right"; x.lineJoin = "round"; x.lineWidth = 6; x.strokeStyle = "#000"; x.fillStyle = "#fff";
    carimbo.slice().reverse().forEach(function(t, i){ var y = h - 28 - i * h * .05; x.strokeText(t, w - 24, y); x.fillText(t, w - 24, y); });
    return new Promise(function(ok){ c.toBlob(function(b){ b.arrayBuffer().then(function(a){ ok(new Uint8Array(a)); }); }, "image/jpeg", .82); });
  }
  function doc(titulo, linhas){
    var c = document.createElement("canvas"); c.width = 1400; c.height = 900; var x = c.getContext("2d");
    x.fillStyle = "#e9e4d6"; x.fillRect(0, 0, 1400, 900); x.fillStyle = "#f8f6ef"; x.fillRect(80, 80, 1240, 740); x.strokeStyle = "#8a7d5c"; x.lineWidth = 3; x.strokeRect(80, 80, 1240, 740);
    x.fillStyle = "#2b3a55"; x.font = "bold 54px serif"; x.fillText(titulo, 130, 170);
    x.font = "34px serif"; x.fillStyle = "#333"; linhas.forEach(function(l, i){ x.fillText(l, 130, 260 + i * 64); });
    x.save(); x.translate(700, 450); x.rotate(-.3); x.font = "bold 120px sans-serif"; x.fillStyle = "rgba(178,58,72,.25)"; x.textAlign = "center"; x.fillText("FICTÍCIO", 0, 0); x.restore();
    return new Promise(function(ok){ c.toBlob(function(b){ b.arrayBuffer().then(function(a){ ok(new Uint8Array(a)); }); }, "image/jpeg", .8); });
  }
  var E = window.EMPREENDIMENTOS || [];
  var BASE = [
    { id:"exemplo-0001", cad:"EX-0001", lat:-6.8912, lon:-38.5574, uf:"PB", mun:"Cajazeiras", emp:[E[0], E[1]], den:"Sítio Boa Esperança (fictício)", pessoa:"Maria Fictícia da Silva", tom:["#7fb2e0","#cfe3f2","#9c8a55","#6f6a3a"] },
    { id:"exemplo-0002", cad:"EX-0002", lat:-7.0091, lon:-37.9502, uf:"PB", mun:"Coremas", emp:[E[2]], den:"", pessoa:"", tom:["#9ab9d8","#e5edf2","#b49a62","#80713f"] }
  ];
  var GR = ["Área vistoriada","Acesso","Uso do solo","Benfeitorias","Interferências","Pontos críticos"];
  async function umaFicha(b, rev){
    var agora = new Date(Date.now() - (rev ? 0 : 86400000)), fotos = [], arqs = [], origem = [], h0 = new Date(agora.getTime() - 3 * 3600000);
    var n = b.pessoa ? 6 : 3;
    for(var i = 0; i < n; i++){
      var la = b.lat + (Math.random() - .5) * .006, lo = b.lon + (Math.random() - .5) * .006, quando = new Date(h0.getTime() + i * 420000);
      var uu = utm(la, lo), carimbo = [quando.toLocaleString("pt-BR"), parseInt(uu.zona, 10) + "M " + Math.round(uu.E) + " " + Math.round(uu.N), b.mun + " " + b.uf];   // data, coordenada, município (como o aplicativo de câmera)
      var d = await foto(1600, 1200, GR[i % GR.length], b.mun + "/" + b.uf + " · cadastro " + b.cad, carimbo, b.tom), h = await PACOTE_CAMPO.sha256(d);
      fotos.push({ hash:h, classe:"campo", grupo:GR[i % GR.length], legenda:["Vista geral da área no eixo da futura LT","Estrada vicinal de acesso, trecho em terra","Pastagem nativa com afloramentos","Cerca de arame farpado e porteira","Rede de distribuição cruzando a faixa","Trecho com erosão na encosta"][i],
        em:quando.toISOString(), gps:null, exif:i % 2 === 0 ? { lat:la, lon:lo, utm:utm(la, lo), data:quando.toISOString() } : null, entradaEm:agora.toISOString(), aparelho:"AP-EXEMPLO",
        original:{ nome:"IMG_2026121" + i + "_0" + (9 + i) + "41.jpg", tamanho:d.length * 3, tipo:"image/jpeg", modificado:quando.toISOString(), hash:h.split("").reverse().join("") }, derivado:{ larguraMax:2000, qualidade:.85, tamanho:d.length } });
      arqs.push({ hash:h, dados:d });
    }
    if(b.pessoa){
      var dd = await doc("CARTEIRA DE IDENTIDADE (FICTÍCIA)", ["Nome: " + b.pessoa, "RG: 0.000.000 SSP/PB", "CPF: 111.444.777-35 (número de teste)", "Documento inventado para demonstração"]), hd = await PACOTE_CAMPO.sha256(dd);
      fotos.push({ hash:hd, classe:"doc_pessoa", grupo:"RG", legenda:"Frente", pessoa:0, pessoaNome:b.pessoa, em:agora.toISOString(), entradaEm:agora.toISOString(), aparelho:"AP-EXEMPLO", original:{ nome:"doc_rg.jpg", tamanho:dd.length, tipo:"image/jpeg", modificado:agora.toISOString(), hash:hd }, derivado:{ larguraMax:2000, qualidade:.85, tamanho:dd.length } });
      arqs.push({ hash:hd, dados:dd });
      var dm = await doc("CERTIDÃO DE MATRÍCULA (FICTÍCIA)", ["Matrícula nº 0000 — Livro 2", "Imóvel: " + b.den, "Cartório de Registro de Imóveis (fictício)", "Documento inventado para demonstração"]), hm = await PACOTE_CAMPO.sha256(dm);
      fotos.push({ hash:hm, classe:"doc_imovel", grupo:"Matrícula / certidão de inteiro teor", legenda:"", em:agora.toISOString(), entradaEm:agora.toISOString(), aparelho:"AP-EXEMPLO", original:{ nome:"matricula.jpg", tamanho:dm.length, tipo:"image/jpeg", modificado:agora.toISOString(), hash:hm }, derivado:{ larguraMax:2000, qualidade:.85, tamanho:dm.length } });
      arqs.push({ hash:hm, dados:dm });
    }
    fotos.forEach(function(f){ origem.push({ arquivo:"fotos/" + f.hash + ".jpg", hash:f.hash, nomeOriginal:f.original.nome, tamanhoOriginal:f.original.tamanho, hashOriginal:f.original.hash, entradaEm:f.entradaEm, aparelho:"AP-EXEMPLO", fonte:"Exemplo fictício (escritório)", derivadoDe:"original reduzido para 2000 px, JPEG 0.85" }); });
    var ponto = { lat:b.lat, lon:b.lon, prec:6, em:h0.toISOString(), fonte:"aparelho", utm:utm(b.lat, b.lon) };
    var hist = [{ em:h0.toISOString(), campo:"cab.empreendimento", antes:null, depois:b.emp }, { em:h0.toISOString(), campo:"cab.ponto", antes:null, depois:ponto }];
    var r = { cab:{ empreendimento:b.emp, cadastro:b.cad, ponto:ponto, uf:b.uf, municipio:b.mun, data:h0.toLocaleDateString("pt-BR") },
      ident:{ localidade:"Localidade fictícia", ocupante:b.pessoa ? "" : "Ocupante não identificado", ocupacao:"Propriedade rural", fonte:["Observação direta"].concat(b.pessoa ? ["Informação de morador/ocupante"] : []) },
      acesso:{ forma:"Estrada vicinal", condicao:"Regular", revestimento:["Terra natural"], restricao:b.pessoa ? "Sim" : "Não", restricoes:b.pessoa ? ["Porteira","Cerca"] : undefined, torres:"Parcialmente favorável", descricao:"Acesso a partir da rodovia estadual por estrada de terra de cerca de 4 km (texto fictício)." },
      terra:{ uso:["Pastagem","Vegetação nativa"], relevo:["Suavemente ondulada"], aptidao:"Média", hidrico:b.pessoa ? ["Açude / barragem"] : ["Não identificado"], ambiental:["Não identificado"] },
      benf:{ ha:b.pessoa ? "Sim" : "Não", nrep:b.pessoa ? ["Cercas","Porteiras","Casa / moradia"] : undefined, rep:b.pessoa ? ["Pastagem nativa melhorada"] : undefined, fito:b.pessoa ? "Regular" : undefined },
      interf:{ fundiarias:["Não identificado"], ambientais:["Não identificado"], infra:b.pessoa ? ["Rede de distribuição"] : ["Não identificado"] },
      complex:{ nivel:b.pessoa ? "Média" : "", fatores:b.pessoa ? ["Benfeitorias relevantes"] : [] },
      obs:{ texto:"Ficha de EXEMPLO — todos os dados são inventados." },
      pessoas:{ lista:b.pessoa ? [{ papel:"Proprietário(a)", nome:b.pessoa, cpf:"111.444.777-35", rg:"0.000.000", rg_orgao:"SSP/PB", estado_civil:"Casado(a)", conjuge_nome:"José Fictício da Silva", conjuge_cpf:rev ? "529.982.247-25" : "", telefone:"(83) 90000-0000",
        end:{ logradouro:"Rua Imaginária", numero:"100", bairro:"Centro", uf:b.uf, municipio:b.mun, cep:"58900-000" } }] : [{ papel:"Proprietário(a)" }] },
      imovel:b.pessoa ? { denominacao:b.den, matricula:"0000", livro:"2", cartorio:"Cartório fictício", end:{ logradouro:"Zona rural", uf:b.uf, municipio:b.mun }, car_tem:"Possui", car_obs:"recibo fictício 0000", sigef_tem:"Não possui" } : {},
      fim:{ tecnico:"Técnico Fictício" } };
    if(rev) hist.push({ em:new Date().toISOString(), campo:"pessoas.lista.0.conjuge_cpf", antes:"", depois:"529.982.247-25" });
    var ficha = { _app:"ENPROL-NEO-Campo", _v:1, versaoForm:window.VERSAO_FORM, id:b.id, criadaEm:h0.toISOString(), atualizadaEm:agora.toISOString(), aparelho:"AP-EXEMPLO",
      visitas:[{ inicio:h0.toISOString() }].concat(rev ? [{ inicio:new Date().toISOString() }] : []), r:r, fotos:fotos, historico:hist,
      revisao:rev || 0, revisoes:rev ? [{ n:1, tipo:"Correção", motivo:"escritório pediu CPF do cônjuge (exemplo)", em:new Date().toISOString(), aparelho:"AP-EXEMPLO", exportadaEm:new Date().toISOString() }] : undefined,
      exportadaEm:agora.toISOString(), versaoApp:"campo-form" + window.VERSAO_FORM };
    var u8 = await PACOTE_CAMPO.montar(ficha, arqs, origem);
    return { blob:new Blob([u8], { type:"application/zip" }), nome:"NEO_Campo_Cad" + b.cad + "_" + agora.toISOString().slice(0, 10) + (rev ? "_rev" + rev : "") + "_EXEMPLO.zip" };
  }
  window.EXEMPLO = { pacotes:async function(){ return [await umaFicha(BASE[0], 0), await umaFicha(BASE[1], 0), await umaFicha(BASE[0], 1)]; } };
})();
