/* Relatórios em PDF da Ficha de Campo (recebimento no escritório): ficha, relatório fotográfico, documentos.
   Desenho pela moldura de docpdf.js (padrão do manual da INFRA). Cada função recebe o pacote lido (PACOTE_CAMPO.ler)
   e o registro do pacote recebido, e devolve um Blob PDF. Gerado no navegador: os dados não saem da máquina. */
(function(){
  var LOGOS = null;
  async function logos(){ if(!LOGOS) LOGOS = { C:await DOCPDF.carregarImg(LOGOS_PDF.neoenergia), E:await DOCPDF.carregarImg(LOGOS_PDF.enprol) }; return LOGOS; }
  function cab(f){ return (f.r && f.r.cab) || {}; }
  function emps(f){ var e = cab(f).empreendimento; return Array.isArray(e) ? e : (e ? [String(e)] : []); }
  function ident(f, prod){ var c = cab(f); return prod + " (pré-cadastro): NEOENERGIA · Cadastro nº " + (c.cadastro || "s/n") + (c.municipio ? " · " + c.municipio + "/" + (c.uf || "") : "") + (f.revisao ? " · rev. " + f.revisao : ""); }
  function dt(iso){ if(!iso) return ""; var d = new Date(iso); return isNaN(d) ? String(iso) : d.toLocaleString("pt-BR", { day:"2-digit", month:"2-digit", year:"numeric", hour:"2-digit", minute:"2-digit" }); }
  function pegar(r, p){ var o = r; for(var i = 0; i < p.length; i++){ if(o == null) return undefined; o = o[p[i]]; } return o; }
  function vazio(v){ return v == null || v === "" || (Array.isArray(v) && !v.length) || (typeof v === "object" && !Array.isArray(v) && !Object.keys(v).length); }
  function visivel(r, q, base){ if(q.soSeTem) return !vazio(pegar(r, base.concat(q.id))); if(!q.se) return true; var v = pegar(r, base.concat(q.se.q)), al = [].concat(q.se.v); return Array.isArray(v) ? v.some(function(x){ return al.indexOf(x) >= 0; }) : al.indexOf(v) >= 0; }
  function txt(q, v, r, base){
    if(vazio(v)) return q.obrig ? "NÃO PREENCHIDO" : "—";
    if(q.tipo === "gps") return v.lat.toFixed(6) + ", " + v.lon.toFixed(6) + "\n" + utmTxt(v) + (v.prec ? " (±" + Math.round(v.prec) + " m)" : "");
    if(q.tipo === "grupo") return enderecoTxt(v) ? enderecoTxt(v) + (q.copiaDe && typeof (r.imovel || {}).end_mesmo_de === "number" ? " (mesmo de correspondência)" : "") : "—";
    var outro = pegar(r, base.concat(q.id + "_outro"));
    if(Array.isArray(v)) return v.map(function(x){ return x === "Outro" ? "Outro: " + (outro || "?") : x; }).join("; ");
    if(v === "Outro") return "Outro: " + (outro || "?");
    return typeof v === "object" ? JSON.stringify(v) : String(v);
  }
  function linhasDe(qs, r, base){ var out = []; qs.forEach(function(q){ if(!visivel(r, q, base)) return; out.push([q.t, txt(q, pegar(r, base.concat(q.id)), r, base)]); }); return out; }
  var COLS = [{ t:"Item", w:58 }, { t:"Informação de campo", w:102 }];
  function corFalta(ls){ return function(i, k){ return k === 1 && ls[i][1] === "NÃO PREENCHIDO" ? [180, 95, 6] : null; }; }

  /* ---- ficha completa ---- */
  async function ficha(l, p, completo){
    var f = l.ficha, r = f.r || {}, c = cab(f), D = DOCPDF.documento({ logos:await logos(), ident:ident(f, completo ? "Relatório de Campo" : "Ficha de Campo") }), n = 0;
    D.tituloDoc(completo ? "Relatório de campo — pré-cadastro" : "Ficha de campo — pré-cadastro", emps(f).join("  ·  ") || "empreendimento não marcado");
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
    D.par(completo ? "As fotografias estão no fim deste relatório; as imagens dos documentos, no PDF de documentos digitalizados." : "As fotografias estão no Relatório fotográfico desta ficha; os documentos, no PDF de documentos digitalizados.", { tam:9, estilo:"italic", cor:[90, 100, 115], lh:4.4 });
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
    if(completo){ D.novaPagina(); await mapa(D, f, ++n); D.novaPagina(); D.topico(++n, "Relatório fotográfico"); figuras(D, l, ["campo"], 2); }
    return pdf.output("blob");
  }

  /* ---- mapa das fotos: imagem de satélite com os alfinetes e a tabela de coordenadas ---- */
  async function mapa(D, f, n){
    var im = await mapaImagem(f), fs = (f.fotos || []).filter(function(x){ return (x.classe || "campo") === "campo"; }), gr = {};
    D.topico(n, "Localização das fotografias");
    if(im){ fs.forEach(function(x){ if(coordFoto(x)) gr[x.grupo || "Sem grupo"] = 1; });
      D.figura(im.url, 160, 160 * im.h / im.w, "Mapa 01 – Alfinetes numerados conforme o relatório fotográfico; estrela: ponto vistoriado", OBS_MAPA + (im.fora.length ? " Fora do quadro, longe das demais: foto(s) " + im.fora.join(", ") + "." : "") + " Base: Esri World Imagery" + (CAMADAS ? "; traçado (cor do empreendimento; eixo tracejado), torres (quadrado) e limite dos imóveis (amarelo): projeto QGIS ENPROL de " + dataBR(CAMADAS.projetoEm, false) : "") + ".");
      var pdf = D.pdf, x = DOCPDF.T.pagina.mEsq; pdf.setFont("helvetica", "normal"); pdf.setFontSize(8.5);
      Object.keys(gr).forEach(function(g){ var w = pdf.getTextWidth(g) + 10; if(x + w > 190){ x = DOCPDF.T.pagina.mEsq; D.y += 5; } var h = corGrupo(g); pdf.setFillColor(parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)); pdf.circle(x + 1.6, D.y - 1, 1.5, "F"); pdf.setTextColor(40, 51, 63); pdf.text(g, x + 4.4, D.y); x += w; }); D.y += 5;
    } else D.par("Mapa não gerado: " + (fs.some(coordFoto) || (cab(f).ponto || {}).lat != null ? "sem acesso às imagens de satélite (internet) no momento da emissão." : "não há coordenada nas fotografias nem no ponto vistoriado."), { tam:10 });
    if(fs.length) D.tabela([{ t:"Foto", w:14 }, { t:"Grupo", w:40 }, { t:"Coordenada UTM (SIRGAS 2000)", w:56 }, { t:"Origem da coordenada", w:50 }], fs.map(function(ft, i){ var co = coordFoto(ft); return [String(i + 1).padStart(2, "0"), ft.grupo || "", co ? utmCurta(co) : "sem localização", co ? co.fonte : "—"]; }), { rotulo:true });
  }

  /* ---- relatório fotográfico (2 por página) e documentos (1 por página) ---- */
  async function fotosPDF(l, p, classes, porPagina, produto){
    var f = l.ficha, c = cab(f), D = DOCPDF.documento({ logos:await logos(), ident:ident(f, produto) }), pdf = D.pdf;
    D.tituloDoc(produto, "Cadastro nº " + (c.cadastro || "s/n") + (c.municipio ? " · " + c.municipio + "/" + (c.uf || "") : "") + (c.data ? " · vistoria em " + c.data : "") + (emps(f).length ? "\n" + emps(f).join("  ·  ") : ""));
    if(!figuras(D, l, classes, porPagina)) D.par("Nenhuma imagem nesta ficha.");
    return pdf.output("blob");
  }
  function figuras(D, l, classes, porPagina){
    var f = l.ficha, pdf = D.pdf, P = DOCPDF.T.pagina, nImg = 0;
    var primeira = true, alturaUtil = P.fimConteudo - P.topoConteudo - 4, slot = alturaUtil / porPagina;
    classes.forEach(function(classe){
      var s = FORM.filter(function(x){ return x.tipo === "fotos" && x.classe === classe; })[0] || { rotulo:"Foto", t:classe }, fs = (f.fotos || []).filter(function(x){ return (x.classe || "campo") === classe; });
      if(classes.length > 1 && fs.length){ if(!primeira){ D.novaPagina(); } D.sub(s.t + " (" + fs.length + ")"); }
      fs.forEach(function(ft, i){
        var d = l.fotos[ft.hash]; if(!d) return; nImg++;
        var pr = pdf.getImageProperties(d), legH = 18, maxH = slot - legH - 6, w = 160, h = w * pr.height / pr.width;
        if(h > maxH){ h = maxH; w = h * pr.width / pr.height; }
        var resto = P.fimConteudo - D.y - legH;   // título no alto da página: a foto encolhe até 75% para caber, em vez de deixar o vão
        if(h > resto && resto >= h * .75){ h = resto; w = h * pr.width / pr.height; }
        if(D.y + h + legH > P.fimConteudo){ D.novaPagina(); h = Math.min(maxH, 160 * pr.height / pr.width); w = h * pr.width / pr.height; }
        var co = classe === "campo" ? coordFoto(ft) : null;
        var leg = (s.rotulo || "Foto") + " " + String(i + 1).padStart(2, "0") + " – " + (ft.pessoaNome ? ft.pessoaNome + " · " : "") + (ft.grupo || "") + (ft.legenda ? ": " + ft.legenda : "");
        var fonte = "Fonte: vistoria de campo" + (ft.em ? ", " + dt(ft.em) : "") + (co ? " · " + co.lat.toFixed(6) + ", " + co.lon.toFixed(6) + " · " + utmTxt(co) : "") + ". Arquivo SHA-256 " + ft.hash.slice(0, 12) + ".";
        D.figura(d, w, h, leg, fonte);
      });
      primeira = false;
    });
    return nImg;
  }

  window.REL = {
    completo:function(l, p){ return ficha(l, p, true); },
    ficha:function(l, p){ return ficha(l, p, false); },
    fotos:function(l, p){ return fotosPDF(l, p, ["campo"], 2, "Relatório fotográfico"); },
    docs:function(l, p){ return fotosPDF(l, p, ["doc_pessoa", "doc_imovel"], 1, "Documentos digitalizados"); }
  };
})();
