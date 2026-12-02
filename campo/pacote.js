/* Pacote da Ficha de Campo NEOENERGIA (.zip) — ESCREVER (celular) e LER (sistema do escritório).
   Um arquivo só para os dois lados: o formato não diverge. Funciona no navegador e no Node (testes).

   Conteúdo do pacote:
     pacote.json   — identificação do formato, versão e lista de arquivos com SHA-256 (conferência na importação)
     ficha.json    — respostas, visitas, pessoas, fotos (metadados), histórico
     origem.json   — origem de cada foto (nome original, hash do original, aparelho, quando entrou…)
     fotos/<sha256>.jpg — as fotos (nome = hash do próprio arquivo)

   Por que .zip: um arquivo só (fácil de mandar por WhatsApp/e-mail/cabo), fotos em binário (JSON com base64 fica
   ~33% maior), dá para abrir no Windows para conferir, e cada foto é verificável pelo nome (= hash).
   A escrita usa zip sem compressão (fotos JPEG já são comprimidas); a leitura aceita também zip comprimido
   (deflate), caso alguém descompacte e compacte de novo no computador. */
(function(raiz){
  "use strict";
  var FORMATO = "ENPROL-NEO-Campo-pacote", VERSAO = 1;
  var CRC = (function(){ var t = []; for(var n = 0; n < 256; n++){ var c = n; for(var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  function crc32(u8){ var c = 0xFFFFFFFF; for(var i = 0; i < u8.length; i++) c = CRC[(c ^ u8[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
  function sub(){ return (raiz.crypto && raiz.crypto.subtle) || require("crypto").webcrypto.subtle; }
  async function sha256(u8){ var d = await sub().digest("SHA-256", u8); return Array.from(new Uint8Array(d)).map(function(b){ return b.toString(16).padStart(2, "0"); }).join(""); }
  var enc = new TextEncoder(), dec = new TextDecoder();

  /* ---------- zip (sem compressão) ---------- */
  function zip(arqs){
    var partes = [], central = [], off = 0, d = new Date(), dt = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1), dd = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
    arqs.forEach(function(a){ var nm = enc.encode(a.nome), c = crc32(a.dados), h = new DataView(new ArrayBuffer(30));
      h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(10, dt, true); h.setUint16(12, dd, true); h.setUint32(14, c, true); h.setUint32(18, a.dados.length, true); h.setUint32(22, a.dados.length, true); h.setUint16(26, nm.length, true);
      partes.push(new Uint8Array(h.buffer), nm, a.dados);
      var cd = new DataView(new ArrayBuffer(46)); cd.setUint32(0, 0x02014b50, true); cd.setUint16(4, 20, true); cd.setUint16(6, 20, true); cd.setUint16(8, 0x0800, true); cd.setUint16(12, dt, true); cd.setUint16(14, dd, true); cd.setUint32(16, c, true); cd.setUint32(20, a.dados.length, true); cd.setUint32(24, a.dados.length, true); cd.setUint16(28, nm.length, true); cd.setUint32(42, off, true);
      central.push(new Uint8Array(cd.buffer), nm); off += 30 + nm.length + a.dados.length; });
    var tamC = central.reduce(function(s, x){ return s + x.length; }, 0), fim = new DataView(new ArrayBuffer(22));
    fim.setUint32(0, 0x06054b50, true); fim.setUint16(8, arqs.length, true); fim.setUint16(10, arqs.length, true); fim.setUint32(12, tamC, true); fim.setUint32(16, off, true);
    var tudo = partes.concat(central, [new Uint8Array(fim.buffer)]), n = tudo.reduce(function(s, x){ return s + x.length; }, 0), out = new Uint8Array(n), p = 0;
    tudo.forEach(function(x){ out.set(x, p); p += x.length; }); return out;
  }
  async function inflar(u8){
    if(typeof DecompressionStream === "undefined") throw new Error("este navegador não descompacta zip comprimido; reenvie o pacote original do celular");
    var s = new Blob([u8]).stream().pipeThrough(new DecompressionStream("deflate-raw")); return new Uint8Array(await new Response(s).arrayBuffer());
  }
  async function unzip(u8){
    var v = new DataView(u8.buffer, u8.byteOffset, u8.byteLength), e = -1;
    for(var i = u8.length - 22; i >= Math.max(0, u8.length - 65557); i--){ if(v.getUint32(i, true) === 0x06054b50){ e = i; break; } }
    if(e < 0) throw new Error("não é um arquivo .zip");
    var n = v.getUint16(e + 10, true), p = v.getUint32(e + 16, true), r = {};
    for(var k = 0; k < n; k++){
      if(v.getUint32(p, true) !== 0x02014b50) throw new Error("zip danificado (índice)");
      var met = v.getUint16(p + 10, true), crc = v.getUint32(p + 16, true), tc = v.getUint32(p + 20, true), ln = v.getUint16(p + 28, true), lx = v.getUint16(p + 30, true), lc = v.getUint16(p + 32, true), ol = v.getUint32(p + 42, true);
      var nome = dec.decode(u8.subarray(p + 46, p + 46 + ln)); p += 46 + ln + lx + lc;
      if(nome.endsWith("/")) continue;
      var ini = ol + 30 + v.getUint16(ol + 26, true) + v.getUint16(ol + 28, true), bruto = u8.subarray(ini, ini + tc);
      var dados = met === 0 ? bruto : met === 8 ? await inflar(bruto) : null;
      if(!dados) throw new Error("compressão não suportada em " + nome);
      if(crc32(dados) !== crc) throw new Error("arquivo corrompido dentro do pacote: " + nome);
      r[nome.replace(/^.*?(ficha\.json|origem\.json|pacote\.json|fotos\/.*)$/, "$1")] = dados;   // aceita pasta extra na frente
    }
    return r;
  }

  /* ---------- escrever (celular) ---------- */
  // ficha: objeto da ficha; fotos: [{ hash, dados:Uint8Array }]; origem: array
  async function montar(ficha, fotos, origem){
    var arqs = [{ nome:"ficha.json", dados:enc.encode(JSON.stringify(ficha, null, 1)) }, { nome:"origem.json", dados:enc.encode(JSON.stringify(origem, null, 1)) }];
    fotos.forEach(function(f){ arqs.push({ nome:"fotos/" + f.hash + ".jpg", dados:f.dados }); });
    var lista = [];
    for(var i = 0; i < arqs.length; i++) lista.push({ nome:arqs[i].nome, tamanho:arqs[i].dados.length, sha256:await sha256(arqs[i].dados) });
    var pac = { formato:FORMATO, versao:VERSAO, criadoEm:new Date().toISOString(), fichaId:ficha.id, app:ficha.versaoApp || null, arquivos:lista };
    arqs.unshift({ nome:"pacote.json", dados:enc.encode(JSON.stringify(pac, null, 1)) });
    return zip(arqs);
  }

  /* ---------- ler (escritório) ---------- */
  // devolve { ficha, origem, fotos:{hash:Uint8Array}, avisos:[...] }; erro se o pacote não for confiável
  async function ler(entrada){
    var u8 = entrada instanceof Uint8Array ? entrada : new Uint8Array(entrada instanceof ArrayBuffer ? entrada : await entrada.arrayBuffer());
    var a = await unzip(u8), avisos = [];
    if(!a["ficha.json"]) throw new Error("pacote sem ficha.json — não é uma ficha de campo");
    var ficha = JSON.parse(dec.decode(a["ficha.json"]));
    if(ficha._app !== "ENPROL-NEO-Campo") throw new Error("o arquivo não é uma ficha de campo da NEOENERGIA");
    var origem = a["origem.json"] ? JSON.parse(dec.decode(a["origem.json"])) : (avisos.push("pacote sem origem.json"), []);
    var pac = a["pacote.json"] ? JSON.parse(dec.decode(a["pacote.json"])) : (avisos.push("pacote sem pacote.json (versão antiga)"), null);
    if(pac){
      if(pac.formato !== FORMATO) throw new Error("formato de pacote desconhecido: " + pac.formato);
      if(pac.versao > VERSAO) avisos.push("pacote de versão mais nova (" + pac.versao + ") que este leitor (" + VERSAO + ")");
      for(var i = 0; i < pac.arquivos.length; i++){ var it = pac.arquivos[i], d = a[it.nome];
        if(!d) throw new Error("falta no pacote: " + it.nome);
        if(await sha256(d) !== it.sha256) throw new Error("arquivo alterado depois de exportado: " + it.nome); }
    }
    var fotos = {};
    for(var j = 0; j < (ficha.fotos || []).length; j++){ var h = ficha.fotos[j].hash, fd = a["fotos/" + h + ".jpg"];
      if(!fd){ avisos.push("foto " + (j + 1) + " não veio no pacote"); continue; }
      if(await sha256(fd) !== h) throw new Error("foto " + (j + 1) + " não confere com o hash"); fotos[h] = fd; }
    return { ficha:ficha, origem:origem, fotos:fotos, pacote:pac, avisos:avisos };
  }

  var API = { FORMATO:FORMATO, VERSAO:VERSAO, montar:montar, ler:ler, sha256:sha256, zip:zip, unzip:unzip };
  if(typeof module !== "undefined" && module.exports) module.exports = API; else raiz.PACOTE_CAMPO = API;
})(typeof window !== "undefined" ? window : globalThis);
