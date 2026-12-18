/* Recebimento de Campo NEOENERGIA — motor da página (escritorio/index.html).
   Lê o .zip da Ficha de Campo com PACOTE_CAMPO.ler (campo/pacote.js: confere SHA-256 de cada arquivo) e as perguntas
   de campo/formulario.js (FORM, EMPREENDIMENTOS): a página mostra o que a ficha do celular define, sem lista duplicada.

   Guardado SÓ neste navegador (IndexedDB "neo-escritorio"):
     pacotes      { id:<sha256 do .zip>, fichaId, revisao, zip:Blob, nomeArquivo, tamanho, recebidoEm, recebidoPor, maquina, exemplo? }
                  nada é sobrescrito: a mesma ficha reenviada (revisão) entra como outro pacote; o anterior fica.
     coordenadas  { hash, lat, lon, st, log:[…] }  coordenada da foto lida do carimbo ou digitada (mapa.js); o log só cresce
     conferencia  { fichaId, status, log:[{ em, de, para, nota, conferente, maquina, pacote }] }  (só cresce)
   Nada vai para servidor nem para a base Z: (isso é o passo seguinte, com o OK do Fernando). */
"use strict";
var ST = [
  { id:"recebida",  t:"Recebida",        c:"#8a919b" },
  { id:"conferindo",t:"Em conferência",  c:"#1f6fc0" },
  { id:"conferida", t:"Conferida",       c:"#1d7a4a" },
  { id:"devolvida", t:"Devolvida p/ correção", c:"#b45f06" }
];
var CORES_EMP = ["var(--e0)","var(--e1)","var(--e2)","var(--e3)"], CORES_EMP_HEX = ["#0f8b8d","#3d5a98","#c27c0e","#b23a48"];
var DB, PACOTES = [], LIDOS = {}, CONF = {}, COORD = {}, SEL = null, VER = {}, ABA = "ficha", FILTRO = { txt:"", emp:null, st:null }, URLS = {}, MAPA = null;

/* ---------- utilidades ---------- */
function esc(s){ return String(s == null ? "" : s).replace(/[&<>"']/g, function(c){ return { "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c]; }); }
function toast(t, ms){ var d = document.createElement("div"); d.className = "toast"; d.textContent = t; document.body.appendChild(d); setTimeout(function(){ d.remove(); }, ms || 3200); }
function carregando(t){ var d = document.getElementById("carr"); if(!t){ if(d) d.remove(); return; } if(!d){ d = document.createElement("div"); d.id = "carr"; d.className = "carregando"; document.body.appendChild(d); } d.textContent = t; }
function dataBR(iso, hora){ if(!iso) return ""; var d = new Date(iso); if(isNaN(d)) return String(iso); return d.toLocaleDateString("pt-BR") + (hora === false ? "" : " " + d.toLocaleTimeString("pt-BR", { hour:"2-digit", minute:"2-digit" })); }
function mb(n){ return n > 1048576 ? (n / 1048576).toFixed(1) + " MB" : Math.max(1, Math.round(n / 1024)) + " KB"; }
function maquina(){ var k = "neo-esc-maquina", a = localStorage.getItem(k); if(!a){ a = "ESC-" + Math.random().toString(36).slice(2, 8).toUpperCase(); localStorage.setItem(k, a); } return a; }
function conferente(){ return (document.getElementById("inConferente").value || "").trim(); }
function baixar(blob, nome){ var a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = nome; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function(){ URL.revokeObjectURL(a.href); }, 15000); }
function semAcento(s){ return String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, ""); }
function arqNome(s){ return semAcento(s).replace(/[^A-Za-z0-9]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 50); }
function corEmp(nome){ var i = (window.EMPREENDIMENTOS || []).indexOf(nome); return i < 0 ? "#8a919b" : CORES_EMP_HEX[i % 4]; }
function emps(f){ var e = f.r && f.r.cab && f.r.cab.empreendimento; return Array.isArray(e) ? e : (e ? [String(e)] : []); }
// mesmo cálculo da ficha (campo/index.html, função utm): SIRGAS 2000 ≈ WGS 84
function utm(lat, lon){
  var a = 6378137, f = 1 / 298.257222101, k0 = 0.9996, e2 = f * (2 - f), ep2 = e2 / (1 - e2);
  var zona = Math.floor((lon + 180) / 6) + 1, lon0 = (zona - 1) * 6 - 180 + 3, fi = lat * Math.PI / 180, dl = (lon - lon0) * Math.PI / 180;
  var N = a / Math.sqrt(1 - e2 * Math.sin(fi) ** 2), T = Math.tan(fi) ** 2, C = ep2 * Math.cos(fi) ** 2, A = Math.cos(fi) * dl;
  var M = a * ((1 - e2/4 - 3*e2*e2/64 - 5*e2**3/256) * fi - (3*e2/8 + 3*e2*e2/32 + 45*e2**3/1024) * Math.sin(2*fi) + (15*e2*e2/256 + 45*e2**3/1024) * Math.sin(4*fi) - (35*e2**3/3072) * Math.sin(6*fi));
  var E = k0 * N * (A + (1 - T + C) * A**3 / 6 + (5 - 18*T + T*T + 72*C - 58*ep2) * A**5 / 120) + 500000;
  var Nn = k0 * (M + N * Math.tan(fi) * (A*A/2 + (5 - T + 9*C + 4*C*C) * A**4 / 24 + (61 - 58*T + T*T + 600*C - 330*ep2) * A**6 / 720));
  if(lat < 0) Nn += 10000000;
  return { zona:zona + (lat < 0 ? "S" : "N"), E:E, N:Nn, datum:"SIRGAS 2000" };
}
function utmTxt(g){ if(!g || g.lat == null) return ""; var u = g.utm || utm(g.lat, g.lon); return "UTM " + u.zona + " · E " + Math.round(u.E) + " · N " + Math.round(u.N); }
// onde a foto foi tirada. Vale a digitada; depois a que veio no arquivo (EXIF) ou do aparelho; por fim a lida do carimbo da imagem
function coordFoto(ft){
  var c = COORD[ft.hash]; function de(o, fonte, st){ return { lat:o.lat, lon:o.lon, fonte:fonte, st:st }; }
  if(c && c.st === "man") return de(c, "digitada no escritório", "man");
  if(ft.exif && ft.exif.lat != null) return de(ft.exif, "gravada no arquivo (EXIF)", "ok");
  if(ft.gps && ft.gps.lat != null) return de(ft.gps, "GPS do celular", "ok");
  if(c && c.lat != null) return de(c, { corr:"carimbo da foto, um dígito corrigido: confira", dist:"carimbo da foto, longe das demais: confira" }[c.st] || "carimbo da foto", c.st);
  return null;
}

/* ---------- IndexedDB ---------- */
function abrirDB(){ return new Promise(function(ok, erro){ var r = indexedDB.open("neo-escritorio", 2);
  r.onupgradeneeded = function(){ var d = r.result; [["pacotes","id"],["conferencia","fichaId"],["coordenadas","hash"],["camadas","id"]].forEach(function(x){ if(!d.objectStoreNames.contains(x[0])) d.createObjectStore(x[0], { keyPath:x[1] }); }); };
  r.onsuccess = function(){ ok(r.result); }; r.onerror = function(){ erro(r.error); }; }); }
function dbTudo(st){ return new Promise(function(ok, erro){ var q = DB.transaction(st).objectStore(st).getAll(); q.onsuccess = function(){ ok(q.result); }; q.onerror = function(){ erro(q.error); }; }); }
function dbPor(st, o){ return new Promise(function(ok, erro){ var t = DB.transaction(st, "readwrite"); t.objectStore(st).put(o); t.oncomplete = function(){ ok(); }; t.onerror = function(){ erro(t.error); }; }); }
function dbTirar(st, k){ return new Promise(function(ok, erro){ var t = DB.transaction(st, "readwrite"); t.objectStore(st).delete(k); t.oncomplete = function(){ ok(); }; t.onerror = function(){ erro(t.error); }; }); }

