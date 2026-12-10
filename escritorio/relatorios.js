/* Relatórios em PDF da Ficha de Campo (recebimento no escritório): ficha, relatório fotográfico, documentos.
   Desenho pela moldura de docpdf.js (padrão do manual da INFRA). Cada função recebe o pacote lido (PACOTE_CAMPO.ler)
   e o registro do pacote recebido, e devolve um Blob PDF. Gerado no navegador: os dados não saem da máquina. */
(function(){
  var LOGOS = null;
  async function logos(){ if(!LOGOS) LOGOS = { C:await DOCPDF.carregarImg("../identidade/logo-neoenergia-horizontal.png"), E:await DOCPDF.carregarImg("../campo/logo-enprol.jpg") }; return LOGOS; }
  function cab(f){ return (f.r && f.r.cab) || {}; }
  function emps(f){ var e = cab(f).empreendimento; return Array.isArray(e) ? e : (e ? [String(e)] : []); }
  function ident(f, prod){ var c = cab(f); return prod + " (pré-cadastro): NEOENERGIA · Cadastro nº " + (c.cadastro || "s/n") + (c.municipio ? " · " + c.municipio + "/" + (c.uf || "") : "") + (f.revisao ? " · rev. " + f.revisao : ""); }
  function dt(iso){ if(!iso) return ""; var d = new Date(iso); return isNaN(d) ? String(iso) : d.toLocaleString("pt-BR", { day:"2-digit", month:"2-digit", year:"numeric", hour:"2-digit", minute:"2-digit" }); }
  function pegar(r, p){ var o = r; for(var i = 0; i < p.length; i++){ if(o == null) return undefined; o = o[p[i]]; } return o; }
  function vazio(v){ return v == null || v === "" || (Array.isArray(v) && !v.length) || (typeof v === "object" && !Array.isArray(v) && !Object.keys(v).length); }
  function visivel(r, q, base){ if(!q.se) return true; var v = pegar(r, base.concat(q.se.q)), al = [].concat(q.se.v); return Array.isArray(v) ? v.some(function(x){ return al.indexOf(x) >= 0; }) : al.indexOf(v) >= 0; }
  function txt(q, v, r, base){
    if(vazio(v)) return q.obrig ? "NÃO PREENCHIDO" : "—";
    if(q.tipo === "gps") return v.lat.toFixed(6) + ", " + v.lon.toFixed(6) + "\n" + utmTxt(v) + (v.prec ? " (±" + Math.round(v.prec) + " m)" : "");
    if(q.tipo === "grupo") return enderecoTxt(v) || "—";
    var outro = pegar(r, base.concat(q.id + "_outro"));
    if(Array.isArray(v)) return v.map(function(x){ return x === "Outro" ? "Outro: " + (outro || "?") : x; }).join("; ");
    if(v === "Outro") return "Outro: " + (outro || "?");
    return typeof v === "object" ? JSON.stringify(v) : String(v);
  }
  function linhasDe(qs, r, base){ var out = []; qs.forEach(function(q){ if(!visivel(r, q, base)) return; out.push([q.t, txt(q, pegar(r, base.concat(q.id)), r, base)]); }); return out; }
  var COLS = [{ t:"Item", w:58 }, { t:"Informação de campo", w:102 }];
  function corFalta(ls){ return function(i, k){ return k === 1 && ls[i][1] === "NÃO PREENCHIDO" ? [180, 95, 6] : null; }; }

  /* ---- ficha completa ---- */
  async function ficha(l, p){
    var f = l.ficha, r = f.r || {}, c = cab(f), D = DOCPDF.documento({ logos:await logos(), ident:ident(f, "Ficha de Campo") }), n = 0;
    D.tituloDoc("Ficha de campo — pré-cadastro", emps(f).join("  ·  ") || "empreendimento não marcado");
    var pt = c.ponto || {}, ls0 = [["Cadastro nº", c.cadastro], ["Empreendimento(s)", emps(f).join("\n")], ["Município / UF", [c.municipio, c.uf].filter(Boolean).join(" / ")],
      ["Coordenada do ponto vistoriado", pt.lat != null ? pt.lat.toFixed(6) + ", " + pt.lon.toFixed(6) + "\n" + utmTxt(pt) : "NÃO PREENCHIDO"], ["Data da vistoria", c.data],
      ["Técnico responsável", (r.fim || {}).tecnico], ["Revisão do envio", String(f.revisao || 0)]];
    D.tabela(COLS, ls0, { rotulo:true, semCab:true, corCelula:corFalta(ls0) });
    var pend = pendencias(f);
    if(pend.length){ D.y += 2; D.par("Pendências obrigatórias no envio (" + pend.length + "): " + pend.join("; ") + ".", { tam:9, cor:[180, 95, 6], lh:4.4 }); }
    FORM.forEach(function(s){
      if(s.tipo === "fotos" || s.id === "cab" || s.id === "fim") return;
      D.topico(++n, s.t);
      (s.q || []).forEach(function(q){
        if(q.tipo === "lista"){ var ls = pegar(r, [s.id, q.id]) || [];
          if(!ls.length) D.par("Nenhuma pessoa informada.", { tam:10 });
          ls.forEach(function(it, i){ D.sub((i + 1) + ". " + (it.nome || "Pessoa sem nome") + (it.papel ? " — " + it.papel : ""));
            var lp = linhasDe(q.campos.filter(function(c){ return c.id !== "nome" && c.id !== "papel"; }), r, [s.id, q.id, i]); D.tabela(COLS, lp, { rotulo:true, semCab:true, corCelula:corFalta(lp) }); });
          return; }
      });
      var lq = linhasDe((s.q || []).filter(function(q){ return q.tipo !== "lista"; }), r, [s.id]);
      if(lq.length) D.tabela(COLS, lq, { rotulo:true, semCab:true, corCelula:corFalta(lq) });
      if(s.nota) D.par(s.nota, { tam:8.5, estilo:"italic", cor:[90, 100, 115], lh:4 });
    });
    // fotos e documentos: contagem por grupo
    D.topico(++n, "Fotografias e documentos");
    var lf = [];
    FORM.filter(function(s){ return s.tipo === "fotos"; }).forEach(function(s){ var fs = (f.fotos || []).filter(function(x){ return (x.classe || "campo") === s.classe; }), g = {};
      fs.forEach(function(x){ g[x.grupo || "sem grupo"] = (g[x.grupo || "sem grupo"] || 0) + 1; });
      lf.push([s.t + " (" + fs.length + ")", Object.keys(g).map(function(k){ return k + ": " + g[k]; }).join("; ") || "nenhuma"]); });
    D.tabela([{ t:"Conjunto", w:58 }, { t:"Quantidade por grupo", w:102 }], lf, { rotulo:true });
    D.par("As fotografias estão no Relatório fotográfico desta ficha; os documentos, no PDF de documentos digitalizados.", { tam:9, estilo:"italic", cor:[90, 100, 115], lh:4.4 });
    // rastreabilidade
    D.topico(++n, "Rastreabilidade do envio");
    var vis = (f.visitas || []).map(function(v){ return dt(v.inicio); }).join("; ");
    D.tabela(COLS, [["Visitas registradas", vis], ["Aparelho / formulário", (f.aparelho || "?") + " / v" + (f.versaoForm || "?")], ["Exportada no celular", dt(f.exportadaEm)],
      ["Pacote recebido", p.nomeArquivo + " — " + dt(p.recebidoEm) + (p.recebidoPor ? " — " + p.recebidoPor : "")], ["SHA-256 do pacote", p.id], ["Id da ficha", f.id],
      ["Integridade", "cada arquivo do pacote conferido pelo SHA-256 gravado no celular" + (l.avisos.length ? "; avisos: " + l.avisos.join("; ") : "")]], { rotulo:true, semCab:true });
    // fecho: técnico
    D.cabe(30); D.y += 14; var pdf = D.pdf, P = DOCPDF.T.pagina;
    pdf.setDrawColor(0, 0, 0); pdf.setLineWidth(0.3); pdf.line(P.centro - 40, D.y, P.centro + 40, D.y);
    pdf.setFont("helvetica", "bold"); pdf.setFontSize(11); pdf.setTextColor(0, 0, 0); pdf.text((r.fim || {}).tecnico || "Técnico responsável", P.centro, D.y + 5, { align:"center" });
    pdf.setFont("helvetica", "normal"); pdf.setFontSize(10.5); pdf.text("Técnico responsável pela vistoria" + (c.data ? " — " + c.data : ""), P.centro, D.y + 10.5, { align:"center" });
    return pdf.output("blob");
  }

  /* ---- relatório fotográfico (2 por página) e documentos (1 por página) ---- */
  async function fotosPDF(l, p, classes, porPagina, produto){
    var f = l.ficha, c = cab(f), D = DOCPDF.documento({ logos:await logos(), ident:ident(f, produto) }), pdf = D.pdf, P = DOCPDF.T.pagina, nImg = 0;
    D.tituloDoc(produto, "Cadastro nº " + (c.cadastro || "s/n") + (c.municipio ? " · " + c.municipio + "/" + (c.uf || "") : "") + (c.data ? " · vistoria em " + c.data : "") + (emps(f).length ? "\n" + emps(f).join("  ·  ") : ""));
    var primeira = true, alturaUtil = P.fimConteudo - P.topoConteudo - 4, slot = alturaUtil / porPagina;
    classes.forEach(function(classe){
      var s = FORM.filter(function(x){ return x.tipo === "fotos" && x.classe === classe; })[0] || { rotulo:"Foto", t:classe }, fs = (f.fotos || []).filter(function(x){ return (x.classe || "campo") === classe; });
      if(classes.length > 1 && fs.length){ if(!primeira){ D.novaPagina(); } D.sub(s.t + " (" + fs.length + ")"); }
      fs.forEach(function(ft, i){
        var d = l.fotos[ft.hash]; if(!d) return; nImg++;
        var pr = pdf.getImageProperties(d), legH = 18, maxH = slot - legH - 6, w = 160, h = w * pr.height / pr.width;
        if(h > maxH){ h = maxH; w = h * pr.width / pr.height; }
        if(D.y + h + legH > P.fimConteudo) D.novaPagina();
        var co = ft.exif && ft.exif.lat != null ? ft.exif : (ft.gps && ft.gps.lat != null ? ft.gps : null);
        var leg = (s.rotulo || "Foto") + " " + String(i + 1).padStart(2, "0") + " – " + (ft.pessoaNome ? ft.pessoaNome + " · " : "") + (ft.grupo || "") + (ft.legenda ? ": " + ft.legenda : "");
        var fonte = "Fonte: vistoria de campo" + (ft.em ? ", " + dt(ft.em) : "") + (co ? " · " + co.lat.toFixed(6) + ", " + co.lon.toFixed(6) + " · " + utmTxt(co) : "") + ". Arquivo SHA-256 " + ft.hash.slice(0, 12) + ".";
        D.figura(d, w, h, leg, fonte);
      });
      primeira = false;
    });
    if(!nImg) D.par("Nenhuma imagem nesta ficha.");
    return pdf.output("blob");
  }

  window.REL = {
    ficha:ficha,
    fotos:function(l, p){ return fotosPDF(l, p, ["campo"], 2, "Relatório fotográfico"); },
    docs:function(l, p){ return fotosPDF(l, p, ["doc_pessoa", "doc_imovel"], 1, "Documentos digitalizados"); }
  };
})();
