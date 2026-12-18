/* DOCPDF (NEOENERGIA) — moldura dos PDFs: página A4, cabeçalho, rodapé, título de tópico, tabela, figura.
   Cópia ENXUTA do motor da INFRA (`app-html/src/js/097-docpdf-motor-de-documento-pdf.js`, commit be9138c), com os
   MESMOS tokens (MANUAL-PADRAO-DE-DOCUMENTO.md da INFRA, rev. 1): margens 30/20, cabeçalho em y 13–25, rodapé a partir
   de y 271, centro de alinhamento x = 110. Registrado em docs/ORIGEM-DO-CODIGO.md.
   Diferenças: sem capa DESP (os documentos daqui são "sem capa", §2.4.3); logo do contratante = NEOENERGIA;
   fonte do corpo = helvetica (a Carlito da INFRA não foi trazida). Valores: NÃO alterar sem o OK do Fernando. */
(function(){
  var T = {
    pagina: { W:210, H:297, mEsq:30, mDir:20, mInf:10, topoConteudo:30, fimConteudo:268, centro:110 },
    cab: { logoY:13, logoH:8, identY:23, identTam:7, identCor:[90,90,90], larguraIdent:136, reguaY:25, reguaCor:[31,111,192], reguaLarg:0.5, rotuloPagina:"Página | " },
    rod: { reguaDist:26, reguaCor:[31,111,192], reguaLarg:0.4, fonte:"times", tam:6, cor:[90,100,115], y0:3.2, passo:2.8, telDx:33 },
    enderecos: [
      "Av. Des. Moreira, n° 1300, T. Norte, Conj. 1016/1021, Aldeota, 60.170-002, Fortaleza-CE",
      "Rua Idelfonso Freire, nº 106, Sala 202, Centro, 56.506-520, Arcoverde-PE",
      "Rua Pedro Batista Ferreira, nº 278, Centro, 76.500-000, Santa Terezinha de Goiás-GO",
      "Rua Nilo Peçanha, 25, 1º Andar, Sala 07, Centro, 47.640-000, Santa Maria da Vitória-BA",
      "Rua Irmã Ambrosina, nº 249, Conj 03 e 04, Centro, 61.760-405, Eusébio-CE",
      "Rua dos Timbiras, nº 2213, Conj.1206/1209, Lourdes, 30.140-069, Belo Horizonte-MG"
    ],
    telefones: ["(+55 85) 3289-6363","(+55 85) 3289-6363","(+55 85) 3289-6363","(+55 85) 3289-6363","(+55 85) 3289-6363","(+55 31) 3253-5500"],
    email: "comercial@enprol.com.br",
    tituloDoc: { tam:13.5 },
    topico: { tam:13.5, cor:[0,0,0], reguaDy:2.6, reguaCor:[70,70,70], reguaLarg:0.3, depois:7, recuoNumero:11 },
    corpo: { tam:11, lh:5.8 },
    espaco: { antes:6.5, manterJunto:12 },
    tabela: { cabAlt:7, cabFundo:[218,232,246], cabTexto:[20,41,74], cabTy:4.6, reguaCor:[31,111,192], reguaLarg:0.6,
              zebra:[250,252,254], linhaCor:[237,241,245], linhaLarg:0.2, tam:8.5, cor:[40,51,63], lh:3.9 },
    figura: { larguraMax:160, legendaTam:9.5, legendaLarg:152, legendaLh:4.4, legendaDy:3.5, fonteTam:8.5, fonteCor:[90,100,115], fonteDy:6.5 }
  };
  function cor(pdf, m, c){ pdf[m](c[0], c[1], c[2]); }
  function logo(pdf, img, x, y, h, aEsq){ if(!img) return; try{ var w = h * img.w / img.h; pdf.addImage(img.src, img.fmt, aEsq ? x : x - w, y, w, h); }catch(e){} }
  // cabeçalho + rodapé da página corrente. o: { logos:{ C (contratante), E (ENPROL) }, ident, pagina }
  function moldura(pdf, o){
    var P = T.pagina, C = T.cab, R = T.rod, xR = P.W - P.mDir;
    logo(pdf, o.logos.C, P.mEsq, C.logoY, C.logoH, true); logo(pdf, o.logos.E, xR, C.logoY, C.logoH, false);
    pdf.setFont("helvetica", "normal"); pdf.setFontSize(C.identTam); cor(pdf, "setTextColor", C.identCor);
    pdf.text(pdf.splitTextToSize(String(o.ident || ""), C.larguraIdent)[0] || "", P.mEsq, C.identY);
    pdf.text(C.rotuloPagina + o.pagina, xR, C.identY, { align:"right" });
    cor(pdf, "setDrawColor", C.reguaCor); pdf.setLineWidth(C.reguaLarg); pdf.line(P.mEsq, C.reguaY, xR, C.reguaY);
    var yl = P.H - R.reguaDist; cor(pdf, "setDrawColor", R.reguaCor); pdf.setLineWidth(R.reguaLarg); pdf.line(P.mEsq, yl, xR, yl);
    pdf.setFont(R.fonte, "normal"); pdf.setFontSize(R.tam); cor(pdf, "setTextColor", R.cor);
    for(var i = 0, yy = yl + R.y0; i < T.enderecos.length; i++, yy += R.passo){ pdf.text(T.enderecos[i], P.mEsq, yy); pdf.text(T.telefones[i], xR - R.telDx, yy, { align:"right" }); pdf.text(T.email, xR, yy, { align:"right" }); }
  }
  // documento com fluxo: devolve { pdf, y, novaPagina(), cabe(h), tituloDoc(t), topico(n, t), tabela(cols, linhas, o), par(t), figura(...) }
  function documento(o){
    var pdf = new window.jspdf.jsPDF({ unit:"mm", format:"a4", compress:true }), P = T.pagina, n = 1, D;
    function pag(){ moldura(pdf, { logos:o.logos, ident:o.ident, pagina:n }); }
    pag();
    D = { pdf:pdf, T:T, y:P.topoConteudo + 4,
      novaPagina:function(){ pdf.addPage(); n++; pag(); D.y = P.topoConteudo + 4; },
      cabe:function(h){ if(D.y + h > P.fimConteudo){ D.novaPagina(); return false; } return true; },
      tituloDoc:function(t, sub){ pdf.setFont("helvetica", "bold"); pdf.setFontSize(T.tituloDoc.tam); pdf.setTextColor(0, 0, 0); pdf.text(String(t).toUpperCase(), P.centro, D.y + 2, { align:"center" }); D.y += 8;
        if(sub){ pdf.setFont("helvetica", "normal"); pdf.setFontSize(9.5); pdf.setTextColor(60, 70, 85); pdf.splitTextToSize(sub, 150).forEach(function(l){ pdf.text(l, P.centro, D.y, { align:"center" }); D.y += 4.4; }); D.y += 2; } },
      topico:function(num, t){ var K = T.topico; D.y += T.espaco.antes; D.cabe(K.depois + T.espaco.manterJunto + 4);
        pdf.setFont("helvetica", "bold"); pdf.setFontSize(K.tam); cor(pdf, "setTextColor", K.cor);
        var lt = pdf.splitTextToSize(String(t).toUpperCase(), P.W - P.mDir - P.mEsq - K.recuoNumero);
        pdf.text(num + ".", P.mEsq, D.y); lt.forEach(function(x, i){ if(i){ D.y += 5.6; } pdf.text(x, P.mEsq + K.recuoNumero, D.y); });
        cor(pdf, "setDrawColor", K.reguaCor); pdf.setLineWidth(K.reguaLarg); pdf.line(P.mEsq, D.y + K.reguaDy, P.W - P.mDir, D.y + K.reguaDy); D.y += K.depois; },
      sub:function(t){ D.cabe(6.2 + T.tabela.cabAlt + 2 * 8);   // nunca sozinho no pé: junto com 2 linhas
        pdf.setFont("helvetica", "bold"); pdf.setFontSize(10.5); pdf.setTextColor(20, 41, 74); pdf.text(String(t), P.mEsq, D.y + 1); D.y += 6.2; },
      par:function(t, o2){ o2 = o2 || {}; pdf.setFont("helvetica", o2.estilo || "normal"); pdf.setFontSize(o2.tam || T.corpo.tam); var c = o2.cor || [0, 0, 0]; pdf.setTextColor(c[0], c[1], c[2]);
        var lh = o2.lh || T.corpo.lh; pdf.splitTextToSize(String(t), 160).forEach(function(l){ D.cabe(lh); pdf.text(l, P.mEsq, D.y); D.y += lh; }); D.y += 1.5; },
      // tabela: cols [{ t, w }], linhas [[...]]; zebra, filete, cabeçalho repetido em página nova
      tabela:function(cols, linhas, o2){ var K = T.tabela, x0 = P.mEsq; o2 = o2 || {};
        function cab(){ if(o2.semCab) return; cor(pdf, "setFillColor", K.cabFundo); pdf.rect(x0, D.y, 160, K.cabAlt, "F");
          pdf.setFont("helvetica", "bold"); pdf.setFontSize(9); cor(pdf, "setTextColor", K.cabTexto); var x = x0;
          cols.forEach(function(c){ pdf.text(c.t, x + 2, D.y + K.cabTy); x += c.w; });
          cor(pdf, "setDrawColor", K.reguaCor); pdf.setLineWidth(K.reguaLarg); pdf.line(x0, D.y + K.cabAlt, x0 + 160, D.y + K.cabAlt); D.y += K.cabAlt; }
        D.cabe(K.cabAlt + 10); cab();
        linhas.forEach(function(ln, i){ pdf.setFontSize(K.tam);
          var partes = ln.map(function(v, k){ pdf.setFont("helvetica", k === 0 && o2.rotulo ? "bold" : "normal"); return pdf.splitTextToSize(v == null || v === "" ? "—" : String(v), cols[k].w - 4); });
          var h = Math.max.apply(null, partes.map(function(p){ return p.length; })) * K.lh + 2.4;
          if(D.y + h > P.fimConteudo){ D.novaPagina(); cab(); }
          pdf.setFontSize(K.tam);   // a moldura da página nova deixa a letra do rodapé (6 pt)
          if(i % 2){ cor(pdf, "setFillColor", K.zebra); pdf.rect(x0, D.y, 160, h, "F"); }
          var x = x0; partes.forEach(function(p, k){ pdf.setFont("helvetica", k === 0 && o2.rotulo ? "bold" : "normal"); var cc = (o2.corCelula && o2.corCelula(i, k)) || K.cor; cor(pdf, "setTextColor", cc); pdf.text(p, x + 2, D.y + 3.6, { lineHeightFactor:K.lh / (K.tam * 0.3528) }); x += cols[k].w; });
          cor(pdf, "setDrawColor", K.linhaCor); pdf.setLineWidth(K.linhaLarg); pdf.line(x0, D.y + h, x0 + 160, D.y + h); D.y += h; });
        D.y += 2; },
      // figura centrada em x = 110, legenda "Imagem N – …" (negrito-itálico 9,5) e "Fonte: …" (itálico 8,5)
      figura:function(img, w, h, legenda, fonte){ var F = T.figura;
        pdf.addImage(img, "JPEG", P.centro - w / 2, D.y, w, h, undefined, "FAST"); D.y += h + F.legendaDy + 1;
        pdf.setFont("helvetica", "bolditalic"); pdf.setFontSize(F.legendaTam); pdf.setTextColor(0, 0, 0);
        pdf.splitTextToSize(legenda, F.legendaLarg).forEach(function(l){ pdf.text(l, P.centro, D.y, { align:"center" }); D.y += F.legendaLh; });
        if(fonte){ pdf.setFont("helvetica", "italic"); pdf.setFontSize(F.fonteTam); cor(pdf, "setTextColor", F.fonteCor); pdf.splitTextToSize(fonte, F.legendaLarg).forEach(function(l){ pdf.text(l, P.centro, D.y + 0.5, { align:"center" }); D.y += 3.8; }); }
        D.y += 4; }
    };
    return D;
  }
  // carrega uma imagem (URL) como dataURL com largura/altura, para os logos
  function carregarImg(url){ return fetch(url).then(function(r){ if(!r.ok) throw new Error(url); return r.blob(); }).then(function(b){ return new Promise(function(ok){ var fr = new FileReader(); fr.onload = function(){ var im = new Image(); im.onload = function(){ ok({ src:fr.result, w:im.naturalWidth, h:im.naturalHeight, fmt:/png/i.test(b.type) ? "PNG" : "JPEG" }); }; im.onerror = function(){ ok(null); }; im.src = fr.result; }; fr.readAsDataURL(b); }); }).catch(function(){ return null; }); }
  window.DOCPDF = { T:T, moldura:moldura, documento:documento, carregarImg:carregarImg };
})();