/* ---------- importar ---------- */
async function importarArquivos(files){
  files = Array.from(files || []).filter(function(f){ return /\.zip(\.txt)?$/i.test(f.name) || /\.txt$/i.test(f.name) || f.type.indexOf("zip") >= 0; });   // .zip.txt: o mesmo .zip, como o Android manda pelo WhatsApp (o Chrome não compartilha .zip)
  if(!files.length){ toast("Escolha o arquivo .zip (ou .zip.txt, como chega do Android) exportado pela Ficha de Campo"); return; }
  var ok = 0, ja = 0, falhas = [], ultimo = null;
  for(var i = 0; i < files.length; i++){
    carregando("Conferindo " + files[i].name + "…");
    try{ var r = await receber(files[i], files[i].name); if(r.ja) ja++; else ok++; ultimo = r.fichaId; }
    catch(e){ falhas.push(files[i].name + ": " + e.message); }
  }
  carregando(null);
  if(ultimo){ SEL = ultimo; VER[SEL] = null; ABA = "ficha"; }
  desenharTudo();
  if(falhas.length) alert("Não importado (o pacote não é confiável ou não é uma ficha):\n\n" + falhas.join("\n"));
  toast([ok ? ok + " ficha(s) recebida(s)" : "", ja ? ja + " já estava(m) aqui" : ""].filter(Boolean).join(" · ") || "Nada importado");
}
// confere o pacote (SHA-256 de cada arquivo) e guarda o .zip original, tal como chegou
async function receber(blob, nome, extra){
  var u8 = new Uint8Array(await blob.arrayBuffer()), id = await PACOTE_CAMPO.sha256(u8);
  var lido = await PACOTE_CAMPO.ler(u8);
  if(PACOTES.some(function(p){ return p.id === id; })) return { ja:true, fichaId:lido.ficha.id };
  var p = Object.assign({ id:id, fichaId:lido.ficha.id, revisao:lido.ficha.revisao || 0, zip:new Blob([u8], { type:"application/zip" }), nomeArquivo:nome, tamanho:u8.length,
    recebidoEm:new Date().toISOString(), recebidoPor:conferente(), maquina:maquina(), exportadaEm:lido.ficha.exportadaEm || null, avisos:lido.avisos }, extra || {});
  await dbPor("pacotes", p); PACOTES.push(p); LIDOS[id] = preparar(lido);
  if(!CONF[p.fichaId]){ CONF[p.fichaId] = { fichaId:p.fichaId, status:"recebida", log:[] }; }
  CONF[p.fichaId].log.push({ em:p.recebidoEm, de:null, para:CONF[p.fichaId].status, nota:"pacote recebido: " + nome + " (rev. " + p.revisao + ")", conferente:p.recebidoPor, maquina:p.maquina, pacote:id });
  if(CONF[p.fichaId].status === "devolvida"){ var c = CONF[p.fichaId]; c.log.push({ em:p.recebidoEm, de:"devolvida", para:"recebida", nota:"chegou nova revisão", conferente:p.recebidoPor, maquina:p.maquina, pacote:id }); c.status = "recebida"; }
  await dbPor("conferencia", CONF[p.fichaId]);
  return { ja:false, fichaId:p.fichaId };
}
// ficha de formulário antigo é mostrada no formato de hoje (formulario.js); o pacote guardado e o JSON baixado continuam como vieram
function preparar(l){ l.fichaOriginal = l.ficha; l.ficha = JSON.parse(JSON.stringify(l.ficha)); l.ficha.r = l.ficha.r || {}; l.migrado = window.MIGRAR_RESPOSTAS(l.ficha.r); return l; }
async function lerPacote(p){ if(!LIDOS[p.id]) LIDOS[p.id] = preparar(await PACOTE_CAMPO.ler(p.zip)); return LIDOS[p.id]; }

/* ---------- agrupamento por ficha (revisões) ---------- */
function versoes(fichaId){ return PACOTES.filter(function(p){ return p.fichaId === fichaId; }).sort(function(a, b){ return (a.revisao - b.revisao) || ((a.exportadaEm || "") < (b.exportadaEm || "") ? -1 : 1); }); }
function fichasIds(){ var v = {}; PACOTES.forEach(function(p){ v[p.fichaId] = 1; }); return Object.keys(v); }
function atual(fichaId){ var vs = versoes(fichaId), k = VER[fichaId]; return (k && vs.filter(function(p){ return p.id === k; })[0]) || vs[vs.length - 1]; }
function LD(fichaId){ var p = atual(fichaId); return p ? LIDOS[p.id] : null; }

/* ---------- pendências (mesma regra da ficha) ---------- */
function pegar(r, p){ var o = r; for(var i = 0; i < p.length; i++){ if(o == null) return undefined; o = o[p[i]]; } return o; }
function vazio(v){ return v == null || v === "" || (Array.isArray(v) && !v.length) || (typeof v === "object" && !Array.isArray(v) && !Object.keys(v).length); }
function visivel(r, q, base){ if(q.soSeTem) return !vazio(pegar(r, base.concat(q.id))); if(!q.se) return true; var v = pegar(r, base.concat(q.se.q)), al = [].concat(q.se.v); return Array.isArray(v) ? v.some(function(x){ return al.indexOf(x) >= 0; }) : al.indexOf(v) >= 0; }
function respondida(r, q, p){ var v = pegar(r, p); if(q.tipo === "gps") return !!(v && v.lat != null); return !vazio(v); }
function pendencias(f){
  var r = f.r || {}, out = [];
  FORM.forEach(function(s){
    if(s.tipo === "fotos"){ if(s.obrig && !(f.fotos || []).some(function(x){ return (x.classe || "campo") === s.classe; })) out.push(s.t + ": nenhuma foto"); return; }
    (s.q || []).forEach(function(q){ var base = [s.id];
      if(q.tipo === "lista"){ (pegar(r, base.concat(q.id)) || []).forEach(function(it, i){ q.campos.forEach(function(c){ if(c.obrig && visivel(r, c, base.concat(q.id, i)) && !respondida(r, c, base.concat(q.id, i, c.id))) out.push((it.nome || "Pessoa " + (i + 1)) + ": " + c.t); }); }); return; }
      if(q.obrig && visivel(r, q, base) && !respondida(r, q, base.concat(q.id))) out.push((s.n ? s.n + ". " : "") + q.t);
    });
  });
  return out;
}
function titulo(f){ var c = (f.r && f.r.cab) || {}, im = (f.r && f.r.imovel) || {}; return c.cadastro ? "Cadastro nº " + c.cadastro : (im.denominacao || (f.r.ident && f.r.ident.localidade) || "Ficha sem número"); }
function pessoas(f){ return ((f.r.pessoas && f.r.pessoas.lista) || []).filter(function(p){ return p.nome; }); }
function quem(f){ var ps = pessoas(f); if(ps.length) return ps[0].nome + (ps.length > 1 ? " e outros" : ""); var oc = f.r.ident && f.r.ident.ocupante; return oc ? oc + " (ocupante)" : ""; }
function stDe(id){ return ST.filter(function(s){ return s.id === ((CONF[id] && CONF[id].status) || "recebida"); })[0]; }

