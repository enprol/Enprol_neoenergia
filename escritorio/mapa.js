/* MAPA DAS FOTOS — alfinete numerado por foto, cor por grupo: na tela (Leaflet) e como imagem para o PDF (mosaico Esri em canvas).
   Mesma solução do Relatório de Campo da INFRA (js/130), reescrita enxuta. A coordenada vem de coordFoto() (escritorio.js). */
"use strict";
var CORES_GRUPO = ["#d8372c","#1f6fc0","#2f9e6a","#e0962b","#8e5bd0","#c2185b","#00838f","#6d4c41"];
function corGrupo(g){ var s = FORM.filter(function(x){ return x.tipo === "fotos" && x.classe === "campo"; })[0], i = s ? s.grupos.indexOf(g) : -1; return i < 0 ? "#5b6b7b" : CORES_GRUPO[i % CORES_GRUPO.length]; }
var OBS_MAPA = "Os alfinetes indicam a posição de quem fotografou no momento da foto.";
function pontosFotos(f){ return fotosDe(f, "campo").map(function(ft, i){ return { n:i + 1, i:i, ft:ft, co:coordFoto(ft) }; }).filter(function(q){ return q.co; }); }
// fotos no mesmo ponto (até 3 m) dividem um alfinete
function agruparPontos(pts){ var l = []; pts.forEach(function(q){ var g = l.filter(function(x){ return CARIMBO.metros([x.lon, x.lat], [q.co.lon, q.co.lat]) <= 3; })[0]; if(!g) l.push(g = { lat:q.co.lat, lon:q.co.lon, pts:[] }); g.pts.push(q); }); return l; }
function rotuloPonto(g){ return String(g.pts[0].n).padStart(2, "0") + (g.pts.length > 1 ? "+" : ""); }

/* ---- camadas do projeto (QGIS do contrato): traçado, torres, imóveis e subestações ----
   Geradas por ferramentas/camadas-qgis.py em _privado/camadas/NEO_camadas.js. Têm nome de proprietário: ficam fora do repositório
   público. Nesta máquina a página acha o arquivo sozinha; nas outras, "Camadas do projeto" importa e guarda no navegador. */
var CAMADAS = null;
function usarCamadas(d){ if(!d || d.formato !== "ENPROL-NEO-camadas" || !Array.isArray(d.itens)) throw new Error("não é um arquivo de camadas do projeto"); CAMADAS = d; }
async function iniciarCamadas(){
  await new Promise(function(ok){ if(!/^(localhost|127\.0\.0\.1|)$/.test(location.hostname)) return ok(); var e = document.createElement("script"); e.src = "../_privado/camadas/NEO_camadas.js"; e.onload = e.onerror = ok; document.head.appendChild(e); });
  var g = (await dbTudo("camadas"))[0], d = window.CAMADAS_QGIS; if(g && (!d || g.dados.geradoEm > d.geradoEm)) d = g.dados;
  if(d) try{ usarCamadas(d); }catch(e){ console.warn(e); }
}
async function importarCamadas(arq){
  if(!arq) return;
  try{ var t = await arq.text(), d = JSON.parse(t.slice(t.indexOf("{"), t.lastIndexOf("}") + 1)); usarCamadas(d); await dbPor("camadas", { id:"projeto", dados:d, arquivo:arq.name, importadoEm:new Date().toISOString(), por:conferente() }); desenharTudo(); toast("Camadas do projeto atualizadas: " + d.itens.length + " feições"); }
  catch(e){ alert("Não foi possível usar esse arquivo: " + e.message); }
}
function corCamada(o){ return o.e >= 0 ? CORES_EMP_HEX[o.e % 4] : "#ffffff"; }
function dentroDe(lat, lon, o){ var d = false; o.g.forEach(function(r){ for(var i = 0, j = r.length - 1; i < r.length; j = i++) if((r[i][0] > lat) !== (r[j][0] > lat) && lon < (r[j][1] - r[i][1]) * (lat - r[i][0]) / (r[j][0] - r[i][0]) + r[i][1]) d = !d; }); return d; }
function imoveisEm(pt){ return CAMADAS && pt && pt.lat != null ? CAMADAS.itens.filter(function(o){ return o.t === "imovel" && dentroDe(pt.lat, pt.lon, o); }) : []; }
function nomeImovel(o){ return [o.r || "sem número", o.p].filter(Boolean).join(" · "); }
function desenharCamadas(m){
  if(!CAMADAS) return;
  var L = window.L, pc = L.canvas({ padding:.3 }), gr = { imovel:L.layerGroup(), tracado:L.layerGroup(), torre:L.layerGroup(), se:L.layerGroup() };
  ["imovel","se","tracado","torre"].forEach(function(t){ CAMADAS.itens.forEach(function(o){ if(o.t !== t) return; var c = corCamada(o), k;
    if(t === "torre") k = L.circleMarker(o.g, { renderer:pc, radius:4, color:"#fff", weight:1.5, fillColor:c, fillOpacity:1 });
    else if(t === "tracado") k = L.polyline(o.g, { renderer:pc, color:o.k === "eixo" ? "#fff" : c, weight:o.k === "eixo" ? 1.5 : 2.5, dashArray:o.k === "eixo" ? "6 5" : null, interactive:false });
    else k = L.polygon(o.g, { renderer:pc, color:t === "se" ? "#fff" : "#ffe14d", weight:1.3, fillColor:t === "se" ? "#fff" : "#ffe14d", fillOpacity:t === "se" ? .25 : .06 });
    if(t !== "tracado") k.bindPopup((t === "torre" ? "<b>Torre " + esc(o.r) + "</b>" : t === "imovel" ? "<b>" + esc(o.r || "Imóvel sem número") + "</b><br>" + esc(o.p) : "<b>" + esc(o.r) + "</b>") + (o.e >= 0 ? "<br><small>" + esc((window.EMPREENDIMENTOS || [])[o.e] || "") + "</small>" : ""));
    k.addTo(gr[t]); }); gr[t].addTo(m); });
  L.control.layers(null, { "Limite dos imóveis":gr.imovel, "Traçado (eixo e faixa)":gr.tracado, "Torres":gr.torre, "Subestações e acessos":gr.se }, { collapsed:true }).addTo(m);
}
function notaCamadas(){ return CAMADAS ? "Camadas: " + esc(CAMADAS.projeto) + ", " + esc(dataBR(CAMADAS.projetoEm, false)) : "Sem as camadas do projeto"; }

