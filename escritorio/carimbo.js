/* CARIMBO — lê a coordenada gravada na própria foto pelo aplicativo de câmera (OCR no navegador, nada sai da máquina).
   O miolo é cópia do Relatório de Campo da INFRA (js/130, ver docs/ORIGEM-DO-CODIGO.md): carimbo "24L 815910 9059907" no canto
   inferior direito, votação entre leituras e correção de um dígito pela proximidade das demais fotos.
   Daqui: a entrada/saída (CARIMBO.ler, CARIMBO.interpretar) e a 3ª tentativa, para carimbo em latitude/longitude em qualquer lado. */
(function(){
  "use strict";
  function carregarImg(src){ return new Promise(function(res){ if(!src) return res(null); var im = new Image(); im.onload = function(){ res(im); }; im.onerror = function(){ res(null); }; im.src = src; }); }

  /* ===== INÍCIO do trecho copiado da INFRA, sem alteração ===== */
  var UA = 6378137.0, UF = 1/298.257222101, UE2 = 2*UF - UF*UF, UK0 = 0.9996;
  function utmInvF(E, Nn, fuso, sul){
    var mc = -183 + 6*fuso, rad = Math.PI/180;
    var x = E - 500000, y = sul ? Nn - 10000000 : Nn;
    var ep2 = UE2/(1-UE2), e1 = (1 - Math.sqrt(1-UE2))/(1 + Math.sqrt(1-UE2));
    var M = y/UK0, mu = M/(UA*(1 - UE2/4 - 3*UE2*UE2/64 - 5*Math.pow(UE2,3)/256));
    var p = mu + (3*e1/2 - 27*Math.pow(e1,3)/32)*Math.sin(2*mu)
              + (21*e1*e1/16 - 55*Math.pow(e1,4)/32)*Math.sin(4*mu)
              + (151*Math.pow(e1,3)/96)*Math.sin(6*mu);
    var C1 = ep2*Math.cos(p)*Math.cos(p), T1 = Math.tan(p)*Math.tan(p);
    var N1 = UA/Math.sqrt(1 - UE2*Math.sin(p)*Math.sin(p));
    var R1 = UA*(1-UE2)/Math.pow(1 - UE2*Math.sin(p)*Math.sin(p), 1.5);
    var D = x/(N1*UK0);
    var lat = p - (N1*Math.tan(p)/R1)*(D*D/2 - (5 + 3*T1 + 10*C1 - 4*C1*C1 - 9*ep2)*Math.pow(D,4)/24
            + (61 + 90*T1 + 298*C1 + 45*T1*T1 - 252*ep2 - 3*C1*C1)*Math.pow(D,6)/720);
    var lon = mc*rad + (D - (1 + 2*T1 + C1)*Math.pow(D,3)/6
            + (5 - 2*C1 + 28*T1 - 3*C1*C1 + 8*ep2 + 24*T1*T1)*Math.pow(D,5)/120)/Math.cos(p);
    return [lon/rad, lat/rad];
  }
  function letraBanda(lat){ var i = Math.max(0, Math.min(19, Math.floor((lat + 80)/8))); return "CDEFGHJKLMNPQRSTUVWX".charAt(i); }
  function metros(a, b){        // distância aproximada entre dois [lon,lat]
    var rad = Math.PI/180, dx = (a[0]-b[0])*rad*Math.cos((a[1]+b[1])/2*rad), dy = (a[1]-b[1])*rad;
    return Math.sqrt(dx*dx + dy*dy)*6371000;
  }
  function mercPx(lon, lat, z){   // pixel global do mosaico de tiles (256 px/tile)
    var n = 256*Math.pow(2, z), la = lat*Math.PI/180;
    return [ (lon + 180)/360*n, (1 - Math.log(Math.tan(la) + 1/Math.cos(la))/Math.PI)/2*n ];
  }

  /* ---------- leitura do carimbo da foto (OCR) ---------- */
  var TESS_URL = "https://cdnjs.cloudflare.com/ajax/libs/tesseract.js/5.1.1/tesseract.min.js";
  var _leitor = null;
  function leitorTexto(){
    if(_leitor) return _leitor;
    _leitor = new Promise(function(ok, falha){
      function criar(){
        window.Tesseract.createWorker("eng", 1, {}).then(function(w){
          return w.setParameters({ tessedit_char_whitelist:"0123456789LMKNJHGFEDC ", tessedit_pageseg_mode:"7" }).then(function(){ ok(w); });
        }).catch(falha);
      }
      if(window.Tesseract){ criar(); return; }
      var s = document.createElement("script"); s.src = TESS_URL;
      s.onload = criar; s.onerror = function(){ falha(new Error("leitor de texto indisponível (sem internet?)")); };
      document.head.appendChild(s);
    });
    _leitor.catch(function(){ _leitor = null; });
    return _leitor;
  }
  // A linha da coordenada fica no canto inferior direito: texto branco com contorno escuro. Recorta, amplia 3x e fica só com o
  // que é claro E tem borda escura por perto — assim o céu/capim claro atrás do carimbo não vira "texto".
  function recorteCarimbo(im, brilho, escuro, raio, yFrac){
    var W = im.naturalWidth || im.width, H = im.naturalHeight || im.height;
    var x0 = Math.floor(W*.55), y0 = Math.floor(H*(yFrac || .905)), cw = W - x0, ch = H - y0, k = 3;   /* ocrBloco */
    var cv = document.createElement("canvas"); cv.width = cw*k; cv.height = ch*k;
    var g = cv.getContext("2d"); g.drawImage(im, x0, y0, cw, ch, 0, 0, cv.width, cv.height);
    var d = g.getImageData(0, 0, cv.width, cv.height), px = d.data, wd = cv.width, ht = cv.height, n = wd*ht;
    var lum = new Uint8Array(n), esc = new Uint8Array(n), tmp = new Uint8Array(n), dil = new Uint8Array(n), i, x, y, q, a, b;
    for(i=0; i<n; i++){ lum[i] = (px[4*i] + px[4*i+1] + px[4*i+2])/3; esc[i] = lum[i] < escuro ? 1 : 0; }
    for(y=0; y<ht; y++) for(x=0; x<wd; x++){
      a = Math.max(0, x - raio); b = Math.min(wd - 1, x + raio); tmp[y*wd + x] = 0;
      for(q=a; q<=b; q++) if(esc[y*wd + q]){ tmp[y*wd + x] = 1; break; }
    }
    for(y=0; y<ht; y++) for(x=0; x<wd; x++){
      a = Math.max(0, y - raio); b = Math.min(ht - 1, y + raio); dil[y*wd + x] = 0;
      for(q=a; q<=b; q++) if(tmp[q*wd + x]){ dil[y*wd + x] = 1; break; }
    }
    for(i=0; i<n; i++){ var t = (lum[i] > brilho && dil[i]); px[4*i] = px[4*i+1] = px[4*i+2] = t ? 0 : 255; }
    g.putImageData(d, 0, 0);
    return cv;
  }
  // O que se aproveita do carimbo são os 13 últimos dígitos (Leste 6 + Norte 7). O início ("25L") o OCR erra muito — o L vira
  // dígito e o 2 vira 3 — então fica só como dica e o fuso é decidido por zonaDe().
  function analisarCarimbo(tx){
    var c = String(tx||"").replace(/[^0-9A-Z]/g, "");
    if(c.length !== 15 && c.length !== 16) return null;
    var fim = c.slice(-13);
    if(!/^\d{13}$/.test(fim)) return null;
    var E = +fim.slice(0, 6), N = +fim.slice(6);
    if(E < 100000 || E > 900000 || !(norteOk(N, true) || norteOk(N, false))) return null;
    return { z:+c.slice(0, 2), E:E, N:N };
  }
  // fuso: o que deixa o ponto mais perto do GPS da ficha (entre o fuso do GPS e os vizinhos); sem GPS, vale a dica do carimbo
  function zonaDe(c, sul, ref, maioria){
    var dica = (c.z >= 18 && c.z <= 25) ? c.z : null;
    if(!ref) return maioria || dica;
    var zf = Math.floor((ref[0] + 180)/6) + 1, melhor = null;
    [zf - 1, zf, zf + 1].forEach(function(z){
      if(z < 18 || z > 25) return;
      var d = metros(utmInvF(c.E, c.N, z, sul), ref);
      if(!melhor || d < melhor.d) melhor = { d:d, z:z };
    });
    return melhor ? melhor.z : dica;
  }
  // Norte plausível: hemisfério sul do Brasil fica entre ~6,3 e 10 milhões de m; o norte (RR/AP) entre 0 e ~0,9 milhão
  function norteOk(N, sul){ return sul === false ? (N >= 1000 && N <= 1200000) : (N >= 5000000 && N <= 10000000); }
  function conferirUtm(z, E, N, sul){
    if(!(z >= 18 && z <= 25) || !(E >= 100000 && E <= 900000) || !norteOk(N, sul)) return null;
    return { z:z, E:E, N:N };
  }
  // o OCR às vezes inventa um dígito a mais ("91700527" em vez de "9100527"): sem o dígito sobrando o número volta ao tamanho certo.
  // Devolve todas as leituras possíveis (uma por dígito retirado); a correção escolhe pela proximidade das demais fotos.
  function tirarUm(str){ var o = [], v = {}; for(var i = 0; i < str.length; i++){ var t = str.slice(0, i) + str.slice(i + 1); if(!v[t]){ v[t] = 1; o.push(t); } } return o; }
  function candidatosBloco(tx){
    var out = [];
    String(tx || "").split(/\r?\n/).forEach(function(ln){
      var t = ln.trim().split(/\s+/);
      for(var i = 0; i + 2 < t.length; i++){
        var ze = t[i].replace(/[^0-9A-Z]/g, ""), e = t[i + 1].replace(/\D/g, ""), n = t[i + 2].replace(/\D/g, "");
        if(!/^\d\d[A-Z0-9]?$/.test(ze) || e.length < 6 || e.length > 7 || n.length < 7 || n.length > 8) continue;
        var Es = e.length === 6 ? [e] : tirarUm(e), Ns = n.length === 7 ? [n] : tirarUm(n);
        Es.forEach(function(E){ Ns.forEach(function(N){
          if(E.length === 6 && N.length === 7 && +E >= 100000 && +E <= 900000 && (norteOk(+N, true) || norteOk(+N, false))) out.push({ z:+ze.slice(0, 2), E:+E, N:+N });
        }); });
      }
    });
    return out;
  }
  // Linha isolada pelo faixasCarimbo: o leitor às vezes junta à esquerda um caractere solto (galho, pedra: "7 241 691081 9074450")
  // ou cola Leste e Norte. Vale o fim da linha: Norte = último grupo de 7 dígitos, Leste = os 6 dígitos antes dele.
  // O fuso ("24L" lido "241"/"7241") é só dica, como em analisarCarimbo: quem decide é zonaDe().
  function analisarLinha(tx){
    var q = analisarCarimbo(tx); if(q) return q;
    var t = String(tx || "").split(/\s+/).map(function(s){ return s.replace(/\D/g, ""); }).filter(Boolean), E, N, zs;
    if(!t.length) return null;
    var ult = t[t.length - 1], ant = t[t.length - 2] || "";
    if(ult.length === 7 && ant.length >= 6){ N = ult; E = ant.slice(-6); zs = ant.length > 6 ? ant.slice(0, -6) : (t[t.length - 3] || ""); }
    else if(ult.length >= 13 && ult.length <= 16){ E = ult.slice(-13, -7); N = ult.slice(-7); zs = ult.length > 13 ? ult.slice(0, -13) : ant; }
    else return null;
    if(+E < 100000 || +E > 900000 || !(norteOk(+N, true) || norteOk(+N, false))) return null;
    zs = zs.length >= 3 ? zs.slice(-3, -1) : zs;
    return { z:+zs || 0, E:+E, N:+N };
  }
  // carimbo de 3 linhas (data/hora · coordenada · município): procura, linha a linha, a que tem a coordenada
  function analisarBloco(tx){
    var linhas = String(tx || "").split(/\r?\n/), q = null;
    for(var i = 0; i < linhas.length && !q; i++) q = analisarCarimbo(linhas[i]);
    if(!q){ for(var j = 0; j + 1 < linhas.length && !q; j++) q = analisarCarimbo(linhas[j] + linhas[j + 1]); }   // linha da coordenada partida em duas
    return q;
  }
  // 28/10/2026: as linhas do carimbo, achadas na própria imagem (de baixo para cima). Antes o recorte era uma faixa fixa de 9,5% da
  // altura, calibrada nas fotos 16:9 (1600×900); nas fotos 4:3 (1600×1200, ex.: CTD 006K) a letra fica menor em proporção e a
  // faixa pegava metade de duas linhas (data + coordenada, ou coordenada + município) — leitura errada ou "dígito corrigido" falso.
  // Conta, linha a linha de pixels, o texto branco com borda mais escura no canto inferior direito; cada trecho contínuo é uma linha.
  // "Branco" e "mais escuro" no canal mais baixo (o branco do carimbo é alto nos três canais; areia e céu claros, não) e com
  // contraste relativo: sobre areia clara a sombra do carimbo nem sempre chega a ser escura de verdade.
  function faixasCarimbo(im){
    var W = im.naturalWidth || im.width, H = im.naturalHeight || im.height;
    var x0 = Math.floor(W*.55), y0 = Math.floor(H*.6), cw = W - x0, ch = H - y0;
    var cv = document.createElement("canvas"); cv.width = cw; cv.height = ch;
    var g = cv.getContext("2d"); g.drawImage(im, x0, y0, cw, ch, 0, 0, cw, ch);
    var px = g.getImageData(0, 0, cw, ch).data, n = cw*ch, lum = new Uint8Array(n), i, x, y, q, t;
    for(i=0; i<n; i++) lum[i] = Math.min(px[4*i], px[4*i+1], px[4*i+2]);
    var r = Math.max(2, Math.round(H/400)), cont = new Float32Array(ch);
    for(y=r; y<ch-r; y++) for(x=r; x<cw-r; x++){
      i = y*cw + x; if(lum[i] <= 215) continue;
      t = lum[i] - 80;
      for(q=1; q<=r; q++) if(lum[i-q] < t || lum[i+q] < t || lum[i-q*cw] < t || lum[i+q*cw] < t){ cont[y]++; break; }
    }
    var lim = Math.max(3, cw*.012), faixas = [], fim = -1, topo = -1, minH = H*.012, maxH = H*.09;
    function fecha(a, b){
      var h = b - a + 1, m = Math.round(h*.3);
      if(h >= minH && h <= maxH && faixas.length < 4) faixas.push({ y0:Math.max(0, y0 + a - m), y1:Math.min(H, y0 + b + 1 + m), h:h });
    }
    for(y=ch-1; y>=0; y--){                                           // de baixo para cima; 1 linha de pixels vazia no meio da letra não separa
      if(cont[y] >= lim){ if(fim < 0) fim = y; topo = y; continue; }
      if(fim >= 0 && topo - y > 1){ fecha(topo, fim); fim = -1; }
    }
    if(fim >= 0) fecha(topo, fim);
    return faixas;
  }
  // Uma linha do carimbo, ampliada com suavização e invertida (letra escura em fundo claro). Nessas linhas isoladas a binarização de
  // recorteCarimbo vaza a letra fina das fotos 4:3 (o "1" vira "7", o último dígito some); com limiar no canal mais escuro (o
  // contorno preto do carimbo fica escuro nos três canais) o leitor lê certo. lim = 0: cinza; senão, preto/branco.
  // Conjunto escolhido nas 26 fotos do CTD 006K (16:9, 4:3 e retrato): nenhuma variante sozinha acerta todas; estas quatro,
  // com o voto e o desempate pela proximidade das demais fotos (corrigirLeituras), acertam as 26.
  var VARIANTES_LINHA = [[1, 190], [1.5, 190], [1, 205], [1.5, 225]];   // [ampliação relativa, limiar]
  function recorteLinha(im, faixa, rel, lim){
    var W = im.naturalWidth || im.width, x0 = Math.floor(W*.55), cw = W - x0, ch = faixa.y1 - faixa.y0;
    var k = Math.max(2, Math.min(4, 108/Math.max(1, faixa.h)))*rel;   // ~108 px de altura de letra
    var cv = document.createElement("canvas"); cv.width = Math.round(cw*k); cv.height = Math.round(ch*k);
    var g = cv.getContext("2d"); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = "high";
    g.drawImage(im, x0, faixa.y0, cw, ch, 0, 0, cv.width, cv.height);
    var d = g.getImageData(0, 0, cv.width, cv.height), px = d.data;
    for(var i=0; i<px.length; i+=4){
      var v = lim ? (Math.min(px[i], px[i+1], px[i+2]) > lim ? 0 : 255) : 255 - (px[i] + px[i+1] + px[i+2])/3;
      px[i] = px[i+1] = px[i+2] = v;
    }
    g.putImageData(d, 0, 0);
    return cv;
  }
  // três binarizações diferentes; devolve as leituras válidas com quantas vezes cada uma saiu (votação)
  var VARIANTES_OCR = [[235, 130, 7], [240, 120, 6], [225, 120, 6]];
  var ALTURAS_BLOCO = [.78, .70];                         // início (fração da altura) do bloco do carimbo quando ele tem 3 ou mais linhas
  function votar(cands, q){ var igual = cands.filter(function(c){ return c.E === q.E && c.N === q.N; })[0]; if(igual) igual.n++; else { q.n = 1; cands.push(q); } }
  async function lerCarimbo(w, src){
    var im = await carregarImg(src); if(!im) return [];
    var cands = [], fx = faixasCarimbo(im);
    // 1º) linha por linha, de baixo para cima: a primeira que vira coordenada é a do carimbo
    for(var f=0; f<fx.length && !cands.length; f++){
      for(var i0=0; i0<VARIANTES_LINHA.length; i0++){
        var v0 = VARIANTES_LINHA[i0], r0 = await w.recognize(recorteLinha(im, fx[f], v0[0], v0[1]));
        var q0 = analisarLinha(r0 && r0.data && r0.data.text);
        if(q0) votar(cands, q0);
      }
    }
    if(cands.length) return cands;
    // 2º) sem linha reconhecida: o recorte fixo de antes (fotos 16:9) e, por fim, o bloco de baixo inteiro
    for(var i=0; i<VARIANTES_OCR.length; i++){
      var v = VARIANTES_OCR[i];
      var r = await w.recognize(recorteCarimbo(im, v[0], v[1], v[2]));
      var q = analisarCarimbo(r && r.data && r.data.text);
      if(!q) continue;
      var igual = cands.filter(function(c){ return c.E === q.E && c.N === q.N; })[0];
      if(igual) igual.n++; else { q.n = 1; cands.push(q); }
    }
    // sem leitura no recorte estreito: o carimbo tem mais linhas (ex.: município por baixo da coordenada) — lê o bloco de baixo inteiro
    if(!cands.length){ try{ await w.setParameters({ tessedit_pageseg_mode:"6" }); }catch(e){} }   // bloco de várias linhas (o leitor normal lê uma linha só)
    for(var alt = 0; alt < ALTURAS_BLOCO.length && !cands.length; alt++){
      for(var i2 = 0; i2 < VARIANTES_OCR.length; i2++){
        var v2 = VARIANTES_OCR[i2];
        var r2 = await w.recognize(recorteCarimbo(im, v2[0], v2[1], v2[2], ALTURAS_BLOCO[alt]));
        var tx2 = r2 && r2.data && r2.data.text, l2 = [], q2 = analisarBloco(tx2);
        if(q2) l2.push(q2); else l2 = candidatosBloco(tx2);
        l2.forEach(function(q3){
          var ig2 = cands.filter(function(c){ return c.E === q3.E && c.N === q3.N; })[0];
          if(ig2) ig2.n++; else { q3.n = 1; cands.push(q3); }
        });
      }
    }
    try{ await w.setParameters({ tessedit_pageseg_mode:"7" }); }catch(e){}                      // volta ao modo de uma linha para a próxima foto
    return cands;
  }
  function mediana(a){ a = a.slice().sort(function(x, y){ return x - y; }); return a[a.length >> 1]; }
  // Escolha e correção: (1) a leitura mais votada de cada foto; (2) o "centro" da ficha (mediana); (3) se a foto cair longe do centro
  // (> 3 km), tenta as outras leituras dela e, por fim, cada dígito trocado — adota a variante que cai a ≤ 1,5 km ("corrigida").
  function corrigirLeituras(novas, fixas, sul){
    novas.forEach(function(x){
      var c = (x.cands || []).slice().sort(function(a, b){ return b.n - a.n; });
      x.cands = c; x.r = c.length ? { z:c[0].z, E:c[0].E, N:c[0].N } : null; x.st = x.r ? "ok" : "nao";
    });
    var lista = novas.filter(function(x){ return x.r; }).map(function(x){ return x.r; }).concat(fixas);
    if(!lista.length) return;
    var cont = {}; lista.forEach(function(r){ cont[r.z] = (cont[r.z]||0) + 1; });
    var zm = +Object.keys(cont).sort(function(a, b){ return cont[b] - cont[a]; })[0];
    var ref = lista.filter(function(r){ return r.z === zm; }).map(function(r){ return utmInvF(r.E, r.N, r.z, sul); });
    var med = [mediana(ref.map(function(q){ return q[0]; })), mediana(ref.map(function(q){ return q[1]; }))];
    function longe(r){ return metros(utmInvF(r.E, r.N, r.z, sul), med); }
    novas.forEach(function(x){
      var r = x.r; if(!r) return;
      if(x.cands.length > 1){                                         // empate de votos: vale a leitura mais perto do centro
        var topo = x.cands.filter(function(c){ return c.n === x.cands[0].n; });
        if(topo.length > 1){ topo.sort(function(a, b){ return longe(a) - longe(b); }); r = x.r = { z:topo[0].z, E:topo[0].E, N:topo[0].N }; }
      }
      if(longe(r) <= 3000) return;
      var melhor = null;
      function tenta(c){ var d = longe(c); if(!melhor || d < melhor.d) melhor = { d:d, r:c }; }
      x.cands.forEach(function(c){ tenta({ z:c.z, E:c.E, N:c.N }); });
      var base = [r].concat(x.cands.map(function(c){ return { z:c.z, E:c.E, N:c.N }; }));
      base.forEach(function(b){
        var dig = String(b.E) + String(b.N);
        if(b.z !== zm) tenta({ z:zm, E:b.E, N:b.N });
        for(var pos=0; pos<dig.length; pos++){
          for(var v=0; v<10; v++){
            if(String(v) === dig.charAt(pos)) continue;
            var s2 = dig.slice(0, pos) + v + dig.slice(pos + 1);
            tenta({ z:b.z, E:+s2.slice(0, 6), N:+s2.slice(6) });
            if(b.z !== zm) tenta({ z:zm, E:+s2.slice(0, 6), N:+s2.slice(6) });
          }
        }
      });
      if(melhor && melhor.d <= 1500){ x.r = melhor.r; x.st = "corr"; } else if(longe(r) > 50000){ x.r = null; x.st = "nao"; } else x.st = "dist";
    });
  }
  /* ===== FIM do trecho copiado da INFRA ===== */

  var LISTA_UTM = "0123456789LMKNJHGFEDC ";
  function num(s){ return parseFloat(String(s).replace(",", ".")); }
  function noBrasil(lat, lon){ return lat > -34.5 && lat < 6 && lon > -74.5 && lon < -32; }
  function deLatLon(lat, lon){ var u = utm(lat, lon); return { z:parseInt(u.zona, 10), E:Math.round(u.E), N:Math.round(u.N), lat:lat, lon:lon }; }
  // texto → coordenada. Aceita UTM ("24L 815910 9059907"), graus decimais ("-6.89120, -38.55740") e graus, minutos e segundos
  function interpretar(tx, sulPadrao){
    var sul = sulPadrao !== false, t = String(tx || "").replace(/\s+/g, " ").trim(), m, la, lo;
    m = /(?:^|[^\d])(1[89]|2[0-5])\s*([C-X])?\s*[,;]?\s*(?:E\s*[:=]?\s*)?(\d{6})(?:[.,]\d+)?\s*m?\s*[,;]?\s*(?:N\s*[:=]?\s*)?(\d{7})(?!\d)/i.exec(t);
    if(m){ var s2 = +m[4] > 2000000, ll = utmInvF(+m[3], +m[4], +m[1], s2); if(noBrasil(ll[1], ll[0])) return { z:+m[1], E:+m[3], N:+m[4], lat:ll[1], lon:ll[0] }; }
    m = /(-?\d{1,2}[.,]\d{3,9})\s*[°º]?\s*([NS])?\s*[,;]?\s*(?:lon\w*\s*[:=]?\s*)?(-?\d{2,3}[.,]\d{3,9})\s*[°º]?\s*([WOE])?/i.exec(t);
    if(m){ la = num(m[1]); lo = num(m[3]); if(/s/i.test(m[2] || "") || (!m[2] && la > 0 && sul && t.indexOf("+") < 0)) la = -Math.abs(la); lo = -Math.abs(lo); if(noBrasil(la, lo)) return deLatLon(la, lo); }
    m = /(\d{1,2})\s*[°ºo]\s*(\d{1,2})\s*['’′]\s*(\d{1,2}(?:[.,]\d+)?)\s*["”″']*\s*([NS])\D{0,8}(\d{2,3})\s*[°ºo]\s*(\d{1,2})\s*['’′]\s*(\d{1,2}(?:[.,]\d+)?)\s*["”″']*\s*([WO])/i.exec(t);
    if(m){ la = +m[1] + m[2] / 60 + num(m[3]) / 3600; if(/s/i.test(m[4])) la = -la; lo = -(+m[5] + m[6] / 60 + num(m[7]) / 3600); if(noBrasil(la, lo)) return deLatLon(la, lo); }
    return null;
  }
  // 3ª tentativa: faixa de baixo inteira (os dois lados), letra clara e letra escura, sem restringir os caracteres
  async function lerFaixaInteira(w, src, sul){
    var im = await carregarImg(src), out = []; if(!im) return out;
    var W = im.naturalWidth, H = im.naturalHeight, y0 = Math.floor(H * .66), k = Math.max(1, Math.min(2.5, 2400 / W));
    await w.setParameters({ tessedit_char_whitelist:"", tessedit_pageseg_mode:"11" });
    try{
      for(var v = 0; v < 3 && !out.length; v++){
        var cv = document.createElement("canvas"); cv.width = Math.round(W * k); cv.height = Math.round((H - y0) * k);
        var g = cv.getContext("2d"); g.drawImage(im, 0, y0, W, H - y0, 0, 0, cv.width, cv.height);
        var d = g.getImageData(0, 0, cv.width, cv.height), px = d.data;
        for(var i = 0; i < px.length; i += 4){ var mn = Math.min(px[i], px[i+1], px[i+2]), mx = Math.max(px[i], px[i+1], px[i+2]), c = v === 0 ? (mn > 200 ? 0 : 255) : v === 1 ? (mx > 225 ? 0 : 255) : (mx < 70 ? 0 : 255); px[i] = px[i+1] = px[i+2] = c; }
        g.putImageData(d, 0, 0);
        var r = await w.recognize(cv), q = interpretar(r && r.data && r.data.text, sul); if(q){ q.n = 1; out.push(q); }
      }
    } finally { await w.setParameters({ tessedit_char_whitelist:LISTA_UTM, tessedit_pageseg_mode:"7" }); }
    return out;
  }
  /* fotos: [{ hash, src }]; ponto: { lat, lon } da ficha ou null; fixas: coordenadas já conhecidas de outras fotos [{ lat, lon }].
     Devolve { hash: { st:"ok"|"corr"|"dist"|"nao", lat, lon, z, E, N } } — corr = um dígito corrigido; dist = longe das demais. */
  async function ler(fotos, ponto, fixas, aviso){
    var sul = !(ponto && ponto.lat > 0), ref = ponto && ponto.lat != null ? [ponto.lon, ponto.lat] : null, w, feitas = [], votosZ = {}, out = {};
    aviso("Carregando o leitor de texto…"); w = await leitorTexto();
    for(var i = 0; i < fotos.length; i++){
      aviso("Lendo o carimbo das fotos: " + (i + 1) + " de " + fotos.length);
      var c = []; try{ c = await lerCarimbo(w, fotos[i].src); if(!c.length) c = await lerFaixaInteira(w, fotos[i].src, sul); }catch(e){ console.warn("carimbo", e); }
      feitas.push({ hash:fotos[i].hash, cands:c });
    }
    feitas.forEach(function(x){ x.cands.forEach(function(q){ if(q.z >= 18 && q.z <= 25) votosZ[q.z] = (votosZ[q.z] || 0) + q.n; }); });
    var zm = +Object.keys(votosZ).sort(function(a, b){ return votosZ[b] - votosZ[a]; })[0] || null;
    feitas.forEach(function(x){ x.cands = x.cands.map(function(q){ var z = zonaDe(q, sul, ref, zm); return z && norteOk(q.N, sul) ? { z:z, E:q.E, N:q.N, n:q.n } : null; }).filter(Boolean); });
    corrigirLeituras(feitas, fixas.concat(ponto && ponto.lat != null ? [ponto] : []).map(function(p){ return deLatLon(p.lat, p.lon); }), sul);
    feitas.forEach(function(x){ if(!x.r){ out[x.hash] = { st:"nao" }; return; } var ll = utmInvF(x.r.E, x.r.N, x.r.z, sul); out[x.hash] = { st:x.st, lat:ll[1], lon:ll[0], z:x.r.z, E:x.r.E, N:x.r.N }; });
    return out;
  }
  window.CARIMBO = { ler:ler, interpretar:interpretar, mercPx:mercPx, metros:metros };
})();