/* ---------- fila (esquerda) ---------- */
function desenharFila(){
  var ids = fichasIds(), cont = {}, contSt = {};
  ids.forEach(function(id){ var l = LD(id); if(!l) return; emps(l.ficha).forEach(function(e){ cont[e] = (cont[e] || 0) + 1; }); var s = stDe(id).id; contSt[s] = (contSt[s] || 0) + 1; });
  var lista = (window.EMPREENDIMENTOS || []).slice(); Object.keys(cont).forEach(function(e){ if(lista.indexOf(e) < 0) lista.push(e); });
  document.getElementById("filtroEmp").innerHTML = lista.map(function(e){
    return '<button class="emp-f' + (FILTRO.emp === e ? " on" : "") + '" onclick="FILTRO.emp=FILTRO.emp===this.dataset.e?null:this.dataset.e;desenharFila()" data-e="' + esc(e) + '" title="' + esc(e) + '"><span class="pino" style="--c:' + corEmp(e) + '"></span><span class="nome">' + esc(e) + '</span><span class="n">' + (cont[e] || 0) + '</span></button>'; }).join("");
  document.getElementById("filtroSt").innerHTML = ST.map(function(s){ return '<button class="st-f' + (FILTRO.st === s.id ? " on" : "") + '" onclick="FILTRO.st=FILTRO.st===\'' + s.id + '\'?null:\'' + s.id + '\';desenharFila()">' + s.t + ' · ' + (contSt[s.id] || 0) + '</button>'; }).join("");
  var b = semAcento(FILTRO.txt).toLowerCase().trim();
  var vis = ids.map(function(id){ return { id:id, l:LD(id), p:atual(id) }; }).filter(function(x){ if(!x.l) return false; var f = x.l.ficha;
    if(FILTRO.emp && emps(f).indexOf(FILTRO.emp) < 0) return false;
    if(FILTRO.st && stDe(x.id).id !== FILTRO.st) return false;
    if(b){ var tx = semAcento([titulo(f), quem(f), f.r.cab && f.r.cab.municipio, f.r.imovel && f.r.imovel.denominacao, pessoas(f).map(function(p){ return p.nome + " " + (p.cpf || ""); }).join(" "), f.r.fim && f.r.fim.tecnico].join(" ")).toLowerCase(); if(tx.indexOf(b) < 0) return false; }
    return true; }).sort(function(a, b){ var ca = (a.l.ficha.r.cab || {}).cadastro || "", cb = (b.l.ficha.r.cab || {}).cadastro || ""; return ca.localeCompare(cb, "pt-BR", { numeric:true }); });
  var h = vis.map(function(x){ var f = x.l.ficha, c = f.r.cab || {}, st = stDe(x.id), np = pendencias(f).length, nv = versoes(x.id).length;
    return '<button class="item' + (SEL === x.id ? " sel" : "") + '" style="--st:' + st.c + '" onclick="selecionar(\'' + x.id + '\')">' +
      '<div class="l1"><span class="cad">' + esc(titulo(f)) + '</span><span class="rev">' + (x.p.exemplo ? "EXEMPLO · " : "") + 'rev. ' + (f.revisao || 0) + (nv > 1 ? " (" + nv + " env.)" : "") + '</span></div>' +
      '<div class="quem">' + esc(quem(f) || "— proprietário não informado") + '</div>' +
      '<div class="meta"><span class="pinos">' + emps(f).map(function(e){ return '<span class="pino" title="' + esc(e) + '" style="--c:' + corEmp(e) + '"></span>'; }).join("") + '</span>' +
      esc([c.municipio && c.municipio + "/" + (c.uf || ""), c.data].filter(Boolean).join(" · ")) +
      ' <span class="tag" style="background:' + st.c + '1f;color:' + st.c + '">' + st.t + '</span>' + (np ? '<span class="tag pend">' + np + ' pend.</span>' : "") + '</div></button>'; }).join("");
  document.getElementById("lista").innerHTML = h || '<div style="padding:20px;color:var(--tx2);font-size:13px">' + (ids.length ? "Nenhuma ficha com esse filtro." : "Nenhuma ficha recebida ainda.<br>Arraste os .zip para cá ou use “Importar .zip”.") + '</div>';
  document.getElementById("pe").innerHTML = ids.length + " ficha(s) · " + PACOTES.length + " pacote(s) recebido(s) · guardados só neste navegador (" + esc(maquina()) + ")";
}

/* ---------- detalhe ---------- */
function selecionar(id){ SEL = id; ABA = ABA || "ficha"; desenharTudo(); document.getElementById("detalhe").scrollTop = 0; }
function desenharTudo(){ desenharFila(); desenharDetalhe(); }
function desenharDetalhe(){
  var el = document.getElementById("detalhe"); if(MAPA){ MAPA.remove(); MAPA = null; }
  if(!SEL || !LD(SEL)){ el.innerHTML = visaoGeral(); setTimeout(mapaGeral, 0); return; }
  var l = LD(SEL), f = l.ficha, p = atual(SEL), c = f.r.cab || {}, st = stDe(SEL), vs = versoes(SEL);
  var nF = (f.fotos || []).filter(function(x){ return (x.classe || "campo") === "campo"; }).length, nD = (f.fotos || []).length - nF;
  var h = '<div class="cab-ficha"><div class="l1"><div style="min-width:0;flex:1"><h2>' + esc(titulo(f)) + (f.r.imovel && f.r.imovel.denominacao && c.cadastro ? '<small>' + esc(f.r.imovel.denominacao) + '</small>' : "") + '</h2>' +
    '<div class="sub"><span>' + esc(quem(f) || "proprietário não informado") + '</span><span><b>' + esc([c.municipio, c.uf].filter(Boolean).join("/") || "—") + '</b></span><span>vistoria <b>' + esc(c.data || "—") + '</b></span><span>técnico <b>' + esc((f.r.fim && f.r.fim.tecnico) || "—") + '</b></span></div>' +
    '<div class="emp-tags">' + (emps(f).length ? emps(f).map(function(e){ return '<span class="emp-tag" style="--c:' + corEmp(e) + '">' + esc(e) + '</span>'; }).join("") : '<span class="tag pend">empreendimento não marcado</span>') + '</div></div>' +
    '<div class="selo" style="--sc:' + (l.avisos.length ? "var(--pend)" : "var(--ok)") + '" title="Cada arquivo do pacote conferido pelo SHA-256 gravado no celular">' + (l.avisos.length ? "Recebido com aviso" : "Integridade conferida") + '<span class="h">SHA-256 ' + p.id.slice(0, 10) + '</span></div><button class="bt" style="flex:none" onclick="baixarPDF(\'completo\')" title="Ficha, mapa das fotos e relatório fotográfico em papel timbrado">↓ Relatório de campo (PDF)</button></div>' +
    '<div class="ctl" style="margin-top:10px">' + (vs.length > 1 ? '<label style="font-size:12.5px;color:var(--tx2)">Versão <select onchange="VER[SEL]=this.value;desenharTudo()">' + vs.map(function(v){ return '<option value="' + v.id + '"' + (v.id === p.id ? " selected" : "") + '>rev. ' + v.revisao + ' · exportada ' + esc(dataBR(v.exportadaEm)) + ' · recebida ' + esc(dataBR(v.recebidoEm)) + '</option>'; }).join("") + '</select></label>' : "") +
    '<span style="font-size:12px;color:var(--tx2)">' + esc(p.nomeArquivo) + ' · ' + mb(p.tamanho) + ' · recebido ' + esc(dataBR(p.recebidoEm)) + (p.recebidoPor ? " por " + esc(p.recebidoPor) : "") + '</span>' +
    (p.exemplo ? '<button class="bt sec min" onclick="tirarExemplos()">Tirar os exemplos fictícios</button>' : "") + '</div>' +
    '<nav class="abas">' + [["ficha","Ficha"],["fotos","Fotos",nF],["docs","Documentos",nD],["mapa","Mapa das fotos"],["rast","Rastreabilidade"],["rel","Relatórios e downloads"]].map(function(a){
      return '<button class="aba' + (ABA === a[0] ? " on" : "") + '" onclick="ABA=\'' + a[0] + '\';desenharDetalhe()">' + a[1] + (a[2] != null ? '<span class="c">' + a[2] + '</span>' : "") + '</button>'; }).join("") + '</nav></div>';
  h += '<div class="corpo">' + ({ ficha:abaFicha, fotos:function(l){ return abaFotos(l, "campo"); }, docs:abaDocs, mapa:abaMapa, rast:abaRast, rel:abaRel }[ABA] || abaFicha)(l, p) + '</div>';
  el.innerHTML = h;
  if(ABA === "mapa") setTimeout(function(){ mapaFicha(l); if(faltaLer(f).length) lerCoordenadas(); }, 0);
  carregarImgs();
}