/* ---- tela ---- */
var ALF = {};   // índice da foto → marcador
function abaMapa(l){
  var f = l.ficha, fs = fotosDe(f, "campo"), p = f.r.cab && f.r.cab.ponto, gr = {};
  fs.forEach(function(ft){ var g = ft.grupo || "Sem grupo"; gr[g] = (gr[g] || 0) + 1; });
  var sem = fs.filter(function(ft){ return !coordFoto(ft); }).length;
  return '<div class="leg-mapa"><span><i class="cor" style="--c:#111"></i>Ponto vistoriado ' + (p && p.lat != null ? '<span class="mono">' + esc(utmTxt(p)) + '</span>' : '<span class="tag pend">sem coordenada</span>') + '</span>' +
    Object.keys(gr).map(function(g){ return '<span><i class="cor" style="--c:' + corGrupo(g) + '"></i>' + esc(g) + ' · ' + gr[g] + '</span>'; }).join("") + '</div>' +
    '<div class="mapa-barra"><span id="leituraSt">' + statusLeitura(f) + '</span>' + (sem ? '<button class="bt sec min" onclick="lerCoordenadas(true)">Ler o carimbo de novo</button>' : "") + '<span class="cam">' + notaCamadas() + ' <button class="bt sec min" onclick="document.getElementById(\'inCam\').click()">' + (CAMADAS ? "Atualizar camadas" : "Importar camadas do projeto") + '</button></span></div>' +
    '<div class="mapa-duplo"><div class="mapa" id="mapaF"></div><div class="mapa-lista">' + (fs.length ? fs.map(function(ft, i){ var co = coordFoto(ft);
      return '<div class="ml' + (co ? "" : " sem") + '" data-i="' + i + '"><button class="ml-f" onclick="' + (co ? "focarFoto(" : "abrirFoto('campo',") + i + ')"><span class="mini" data-hash="' + ft.hash + '"></span><span class="ml-t"><b><i class="cor" style="--c:' + corGrupo(ft.grupo) + '"></i>Foto ' + String(i + 1).padStart(2, "0") + '</b>' +
        '<span>' + esc(ft.legenda || ft.grupo || "") + '</span><span class="mono">' + (co ? esc(utmCurta(co)) + (co.st === "corr" || co.st === "dist" ? ' <em>confira</em>' : "") : "<em>sem localização</em>") + '</span></span></button>' +
        '<button class="ml-e" onclick="digitarCoord(\'' + ft.hash + '\')" title="Digitar ou corrigir a coordenada">' + (co ? "Corrigir" : "Digitar") + '</button></div>'; }).join("") : '<div class="nota-s">Nenhuma foto nesta ficha.</div>') + '</div></div><p class="obs-mapa">' + OBS_MAPA + '</p>';
}
function utmCurta(g){ var u = g.utm || utm(g.lat, g.lon); return u.zona + " " + Math.round(u.E) + " " + Math.round(u.N); }
function alfinete(txt, cor, cls){ return window.L.divIcon({ className:"", html:'<div class="mk ' + (cls || "") + '" style="--c:' + cor + '"><span>' + esc(txt) + '</span></div>', iconSize:[30, 30], iconAnchor:[15, 36], popupAnchor:[0, -34] }); }
function mapaFicha(l){
  var div = document.getElementById("mapaF"); if(!div) return; var m = baseMapa(div); if(!m) return; MAPA = m; ALF = {}; desenharCamadas(m);
  var f = l.ficha, pts = [], p = f.r.cab && f.r.cab.ponto;
  if(p && p.lat != null){ pts.push([p.lat, p.lon]); if(p.prec) window.L.circle([p.lat, p.lon], { radius:p.prec, color:"#fff", weight:1, fillOpacity:.08 }).addTo(m);
    window.L.marker([p.lat, p.lon], { icon:alfinete("★", "#111") }).addTo(m).bindPopup("<b>Ponto vistoriado</b><br>" + esc(utmTxt(p)) + (p.prec ? "<br>±" + Math.round(p.prec) + " m" : "")); }
  agruparPontos(pontosFotos(f)).forEach(function(g){ pts.push([g.lat, g.lon]);
    var mk = window.L.marker([g.lat, g.lon], { icon:alfinete(rotuloPonto(g), corGrupo(g.pts[0].ft.grupo), g.pts.some(function(q){ return q.co.st === "dist"; }) ? "dist" : ""), riseOnHover:true, title:"Foto " + g.pts.map(function(q){ return q.n; }).join(", ") }).addTo(m);
    mk.bindPopup('<div class="pop">' + g.pts.map(function(q){ return '<button onclick="abrirFoto(\'campo\',' + q.i + ')"><img src="' + urlFoto(q.ft.hash) + '" alt=""><b>Foto ' + String(q.n).padStart(2, "0") + ' · ' + esc(q.ft.grupo || "") + '</b>' + (q.ft.legenda ? '<span>' + esc(q.ft.legenda) + '</span>' : "") + '<span class="mono">' + esc(utmCurta(q.co)) + '</span><span class="fonte">' + esc(q.co.fonte) + '</span></button>'; }).join("") + '</div>', { maxWidth:260, minWidth:220, maxHeight:330 });
    mk.on("popupopen", function(){ marcarLinha(g.pts[0].i); });
    g.pts.forEach(function(q){ ALF[q.i] = mk; }); });
  if(pts.length) m.fitBounds(pts, { padding:[60, 60], maxZoom:18 }); else m.setView([-7.0, -38.2], 8);
}
function marcarLinha(i){ document.querySelectorAll(".ml").forEach(function(e){ var on = +e.dataset.i === i; e.classList.toggle("on", on); if(on) e.scrollIntoView({ block:"nearest" }); }); }
function focarFoto(i){ var k = ALF[i]; if(!k || !MAPA) return; MAPA.setView(k.getLatLng(), Math.max(MAPA.getZoom(), 17)); k.openPopup(); marcarLinha(i); }