function blocoConf(){
  var c = CONF[SEL] || { status:"recebida", log:[] }, ult = c.log[c.log.length - 1];
  return '<div class="conf"><span class="rot">Conferência</span>' + ST.map(function(s){ return '<button class="st-b' + (c.status === s.id ? " on" : "") + '" style="--sc:' + s.c + '" onclick="mudarStatus(\'' + s.id + '\')">' + s.t + '</button>'; }).join("") +
    (ult ? '<span class="ult">' + esc(dataBR(ult.em)) + (ult.conferente ? " · " + esc(ult.conferente) : "") + (ult.nota ? " · " + esc(ult.nota) : "") + '</span>' : "") + '</div>';
}
async function mudarStatus(id){
  var c = CONF[SEL] || (CONF[SEL] = { fichaId:SEL, status:"recebida", log:[] }); if(c.status === id) return;
  var nota = "";
  if(id === "devolvida"){ nota = prompt("O que o técnico precisa corrigir ou complementar? (vai para o registro)"); if(nota === null) return; }
  else if(id === "conferida"){ var np = pendencias(LD(SEL).ficha).length; if(np && !confirm("A ficha ainda tem " + np + " pendência(s). Marcar como conferida assim mesmo?")) return; }
  if(!conferente()){ var n = prompt("Seu nome (fica no registro da conferência):"); if(!n) return; document.getElementById("inConferente").value = n; localStorage.setItem("neo-esc-conferente", n); }
  c.log.push({ em:new Date().toISOString(), de:c.status, para:id, nota:nota || "", conferente:conferente(), maquina:maquina(), pacote:atual(SEL).id });
  c.status = id; await dbPor("conferencia", c); desenharTudo(); toast("Situação: " + stDe(SEL).t);
}

/* ---- aba Ficha: todas as respostas, na ordem do formulário ---- */
function valorHTML(q, v, r, base){
  if(vazio(v)) return null;
  if(q.tipo === "gps") return '<span class="gpsv"><b>' + v.lat.toFixed(6) + ', ' + v.lon.toFixed(6) + '</b><small>' + esc(utmTxt(v)) + (v.prec ? " · ±" + Math.round(v.prec) + " m" : "") + (v.em ? " · " + esc(dataBR(v.em)) : "") + '</small></span>';
  if(Array.isArray(v)) return v.map(function(x){ return '<span class="ch">' + esc(x === "Outro" ? "Outro: " + (pegar(r, base.concat(q.id + "_outro")) || "?") : x) + '</span>'; }).join("");
  if(v === "Outro" && q.outro) return esc("Outro: " + (pegar(r, base.concat(q.id + "_outro")) || "?"));
  if(typeof v === "object") return esc(JSON.stringify(v));
  return esc(v);
}
function linhas(qs, r, base){
  return qs.map(function(q){ if(!visivel(r, q, base)) return "";
    if(q.tipo === "grupo"){ var g = pegar(r, base.concat(q.id)) || {}, partes = q.campos.map(function(c){ return g[c.id] || ""; }).filter(Boolean);
      return '<div class="k">' + esc(q.t) + '</div><div class="v' + (partes.length ? "" : " nada") + '">' + (partes.length ? esc(enderecoTxt(g)) + notaCopia(r, q) + copiar(enderecoTxt(g)) : "—") + '</div>'; }
    var v = pegar(r, base.concat(q.id)), hv = valorHTML(q, v, r, base), falta = !hv && q.obrig;
    return '<div class="k">' + esc(q.t) + '</div><div class="v' + (falta ? " falta" : hv ? "" : " nada") + '">' + (hv ? hv + copiar(q.tipo === "gps" ? utmTxt(v) : Array.isArray(v) ? v.join("; ") : v) : (falta ? "não preenchido (obrigatório)" : "—")) + '</div>'; }).join("");
}
function notaCopia(r, q){ var de = q.copiaDe && r.imovel && r.imovel.end_mesmo_de; if(typeof de !== "number") return ""; var p = pegar(r, ["pessoas","lista",de]) || {}; return '<small class="mesmo">mesmo de correspondência' + (p.nome ? " de " + esc(p.nome) : "") + '</small>'; }
function copiar(t){ return '<button class="cp" data-cp="' + esc(t) + '" title="Copiar" aria-label="Copiar">copiar</button>'; }
document.addEventListener("click", function(e){ var b = e.target.closest && e.target.closest("[data-cp]"); if(!b) return; var t = b.getAttribute("data-cp");
  function velho(){ var a = document.createElement("textarea"); a.value = t; document.body.appendChild(a); a.select(); document.execCommand("copy"); a.remove(); }
  (navigator.clipboard ? navigator.clipboard.writeText(t).catch(velho) : Promise.resolve(velho())).then(function(){ b.textContent = "copiado"; setTimeout(function(){ b.textContent = "copiar"; }, 1200); }); });
function enderecoTxt(g){ return [[g.logradouro, g.numero].filter(Boolean).join(", "), g.complemento, g.bairro, [g.municipio, g.uf].filter(Boolean).join("/"), g.cep && "CEP " + g.cep].filter(Boolean).join(" · "); }
var SO_CHEIOS = false;
function irSec(id){ var e = document.getElementById("s-" + id), d = document.getElementById("detalhe"), c = d.querySelector(".cab-ficha"); if(e) d.scrollTo({ top:e.offsetTop - c.offsetHeight - 12, behavior:"smooth" }); }
function contaSec(r, s){ var tot = 0, ok = 0; function ver(qs, base){ qs.forEach(function(q){ if(q.tipo === "lista"){ (pegar(r, base.concat(q.id)) || []).forEach(function(it, i){ ver(q.campos, base.concat(q.id, i)); }); return; } if(!visivel(r, q, base)) return; tot++; if(respondida(r, q, base.concat(q.id))) ok++; }); } ver(s.q || [], [s.id]); return { tot:tot, ok:ok }; }
// o que o escritório mais procura, no alto da ficha
function resumo(f){
  var r = f.r, im = r.imovel || {}, pt = (r.cab || {}).ponto, ps = pessoas(f);
  function it(k, v, cp){ return '<div><dt>' + k + '</dt><dd>' + (v ? v + (cp ? copiar(cp) : "") : '<span class="nada">não informado</span>') + '</dd></div>'; }
  function tem(k){ var t = im[k + "_tem"], o = im[k + "_obs"]; return t || o ? esc([t, o].filter(Boolean).join(" · ")) : ""; }
  return '<dl class="resumo">' + (ps.length ? ps.map(function(p){ return it(esc(p.papel || "Proprietário(a)"), '<b>' + esc(p.nome) + '</b>' + [p.cpf && "CPF " + p.cpf, p.telefone].filter(Boolean).map(function(x){ return '<br>' + esc(x); }).join(""), [p.nome, p.cpf, p.telefone].filter(Boolean).join(" · ")); }).join("") : it("Proprietário(a)", "")) +
    it("Imóvel", im.denominacao || im.matricula ? '<b>' + esc(im.denominacao || "sem denominação") + '</b>' + (im.matricula ? '<br>Matrícula ' + esc(im.matricula) : "") : "", [im.denominacao, im.matricula && "Matrícula " + im.matricula].filter(Boolean).join(" · ")) +
    it("Ponto vistoriado", pt && pt.lat != null ? '<b class="mono">' + esc(utmCurta(pt)) + '</b><br><a href="https://www.google.com/maps?q=' + pt.lat + ',' + pt.lon + '" target="_blank" rel="noopener noreferrer">Abrir no Google Maps</a>' : "", pt && pt.lat != null ? utmTxt(pt) : "") +
    (CAMADAS && pt && pt.lat != null ? it("No mapa do projeto", imoveisEm(pt).map(nomeImovel).map(esc).join("<br>") || '<span class="nada">ponto fora dos imóveis mapeados</span>') : "") +
    it("CAR", tem("car"), im.car_obs) + it("SIGEF", tem("sigef"), im.sigef_obs) + it("Ocupação", esc((r.ident || {}).ocupacao === "Outro" ? r.ident.ocupacao_outro || "Outro" : (r.ident || {}).ocupacao || "")) + it("Complexidade", esc((r.complex || {}).nivel || "")) + '</dl>';
}
function abaFicha(l){
  var f = l.ficha, r = f.r || {}, pend = pendencias(f), partes = {};
  (window.PARTES || []).forEach(function(p){ partes[p.n] = p.t; });
  var h = blocoConf();
  l.avisos.forEach(function(a){ h += '<div class="aviso">⚠ ' + esc(a) + '</div>'; });
  h += pend.length ? '<div class="pends"><b>' + pend.length + ' pendência(s) obrigatória(s)</b> — o técnico exportou assim mesmo:<ul>' + pend.map(function(x){ return '<li>' + esc(x) + '</li>'; }).join("") + '</ul></div>' : '<div class="pends ok"><b>✓ Nenhuma pendência obrigatória.</b></div>';
  if(r.cab && r.cab.empreendimento_texto_antigo) h += '<div class="aviso" style="background:var(--pendc);color:var(--pend);border-color:#f1d3a6">Ficha do formulário antigo: o empreendimento foi escrito à mão — “' + esc(r.cab.empreendimento_texto_antigo) + '”. Confira as marcações.</div>';
  h += resumo(f);
  h += '<div class="indice">' + FORM.filter(function(s){ return s.tipo !== "fotos"; }).map(function(s){ var c = contaSec(r, s); return '<a href="#" onclick="irSec(\'' + s.id + '\');return false">' + (s.n ? s.n + ". " : "") + esc(s.t) + ' <span class="mono">' + c.ok + '/' + c.tot + '</span></a>'; }).join("") +
    '<label><input type="checkbox" ' + (SO_CHEIOS ? "checked " : "") + 'onchange="SO_CHEIOS=this.checked;desenharDetalhe()"> Só o que foi preenchido</label></div>';
  FORM.forEach(function(s){
    if(s.tipo === "fotos") return;
    h += '<section class="sec' + (SO_CHEIOS ? " cheios" : "") + '" id="s-' + s.id + '"><h3>' + (s.n ? '<span class="n">' + s.n + '.</span>' : "") + esc(s.t) + '<span class="pt">' + esc(partes[s.parte] || "") + '</span></h3>';
    (s.q || []).forEach(function(q){
      if(q.tipo === "lista"){ var ls = pegar(r, [s.id, q.id]) || [];
        if(!ls.length) h += '<div class="nota-s">Nenhuma pessoa informada.</div>';
        ls.forEach(function(it, i){ h += '<div class="pessoa"><div class="pt-cab">' + (i + 1) + '. ' + esc(it.nome || "Pessoa sem nome") + (it.papel ? ' <span class="tag az">' + esc(it.papel) + '</span>' : "") + '</div><div class="rs">' + linhas(q.campos.filter(function(c){ return c.id !== "papel" && c.id !== "nome"; }), r, [s.id, q.id, i]) + '</div></div>'; });
      } else h += '<div class="rs">' + linhas([q], r, [s.id]) + '</div>';
    });
    if(s.nota) h += '<div class="nota-s">' + esc(s.nota) + '</div>';
    h += '</section>';
  });
  var vis = f.visitas || [];
  h += '<section class="sec"><h3>Visitas e revisões</h3><div class="rs"><div class="k">Visitas registradas no aparelho</div><div class="v">' + (vis.map(function(v){ return esc(dataBR(v.inicio)); }).join(" · ") || "—") + '</div>' +
    '<div class="k">Revisão</div><div class="v">' + (f.revisao || 0) + ((f.revisoes || []).length ? " — " + f.revisoes.map(function(v){ return "rev. " + v.n + ": " + v.tipo + (v.motivo ? " (" + v.motivo + ")" : ""); }).map(esc).join("; ") : "") + '</div>' +
    '<div class="k">Aparelho · formulário</div><div class="v mono">' + esc((f.aparelho || "?") + " · v" + (f.versaoForm || "?") + " · exportada " + dataBR(f.exportadaEm)) + '</div></div></section>';
  return h;
}

/* ---- abas Fotos / Documentos ---- */
function fotosDe(f, classe){ return (f.fotos || []).filter(function(x){ return (x.classe || "campo") === classe; }); }
var GRUPO_F = null;
function abaFotos(l, classe){
  var f = l.ficha, fs = fotosDe(f, classe), s = FORM.filter(function(x){ return x.tipo === "fotos" && x.classe === classe; })[0] || { rotulo:"Foto", grupos:[] };
  if(!fs.length) return '<div class="solta" style="padding:24px"><b>Nenhuma ' + (classe === "campo" ? "foto" : "imagem") + ' nesta ficha.</b></div>';
  var rot = s.rotulo || "Foto", nCoord = fs.filter(coordFoto).length;
  var h = '<div class="downs"><button class="bt" onclick="baixarFotos(\'' + classe + '\')">↓ Baixar ' + (classe === "campo" ? "as fotos" : "as imagens") + ' (.zip)</button>' + (classe === "campo" ? '<button class="bt sec" onclick="ABA=\'rel\';desenharDetalhe();previa(\'fotos\')">Ver relatório fotográfico (PDF)</button>' : "") +
    '<span style="align-self:center;font-size:12.5px;color:var(--tx2)">' + fs.length + ' arquivo(s) · ' + (classe === "campo" ? nCoord + ' com localização' : 'documentos não têm localização') + '</span></div>';
  var porGrupo = {};
  fs.forEach(function(ft, i){ var g = classe === "doc_pessoa" ? (ft.pessoaNome || "Pessoa " + ((ft.pessoa || 0) + 1)) : (ft.grupo || "Sem grupo"); (porGrupo[g] = porGrupo[g] || []).push({ ft:ft, i:i }); });
  // uma grade só, na numeração do celular (Foto 01, 02…); filtro por grupo (ou por pessoa, nos documentos pessoais)
  var gs = Object.keys(porGrupo), gSel = GRUPO_F && GRUPO_F.c === classe && porGrupo[GRUPO_F.g] ? GRUPO_F.g : null;
  if(gs.length > 1) h += '<div class="grupos-f"><button class="st-f' + (gSel ? "" : " on") + '" onclick="GRUPO_F=null;desenharDetalhe()">Todos · ' + fs.length + '</button>' + gs.map(function(g){
    return '<button class="st-f' + (gSel === g ? " on" : "") + '" data-g="' + esc(g) + '" onclick="GRUPO_F={c:\'' + classe + '\',g:this.dataset.g};desenharDetalhe()">' + esc(g) + ' · ' + porGrupo[g].length + '</button>'; }).join("") + '</div>';
  h += '<div class="galeria">' + fs.map(function(ft, i){ return { ft:ft, i:i }; }).filter(function(x){ return !gSel || porGrupo[gSel].indexOf(porGrupo[gSel].filter(function(y){ return y.i === x.i; })[0]) >= 0; }).map(function(x){ var ft = x.ft, co = coordFoto(ft);
    return '<button class="ft" onclick="abrirFoto(\'' + classe + '\',' + x.i + ')"><div class="img" data-hash="' + ft.hash + '"><span class="num">' + rot + ' ' + String(x.i + 1).padStart(2, "0") + '</span>' + (co ? '<span class="geo">no mapa</span>' : "") + '</div>' +
      '<div class="tx"><div class="g">' + esc((ft.pessoaNome ? ft.pessoaNome + " · " : "") + (ft.grupo || "")) + '</div><div class="lg">' + esc(ft.legenda || "") + '</div><div class="dt">' + esc(dataBR(ft.em)) + '</div></div></button>'; }).join("") + '</div>';
  return h;
}
function abaDocs(l){ var h = "", f = l.ficha;
  [["doc_pessoa","Documentos do proprietário / possuidor"],["doc_imovel","Documentos da propriedade"]].forEach(function(c){
    h += '<h3 style="font:700 18px var(--cond);color:var(--tinta);margin:6px 0 12px">' + c[1] + ' <span class="mono" style="font-size:13px;color:var(--tx2)">' + fotosDe(f, c[0]).length + '</span></h3>' + abaFotos(l, c[0]) + '<div style="height:26px"></div>'; });
  return h; }