/* ---- leitura do carimbo e coordenada digitada (guardadas por foto, só neste navegador; registro só cresce) ---- */
var LENDO = null;
function statusLeitura(f){
  var fs = fotosDe(f, "campo"), com = 0, conf = 0; fs.forEach(function(ft){ var c = coordFoto(ft); if(c){ com++; if(c.st === "corr" || c.st === "dist") conf++; } });
  return fs.length ? "<b>" + com + "</b> de " + fs.length + " fotos no mapa" + (conf ? " · " + conf + " para conferir" : "") + (fs.length - com ? " · " + (fs.length - com) + " sem localização" : "") : "Nenhuma foto nesta ficha";
}
async function gravarCoord(hash, dados, nota){
  var c = COORD[hash] || { hash:hash, log:[] };
  c.log.push({ em:new Date().toISOString(), antes:c.lat != null ? [c.lat, c.lon, c.st] : null, depois:dados.lat != null ? [dados.lat, dados.lon, dados.st] : null, nota:nota, conferente:conferente(), maquina:maquina() });
  ["lat","lon"].forEach(function(k){ if(dados[k] == null) delete c[k]; else c[k] = dados[k]; }); c.st = dados.st;
  COORD[hash] = c; await dbPor("coordenadas", c);
}
function faltaLer(f){ return fotosDe(f, "campo").filter(function(ft){ return !coordFoto(ft) && !COORD[ft.hash]; }); }
function lerCoordenadas(deNovo){
  if(LENDO) return LENDO;
  var l = LD(SEL), id = SEL, f = l.ficha, alvo = deNovo ? fotosDe(f, "campo").filter(function(ft){ return !coordFoto(ft); }) : faltaLer(f);
  alvo = alvo.filter(function(ft){ return l.fotos[ft.hash]; });
  if(!alvo.length) return Promise.resolve();
  function aviso(t){ var e = document.getElementById("leituraSt"); if(e && SEL === id) e.textContent = t; if(document.getElementById("carr")) carregando(t); }
  LENDO = (async function(){
    var urls = [], falhou = false;
    try{
      var ent = alvo.map(function(ft){ var u = URL.createObjectURL(new Blob([l.fotos[ft.hash]], { type:"image/jpeg" })); urls.push(u); return { hash:ft.hash, src:u }; });
      var p = f.r.cab && f.r.cab.ponto, r = await CARIMBO.ler(ent, p && p.lat != null ? p : null, pontosFotos(f).map(function(q){ return q.co; }), aviso);
      for(var h in r) await gravarCoord(h, r[h], "leitura do carimbo");
    }catch(e){ console.error(e); falhou = true; }
    urls.forEach(function(u){ URL.revokeObjectURL(u); }); LENDO = null;
    if(SEL === id && (ABA === "mapa" || ABA === "fotos") && !CX) desenharDetalhe();
    if(falhou){ aviso("Não foi possível ler o carimbo (a primeira leitura precisa de internet)."); }
  })();
  return LENDO;
}
async function digitarCoord(hash){
  var ft = LD(SEL).ficha.fotos.filter(function(x){ return x.hash === hash; })[0], co = coordFoto(ft);
  var t = prompt("Coordenada da foto, como está no carimbo.\nUTM: 24M 549512 9238234   ou   graus: -6.89120, -38.55740", co ? utmCurta(co).replace(/^(\d+)S/, "$1M") : ""); if(t === null || !t.trim()) return;
  var p = (LD(SEL).ficha.r.cab || {}).ponto, c = CARIMBO.interpretar(t, !(p && p.lat > 0));
  if(!c){ alert("Não entendi a coordenada. Use fuso, Leste e Norte (24M 549512 9238234) ou latitude e longitude (-6.89120, -38.55740)."); return; }
  if(p && p.lat != null){ var km = CARIMBO.metros([p.lon, p.lat], [c.lon, c.lat]) / 1000; if(km > 3 && !confirm("Essa coordenada fica a " + km.toFixed(1).replace(".", ",") + " km do ponto vistoriado. Usar assim mesmo?")) return; }
  await gravarCoord(hash, { lat:c.lat, lon:c.lon, st:"man" }, "digitada: " + t.trim()); toast("Coordenada registrada"); if(CX) desenharCaixa(); desenharDetalhe();
}