function urlFoto(hash){ if(URLS[hash]) return URLS[hash]; var l = LD(SEL), d = l && l.fotos[hash]; if(!d) return ""; URLS[hash] = URL.createObjectURL(new Blob([d], { type:"image/jpeg" })); return URLS[hash]; }
function carregarImgs(){ document.querySelectorAll("[data-hash]").forEach(function(e){ var u = urlFoto(e.getAttribute("data-hash")); if(u) e.style.backgroundImage = "url(" + u + ")"; }); }

/* ---- caixa de foto ---- */
var CX = null;
function abrirFoto(classe, i){ CX = { classe:classe, i:i }; desenharCaixa(); }
function desenharCaixa(){
  var old = document.getElementById("caixa"); if(old) old.remove(); if(!CX) return;
  var l = LD(SEL), f = l.ficha, fs = fotosDe(f, CX.classe), ft = fs[CX.i], s = FORM.filter(function(x){ return x.tipo === "fotos" && x.classe === CX.classe; })[0] || {}, rot = s.rotulo || "Foto";
  var o = (l.origem || []).filter(function(x){ return x.hash === ft.hash; })[0] || {}, co = coordFoto(ft);
  var d = document.createElement("div"); d.id = "caixa"; d.className = "caixa";
  d.innerHTML = '<div class="palco"><img src="' + urlFoto(ft.hash) + '" alt="">' + (fs.length > 1 ? '<button class="nav a" onclick="passo(-1)">‹</button><button class="nav p" onclick="passo(1)">›</button>' : "") + '</div>' +
    '<button class="fechar" onclick="CX=null;desenharCaixa()" title="Fechar (Esc)">✕</button>' +
    '<div class="lado"><div class="g">' + esc(s.t || "") + '</div><h5>' + rot + ' ' + String(CX.i + 1).padStart(2, "0") + ' <span style="font-size:14px;opacity:.6">de ' + fs.length + '</span></h5>' +
    '<div><b style="color:#fff">' + esc(ft.grupo || "") + '</b>' + (ft.pessoaNome ? ' · ' + esc(ft.pessoaNome) : "") + '</div>' +
    (ft.legenda ? '<div class="lg">' + esc(ft.legenda) + '</div>' : '<div style="font-size:12.5px;opacity:.55">sem observação</div>') +
    '<dl><dt>Data da foto</dt><dd>' + esc(dataBR(ft.em)) + '</dd>' +
    '<dt>Coordenada</dt><dd>' + (co ? esc(co.lat.toFixed(6) + ", " + co.lon.toFixed(6)) + '<br>' + esc(utmTxt(co)) + '<br>' + esc(co.fonte) : "sem localização") + (CX.classe === "campo" ? '<br><button class="bt claro min" style="margin-top:6px" onclick="digitarCoord(\'' + ft.hash + '\')">' + (co ? "Corrigir coordenada" : "Digitar coordenada") + '</button>' : "") + '</dd>' +
    '<dt>Nome original</dt><dd>' + esc((ft.original && ft.original.nome) || o.nomeOriginal || "?") + '</dd>' +
    '<dt>Tamanho orig.</dt><dd>' + (ft.original ? mb(ft.original.tamanho) : "?") + '</dd>' +
    '<dt>Hash original</dt><dd class="mono">' + esc(((ft.original && ft.original.hash) || o.hashOriginal || "?").slice(0, 24)) + '…</dd>' +
    '<dt>Hash do arquivo</dt><dd class="mono">' + esc(ft.hash.slice(0, 24)) + '…</dd>' +
    '<dt>Aparelho</dt><dd>' + esc(ft.aparelho || o.aparelho || "?") + '</dd>' +
    '<dt>Entrou na ficha</dt><dd>' + esc(dataBR(ft.entradaEm)) + '</dd>' +
    '<dt>Cópia</dt><dd>' + esc(o.derivadoDe || "") + '</dd></dl>' +
    '<div style="display:flex;gap:8px;margin-top:auto"><button class="bt" onclick="baixarUma()">↓ Baixar esta</button>' + (co ? '<button class="bt claro" onclick="verNoMapa()">Ver no mapa</button>' : "") + '</div></div>';
  document.body.appendChild(d);
}
function verNoMapa(){ var i = CX.i; CX = null; desenharCaixa(); ABA = "mapa"; desenharDetalhe(); setTimeout(function(){ focarFoto(i); }, 60); }
function passo(n){ var fs = fotosDe(LD(SEL).ficha, CX.classe); CX.i = (CX.i + n + fs.length) % fs.length; desenharCaixa(); }
document.addEventListener("keydown", function(e){ if(!CX) return; if(e.key === "Escape"){ CX = null; desenharCaixa(); } else if(e.key === "ArrowRight") passo(1); else if(e.key === "ArrowLeft") passo(-1); });
function nomeFoto(f, classe, ft, i){ var s = FORM.filter(function(x){ return x.tipo === "fotos" && x.classe === classe; })[0] || {}, c = (f.r.cab || {}).cadastro;
  return arqNome("Cad" + (c || "SN")) + "_" + (s.rotulo || "Foto") + String(i + 1).padStart(2, "0") + "_" + arqNome(ft.grupo || "") + ".jpg"; }
function baixarUma(){ var l = LD(SEL), ft = fotosDe(l.ficha, CX.classe)[CX.i]; baixar(new Blob([l.fotos[ft.hash]], { type:"image/jpeg" }), nomeFoto(l.ficha, CX.classe, ft, CX.i)); }
function baixarFotos(classe){
  var l = LD(SEL), f = l.ficha, fs = fotosDe(f, classe), arqs = [], linhasCsv = [["arquivo","numero","grupo","pessoa","observacao","data_foto","latitude","longitude","utm","origem_coordenada","nome_original","sha256_arquivo","sha256_original","aparelho"]];
  fs.forEach(function(ft, i){ var nome = nomeFoto(f, classe, ft, i), co = coordFoto(ft); if(!l.fotos[ft.hash]) return; arqs.push({ nome:nome, dados:l.fotos[ft.hash] });
    linhasCsv.push([nome, i + 1, ft.grupo || "", ft.pessoaNome || "", ft.legenda || "", ft.em || "", co ? co.lat : "", co ? co.lon : "", co ? utmTxt(co) : "", co ? co.fonte : "", ft.original ? ft.original.nome : "", ft.hash, ft.original ? ft.original.hash : "", ft.aparelho || ""]); });
  arqs.push({ nome:"LEIA-indice.csv", dados:new TextEncoder().encode("﻿" + csv(linhasCsv)) });
  baixar(new Blob([PACOTE_CAMPO.zip(arqs)], { type:"application/zip" }), arqNome("Cad" + ((f.r.cab || {}).cadastro || "SN")) + "_" + (classe === "campo" ? "fotos" : classe) + ".zip");
}
function csv(ls){ return ls.map(function(l){ return l.map(function(v){ v = v == null ? "" : String(v); return /[;"\n\r]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }).join(";"); }).join("\r\n"); }

/* ---- mapas (satélite Esri, como o Mapa Geral da INFRA) ---- */
function baseMapa(div){
  if(!window.L){ div.innerHTML = '<div style="padding:20px;color:var(--tx2)">O mapa precisa de internet (biblioteca Leaflet não carregou).</div>'; return null; }
  var m = window.L.map(div, { zoomControl:true, attributionControl:true });
  window.L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}", { maxZoom:19, attribution:"Imagens © Esri" }).addTo(m);
  window.L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}", { maxZoom:19, opacity:.85 }).addTo(m);
  return m;
}
function visaoGeral(){
  var ids = fichasIds(), cont = {}, st = {};
  ids.forEach(function(id){ var l = LD(id); if(!l) return; emps(l.ficha).forEach(function(e){ cont[e] = (cont[e] || 0) + 1; }); var s = stDe(id).id; st[s] = (st[s] || 0) + 1; });
  var h = '<div class="vazio"><div class="solta"><b>Solte aqui os .zip das fichas de campo</b>ou use <a href="#" onclick="document.getElementById(\'inZip\').click();return false">Importar .zip</a>. Cada pacote é conferido arquivo por arquivo (SHA-256) antes de entrar; um pacote alterado ou corrompido é recusado.<br><small>Os dados ficam só neste navegador. Nada é enviado nem gravado na base do servidor.</small></div>';
  if(ids.length){
    h += '<div class="painel-geral"><div class="num-c"><div class="v">' + ids.length + '</div><div class="r">fichas recebidas</div></div>' + ST.map(function(s){ return '<div class="num-c"><div class="v" style="color:' + s.c + '">' + (st[s.id] || 0) + '</div><div class="r">' + s.t + '</div></div>'; }).join("") + '</div>';
    h += '<div class="painel-geral">' + (window.EMPREENDIMENTOS || []).map(function(e){ return '<div class="num-c emp" style="--c:' + corEmp(e) + '"><div class="v">' + (cont[e] || 0) + '</div><div class="r">' + esc(e) + '</div></div>'; }).join("") + '</div>';
    h += '<div class="mapa-geral" id="mapaG"></div>';
  }
  return h + '</div>';
}
function mapaGeral(){
  var div = document.getElementById("mapaG"); if(!div) return; var m = baseMapa(div); if(!m) return; MAPA = m; desenharCamadas(m); var pts = [];
  fichasIds().forEach(function(id){ var l = LD(id); if(!l) return; var f = l.ficha, p = f.r.cab && f.r.cab.ponto; if(!p || p.lat == null) return; pts.push([p.lat, p.lon]);
    window.L.marker([p.lat, p.lon], { icon:alfinete((f.r.cab.cadastro || "?").slice(-3), emps(f).length ? corEmp(emps(f)[0]) : "#8a919b") }).addTo(m).bindTooltip(esc(titulo(f) + " — " + (quem(f) || ""))).on("click", function(){ selecionar(id); }); });
  if(pts.length) m.fitBounds(pts, { padding:[60, 60], maxZoom:15 }); else m.setView([-7.0, -38.2], 7);
}

/* ---- aba Rastreabilidade ---- */
function abaRast(l, p){
  var f = l.ficha, pac = l.pacote || {}, vs = versoes(SEL), k = vs.indexOf(p), ant = k > 0 ? LIDOS[vs[k - 1].id] : null, corte = ant && ant.ficha.exportadaEm;
  var h = '<section class="sec"><h3>Pacote recebido</h3><div class="rs">' +
    [["Arquivo recebido", p.nomeArquivo + " (" + mb(p.tamanho) + ")"], ["SHA-256 do .zip", p.id], ["Recebido", dataBR(p.recebidoEm) + (p.recebidoPor ? " · " + p.recebidoPor : "") + " · máquina " + p.maquina],
     ["Formato", (pac.formato || "?") + " v" + (pac.versao || "?")], ["Criado no celular", dataBR(pac.criadoEm)], ["Aplicativo · aparelho", (f.versaoApp || "?") + " · " + (f.aparelho || "?")], ["Id da ficha", f.id]]
    .map(function(x){ return '<div class="k">' + esc(x[0]) + '</div><div class="v mono">' + esc(x[1]) + '</div>'; }).join("") + '</div></section>';
  h += '<section class="sec"><h3>Arquivos do pacote <span class="pt">conferidos pelo SHA-256 gravado no celular</span></h3><table class="t"><tr><th></th><th>Arquivo</th><th>Tamanho</th><th>SHA-256</th></tr>' +
    (pac.arquivos || []).map(function(a){ return '<tr><td class="ok-i">✓</td><td class="mono">' + esc(a.nome) + '</td><td>' + mb(a.tamanho) + '</td><td class="mono">' + esc(a.sha256.slice(0, 32)) + '…</td></tr>'; }).join("") + '</table></section>';
  if(vs.length > 1) h += '<section class="sec"><h3>Envios desta ficha</h3><table class="t"><tr><th>Rev.</th><th>Exportada</th><th>Recebida</th><th>Arquivo</th><th>SHA-256</th></tr>' + vs.map(function(v){ return '<tr' + (v.id === p.id ? ' class="novo"' : "") + '><td>' + v.revisao + '</td><td>' + esc(dataBR(v.exportadaEm)) + '</td><td>' + esc(dataBR(v.recebidoEm)) + (v.recebidoPor ? " · " + esc(v.recebidoPor) : "") + '</td><td>' + esc(v.nomeArquivo) + '</td><td class="mono">' + v.id.slice(0, 12) + '</td></tr>'; }).join("") + '</table></section>';
  var c = CONF[SEL];
  if(c && c.log.length) h += '<section class="sec"><h3>Registro da conferência <span class="pt">só cresce</span></h3><table class="t"><tr><th>Quando</th><th>Situação</th><th>Quem · máquina</th><th>Nota</th></tr>' + c.log.slice().reverse().map(function(x){ var s = ST.filter(function(y){ return y.id === x.para; })[0]; return '<tr><td>' + esc(dataBR(x.em)) + '</td><td>' + esc((x.de ? (ST.filter(function(y){ return y.id === x.de; })[0] || {}).t + " → " : "") + (s ? s.t : x.para)) + '</td><td>' + esc((x.conferente || "—") + " · " + x.maquina) + '</td><td>' + esc(x.nota) + '</td></tr>'; }).join("") + '</table></section>';
  var hist = (f.historico || []).slice().reverse();
  h += '<section class="sec"><h3>Histórico de alterações no celular <span class="pt">' + hist.length + ' registro(s)' + (corte ? " · em azul: desde o envio anterior" : "") + '</span></h3><div style="max-height:420px;overflow:auto"><table class="t"><tr><th>Quando</th><th>Campo</th><th>Antes</th><th>Depois</th></tr>' +
    hist.map(function(x){ var fmt = function(v){ return v == null ? "—" : typeof v === "object" ? JSON.stringify(v).slice(0, 120) : String(v).slice(0, 120); };
      return '<tr' + (corte && x.em > corte ? ' class="novo"' : "") + '><td style="white-space:nowrap">' + esc(dataBR(x.em)) + '</td><td class="mono">' + esc(x.campo) + '</td><td>' + esc(fmt(x.antes)) + '</td><td>' + esc(fmt(x.depois)) + '</td></tr>'; }).join("") + '</table></div></section>';
  return h;
}

/* ---- aba Relatórios e downloads ---- */
var PREVIA = null;
function abaRel(l, p){
  var f = l.ficha, nD = fotosDe(f, "doc_pessoa").length + fotosDe(f, "doc_imovel").length;
  var h = '<div class="rels">' +
    '<div class="rel dest"><b>Relatório de campo</b><p>Documento completo em papel timbrado ENPROL e NEOENERGIA: ficha, mapa com os alfinetes das fotos e relatório fotográfico. Não inclui imagens de documentos pessoais.</p><div class="bts"><button class="bt sec" onclick="previa(\'completo\')">Pré-visualizar</button><button class="bt" onclick="baixarPDF(\'completo\')">↓ PDF</button></div></div>' +
    '<div class="rel"><b>Ficha de campo — pré-cadastro</b><p>Todas as respostas, proprietários, imóvel, resumo das fotos, pendências e rastreabilidade do pacote.</p><div class="bts"><button class="bt sec" onclick="previa(\'ficha\')">Pré-visualizar</button><button class="bt" onclick="baixarPDF(\'ficha\')">↓ PDF</button></div></div>' +
    '<div class="rel"><b>Relatório fotográfico</b><p>' + fotosDe(f, "campo").length + ' foto(s), duas por página, com nº, grupo, observação, data e coordenada.</p><div class="bts"><button class="bt sec" onclick="previa(\'fotos\')">Pré-visualizar</button><button class="bt" onclick="baixarPDF(\'fotos\')">↓ PDF</button></div></div>' +
    '<div class="rel"><b>Documentos digitalizados</b><p>' + nD + ' imagem(ns) de documentos do proprietário e do imóvel, uma por página.</p><div class="bts"><button class="bt sec" onclick="previa(\'docs\')"' + (nD ? "" : " disabled") + '>Pré-visualizar</button><button class="bt" onclick="baixarPDF(\'docs\')"' + (nD ? "" : " disabled") + '>↓ PDF</button></div></div></div>';
  h += '<div class="downs"><button class="bt sec" onclick="baixarFotos(\'campo\')">↓ Fotos (.zip)</button><button class="bt sec" onclick="baixarFotos(\'doc_pessoa\')">↓ Docs do proprietário (.zip)</button><button class="bt sec" onclick="baixarFotos(\'doc_imovel\')">↓ Docs do imóvel (.zip)</button>' +
    '<button class="bt sec" onclick="baixarJSON()">↓ Dados da ficha (JSON)</button><button class="bt sec" onclick="baixarOriginal()">↓ Pacote original (.zip, como chegou)</button></div>';
  h += '<div id="areaPrevia">' + (PREVIA && PREVIA.id === p.id ? '<iframe class="previa" src="' + PREVIA.url + '"></iframe>' : '<div class="solta" style="padding:40px"><b>Pré-visualização</b>Escolha um relatório acima.</div>') + '</div>';
  return h;
}
async function gerar(tipo){ var l = LD(SEL), p = atual(SEL); carregando("Montando o PDF…");
  try{ if(tipo === "completo" || tipo === "fotos"){ if(LENDO || faltaLer(l.ficha).length){ await lerCoordenadas(); carregando("Montando o PDF…"); } } return { blob:await REL[tipo](l, p), nome:arqNome("Cad" + ((l.ficha.r.cab || {}).cadastro || "SN")) + "_" + { completo:"Relatorio_de_campo", ficha:"Ficha_de_campo", fotos:"Relatorio_fotografico", docs:"Documentos" }[tipo] + (l.ficha.revisao ? "_rev" + l.ficha.revisao : "") + ".pdf" }; }
  catch(e){ console.error(e); alert("Não foi possível gerar o PDF: " + e.message + (window.jspdf ? "" : "\n(A biblioteca de PDF precisa de internet.)")); return null; }
  finally{ carregando(null); } }
async function previa(tipo){ var g = await gerar(tipo); if(!g) return; if(PREVIA) URL.revokeObjectURL(PREVIA.url); PREVIA = { id:atual(SEL).id, url:URL.createObjectURL(g.blob) };
  var a = document.getElementById("areaPrevia"); if(a) a.innerHTML = '<iframe class="previa" src="' + PREVIA.url + '"></iframe>'; }
async function baixarPDF(tipo){ var g = await gerar(tipo); if(g) baixar(g.blob, g.nome); }
function baixarJSON(){ var l = LD(SEL); baixar(new Blob([JSON.stringify({ ficha:l.fichaOriginal, origem:l.origem, pacote:l.pacote }, null, 1)], { type:"application/json" }), arqNome("Cad" + ((l.ficha.r.cab || {}).cadastro || "SN")) + "_dados.json"); }
function baixarOriginal(){ var p = atual(SEL); baixar(p.zip, p.nomeArquivo); }

/* ---- planilha geral (uma linha por ficha, versão mais nova) ---- */
function baixarPlanilha(){
  var ids = fichasIds(); if(!ids.length){ toast("Nenhuma ficha recebida"); return; }
  var ls = [["cadastro","empreendimentos","uf","municipio","data_vistoria","latitude","longitude","utm","ocupacao","complexidade","proprietarios","imovel","matricula","car","sigef","fotos","documentos","pendencias","revisao","situacao","tecnico","exportada_em","recebida_em","sha256_pacote"]];
  ids.forEach(function(id){ var l = LD(id), p = atual(id); if(!l) return; var f = l.ficha, r = f.r, c = r.cab || {}, pt = c.ponto || {};
    ls.push([c.cadastro || "", emps(f).join(" | "), c.uf || "", c.municipio || "", c.data || "", pt.lat != null ? pt.lat : "", pt.lon != null ? pt.lon : "", utmTxt(pt), (r.ident || {}).ocupacao || "", (r.complex || {}).nivel || "",
      pessoas(f).map(function(x){ return x.nome; }).join(" | "), (r.imovel || {}).denominacao || "", (r.imovel || {}).matricula || "", [(r.imovel || {}).car_tem, (r.imovel || {}).car_obs].filter(Boolean).join(" · "), [(r.imovel || {}).sigef_tem, (r.imovel || {}).sigef_obs].filter(Boolean).join(" · "), fotosDe(f, "campo").length, fotosDe(f, "doc_pessoa").length + fotosDe(f, "doc_imovel").length,
      pendencias(f).length, f.revisao || 0, stDe(id).t, (r.fim || {}).tecnico || "", f.exportadaEm || "", p.recebidoEm, p.id]); });
  baixar(new Blob(["﻿" + csv(ls)], { type:"text/csv;charset=utf-8" }), "NEO_Campo_recebidas_" + new Date().toISOString().slice(0, 10) + ".csv");
}

/* ---- exemplos fictícios ---- */
async function carregarExemplo(){
  carregando("Criando fichas fictícias…");
  try{ var zs = await EXEMPLO.pacotes(), ult = null; for(var i = 0; i < zs.length; i++){ var r = await receber(zs[i].blob, zs[i].nome, { exemplo:true }); ult = r.fichaId; } SEL = ult; ABA = "ficha"; }
  catch(e){ console.error(e); alert("Erro no exemplo: " + e.message); }
  carregando(null); desenharTudo(); toast("Exemplo fictício carregado — dados inventados, só para ver a página");
}
async function tirarExemplos(){
  if(!confirm("Tirar deste navegador todas as fichas de EXEMPLO fictício? (As fichas reais não são tocadas.)")) return;
  var ex = PACOTES.filter(function(p){ return p.exemplo; }), ids = {};
  for(var i = 0; i < ex.length; i++){ await dbTirar("pacotes", ex[i].id); ids[ex[i].fichaId] = 1; delete LIDOS[ex[i].id]; }
  PACOTES = PACOTES.filter(function(p){ return !p.exemplo; });
  for(var k in ids) if(!PACOTES.some(function(p){ return p.fichaId === k; })){ await dbTirar("conferencia", k); delete CONF[k]; }
  SEL = null; desenharTudo(); toast("Exemplos retirados");
}

/* ---------- arrastar e soltar ---------- */
["dragenter","dragover"].forEach(function(t){ document.addEventListener(t, function(e){ if(e.dataTransfer && Array.from(e.dataTransfer.types || []).indexOf("Files") >= 0){ e.preventDefault(); document.body.classList.add("arrastando"); } }); });
document.addEventListener("dragleave", function(e){ if(!e.relatedTarget) document.body.classList.remove("arrastando"); });
document.addEventListener("drop", function(e){ e.preventDefault(); document.body.classList.remove("arrastando"); if(e.dataTransfer && e.dataTransfer.files.length) importarArquivos(e.dataTransfer.files); });

/* ---------- início ---------- */
(async function(){
  var ic = document.getElementById("inConferente"); ic.value = localStorage.getItem("neo-esc-conferente") || ""; ic.onchange = function(){ localStorage.setItem("neo-esc-conferente", ic.value.trim()); };
  try{ DB = await abrirDB(); PACOTES = await dbTudo("pacotes"); (await dbTudo("conferencia")).forEach(function(c){ CONF[c.fichaId] = c; }); (await dbTudo("coordenadas")).forEach(function(c){ COORD[c.hash] = c; }); await iniciarCamadas(); }
  catch(e){ alert("Este navegador não deixou guardar dados (IndexedDB): " + e.message); }
  if(PACOTES.length) carregando("Conferindo " + PACOTES.length + " pacote(s) guardado(s)…");
  var ruins = [];
  for(var i = 0; i < PACOTES.length; i++){ try{ await lerPacote(PACOTES[i]); }catch(e){ ruins.push(PACOTES[i].nomeArquivo + ": " + e.message); } }
  PACOTES = PACOTES.filter(function(p){ return LIDOS[p.id]; });
  carregando(null); desenharTudo();
  if(ruins.length) alert("Pacote guardado que não passou na conferência (fica de fora):\n" + ruins.join("\n"));
})();