/* ---- imagem do mapa para o PDF ---- */
function tile(u){ return new Promise(function(ok){ var im = new Image(), t = setTimeout(function(){ ok(null); }, 12000); im.crossOrigin = "anonymous"; im.onload = function(){ clearTimeout(t); ok(im); }; im.onerror = function(){ clearTimeout(t); ok(null); }; im.src = u; }); }
async function mapaImagem(f){
  var todos = pontosFotos(f), perto = todos.filter(function(q){ return q.co.st !== "dist"; }), fora = todos.filter(function(q){ return q.co.st === "dist"; }).map(function(q){ return q.n; });
  var grupos = agruparPontos(perto), p = f.r.cab && f.r.cab.ponto, pts = grupos.map(function(g){ return [g.lon, g.lat]; }); if(p && p.lat != null) pts.push([p.lon, p.lat]);
  if(!pts.length) return null;
  var W = 1500, H = 1050, mx = CARIMBO.mercPx, xs = pts.map(function(q){ return q[0]; }), ys = pts.map(function(q){ return q[1]; });
  var cLon = (Math.min.apply(null, xs) + Math.max.apply(null, xs)) / 2, cLat = (Math.min.apply(null, ys) + Math.max.apply(null, ys)) / 2, hLat = 60 / 111320, hLon = hLat / Math.cos(cLat * Math.PI / 180);   // quadro mínimo de ~120 m
  xs.push(cLon - hLon, cLon + hLon); ys.push(cLat - hLat, cLat + hLat);
  var a = mx(Math.min.apply(null, xs), Math.max.apply(null, ys), 18), b = mx(Math.max.apply(null, xs), Math.min.apply(null, ys), 18);
  var zf = Math.max(8, Math.min(19, 18 + Math.log2(Math.min(W * .76 / (b[0] - a[0]), H * .7 / (b[1] - a[1]))))), z = Math.min(18, Math.ceil(zf)), es = Math.pow(2, zf - z);
  var c0 = mx(cLon, cLat, z), vw = W / es, vh = H / es, x0 = c0[0] - vw / 2, y0 = c0[1] - vh / 2, cv = document.createElement("canvas"); cv.width = W; cv.height = H;
  var g = cv.getContext("2d"), fila = [], ok = 0; g.fillStyle = "#dfe6ee"; g.fillRect(0, 0, W, H);
  for(var tx = Math.floor(x0 / 256); tx <= (x0 + vw) / 256; tx++) for(var ty = Math.floor(y0 / 256); ty <= (y0 + vh) / 256; ty++) fila.push([tx, ty]);
  for(var i = 0; i < fila.length; i += 10){ var lote = fila.slice(i, i + 10), ims = await Promise.all(lote.map(function(t){ return tile("https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/" + z + "/" + t[1] + "/" + t[0]); }));
    ims.forEach(function(im, k){ if(im){ ok++; g.drawImage(im, (lote[k][0] * 256 - x0) * es, (lote[k][1] * 256 - y0) * es, 256 * es + 1, 256 * es + 1); } }); }
  if(ok < fila.length * .5) return null;
  function xy(lon, lat){ var q = mx(lon, lat, z); return [(q[0] - x0) * es, (q[1] - y0) * es]; }
  if(CAMADAS){
    var traco = function(o, fecha){ g.beginPath(); o.g.forEach(function(r){ r.forEach(function(c, i){ var q = xy(c[1], c[0]); if(i) g.lineTo(q[0], q[1]); else g.moveTo(q[0], q[1]); }); if(fecha) g.closePath(); }); };
    g.save(); g.lineJoin = "round";
    CAMADAS.itens.forEach(function(o){ if(o.t !== "imovel" && o.t !== "se") return; traco(o, true); g.lineWidth = 4; g.strokeStyle = "rgba(0,0,0,.45)"; g.stroke(); g.lineWidth = 2; g.strokeStyle = o.t === "se" ? "#fff" : "#ffe14d"; g.stroke(); });
    CAMADAS.itens.forEach(function(o){ if(o.t !== "tracado") return; traco(o, false); g.setLineDash([]); g.lineWidth = 5; g.strokeStyle = "rgba(0,0,0,.4)"; g.stroke(); g.lineWidth = o.k === "eixo" ? 2 : 3; g.setLineDash(o.k === "eixo" ? [12, 9] : []); g.strokeStyle = o.k === "eixo" ? "#fff" : corCamada(o); g.stroke(); });
    g.setLineDash([]); g.font = "700 17px Arial"; g.textAlign = "left"; g.textBaseline = "middle"; g.lineWidth = 4; g.strokeStyle = "rgba(0,0,0,.75)";
    CAMADAS.itens.forEach(function(o){ if(o.t !== "torre") return; var q = xy(o.g[1], o.g[0]); if(q[0] < -20 || q[1] < -20 || q[0] > W + 20 || q[1] > H + 20) return; g.fillStyle = corCamada(o); g.fillRect(q[0] - 7, q[1] - 7, 14, 14); g.lineWidth = 2; g.strokeStyle = "#fff"; g.strokeRect(q[0] - 7, q[1] - 7, 14, 14); g.lineWidth = 4; g.strokeStyle = "rgba(0,0,0,.75)"; g.strokeText(o.r, q[0] + 12, q[1]); g.fillStyle = "#fff"; g.fillText(o.r, q[0] + 12, q[1]); });
    g.restore();
  }
  // a cabeça do alfinete se afasta das vizinhas; a ponta continua no lugar exato
  var BR = 27, it = grupos.map(function(q){ var c = xy(q.lon, q.lat); return { ax:c[0], ay:c[1], x:c[0], y:c[1] - 52, cor:corGrupo(q.pts[0].ft.grupo), t:rotuloPonto(q) }; });
  if(p && p.lat != null){ var cp = xy(p.lon, p.lat); it.push({ ax:cp[0], ay:cp[1], x:cp[0], y:cp[1] - 52, cor:"#111", t:"★" }); }
  for(var k = 0; k < 300; k++){ var mov = false;
    for(i = 0; i < it.length; i++){ for(var j = i + 1; j < it.length; j++){ var dx = it[j].x - it[i].x || (j - i) * .5, dy = it[j].y - it[i].y, d = Math.hypot(dx, dy) || .5, need = BR * 2 + 8; if(d < need){ var s = (need - d) / 2 / d; it[i].x -= dx * s; it[i].y -= dy * s; it[j].x += dx * s; it[j].y += dy * s; mov = true; } }
      it[i].x = Math.max(BR + 6, Math.min(W - BR - 6, it[i].x)); it[i].y = Math.max(BR + 6, Math.min(H - BR - 60, it[i].y)); }
    if(!mov) break; }
  it.forEach(function(q){ var an = Math.atan2(q.ay - q.y, q.ax - q.x), e = .95; g.beginPath(); g.moveTo(q.x + Math.cos(an + e) * BR, q.y + Math.sin(an + e) * BR); g.lineTo(q.ax, q.ay); g.lineTo(q.x + Math.cos(an - e) * BR, q.y + Math.sin(an - e) * BR); g.closePath(); g.lineJoin = "round"; g.lineWidth = 7; g.strokeStyle = "#fff"; g.stroke(); g.fillStyle = q.cor; g.fill(); });
  it.forEach(function(q){ g.beginPath(); g.arc(q.x, q.y, BR, 0, 7); g.lineWidth = 7; g.strokeStyle = "#fff"; g.stroke(); g.fillStyle = q.cor; g.fill(); });
  it.forEach(function(q){ g.beginPath(); g.moveTo(q.x, q.y); g.lineTo(q.x + (q.ax - q.x) * .5, q.y + (q.ay - q.y) * .5); g.lineWidth = 16; g.strokeStyle = q.cor; g.stroke(); g.fillStyle = "#fff"; g.font = "800 " + (q.t.length > 2 ? 19 : 24) + "px Arial, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(q.t, q.x, q.y + 1); });
  // escala, norte, crédito
  var mpp = 156543.03392 * Math.cos(cLat * Math.PI / 180) / Math.pow(2, z) / es, m = 10; [20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000].forEach(function(v){ if(v <= mpp * 220) m = v; }); var bw = m / mpp;
  g.fillStyle = "rgba(0,0,0,.6)"; g.fillRect(16, H - 62, bw + 24, 48); g.fillStyle = "#fff"; g.fillRect(28, H - 28, bw, 6); g.font = "700 18px Arial"; g.textAlign = "left"; g.textBaseline = "alphabetic"; g.fillText(m >= 1000 ? m / 1000 + " km" : m + " m", 28, H - 36);
  g.fillStyle = "rgba(0,0,0,.6)"; g.beginPath(); g.arc(W - 46, 46, 32, 0, 7); g.fill(); g.fillStyle = "#fff"; g.beginPath(); g.moveTo(W - 46, 18); g.lineTo(W - 37, 46); g.lineTo(W - 55, 46); g.closePath(); g.fill(); g.font = "800 17px Arial"; g.textAlign = "center"; g.fillText("N", W - 46, 66);
  g.font = "13px Arial"; g.textAlign = "right"; g.fillText("Imagens © Esri, Maxar, Earthstar Geographics", W - 10, H - 10);
  return { url:cv.toDataURL("image/jpeg", .88), w:W, h:H, fora:fora };
}
