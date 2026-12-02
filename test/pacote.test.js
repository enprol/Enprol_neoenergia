// node --test test/  — ida e volta do pacote da Ficha de Campo (celular → escritório)
const test = require("node:test"), assert = require("node:assert"), zlib = require("node:zlib");
const P = require("../campo/pacote.js");

async function exemplo(){
  const foto = new Uint8Array(5000).map((_, i) => (i * 7) % 256), hash = await P.sha256(foto);
  const ficha = { _app:"ENPROL-NEO-Campo", id:"t1", r:{ cab:{ empreendimento:"LT exemplo", data:"02/12/2026" } }, fotos:[{ hash }], historico:[] };
  return { foto, hash, ficha, zip:await P.montar(ficha, [{ hash, dados:foto }], [{ hash, nomeOriginal:"IMG_1.jpg" }]) };
}

test("ida e volta: o que sai do celular é lido igual no escritório", async () => {
  const e = await exemplo(), r = await P.ler(e.zip);
  assert.deepStrictEqual(r.ficha, e.ficha);
  assert.deepStrictEqual(Array.from(r.fotos[e.hash]), Array.from(e.foto));
  assert.strictEqual(r.origem[0].nomeOriginal, "IMG_1.jpg");
  assert.strictEqual(r.pacote.arquivos.length, 3);
  assert.deepStrictEqual(r.avisos, []);
});

test("foto adulterada é recusada", async () => {
  const e = await exemplo(), z = Uint8Array.from(e.zip), a = await P.unzip(z);
  const arqs = Object.keys(a).map(n => ({ nome:n, dados:n.startsWith("fotos/") ? a[n].map(x => x ^ 1) : a[n] }));
  await assert.rejects(P.ler(P.zip(arqs)), /alterado|não confere/);
});

test("aceita o pacote recompactado no computador (deflate, pasta na frente)", async () => {
  const e = await exemplo(), a = await P.unzip(e.zip);
  // zip com deflate feito à mão (como o Windows faria), dentro de uma pasta
  const enc = new TextEncoder(), crcT = (() => { const t = []; for(let n = 0; n < 256; n++){ let c = n; for(let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  const crc = u => { let c = 0xFFFFFFFF; for(const b of u) c = crcT[(c ^ b) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
  const loc = [], cen = []; let off = 0;
  for(const n of Object.keys(a)){
    const nm = enc.encode("NEO_Campo_x/" + n), d = a[n], cmp = zlib.deflateRawSync(d), h = Buffer.alloc(30), c = Buffer.alloc(46);
    h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(20, 4); h.writeUInt16LE(8, 8); h.writeUInt32LE(crc(d), 14); h.writeUInt32LE(cmp.length, 18); h.writeUInt32LE(d.length, 22); h.writeUInt16LE(nm.length, 26);
    c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(8, 10); c.writeUInt32LE(crc(d), 16); c.writeUInt32LE(cmp.length, 20); c.writeUInt32LE(d.length, 24); c.writeUInt16LE(nm.length, 28); c.writeUInt32LE(off, 42);
    loc.push(h, nm, cmp); cen.push(c, nm); off += 30 + nm.length + cmp.length;
  }
  const cb = Buffer.concat(cen), f = Buffer.alloc(22); f.writeUInt32LE(0x06054b50, 0); f.writeUInt16LE(Object.keys(a).length, 8); f.writeUInt16LE(Object.keys(a).length, 10); f.writeUInt32LE(cb.length, 12); f.writeUInt32LE(off, 16);
  const r = await P.ler(new Uint8Array(Buffer.concat([...loc, cb, f])));
  assert.strictEqual(r.ficha.r.cab.empreendimento, "LT exemplo");
  assert.ok(r.fotos[e.hash]);
});

test("arquivo que não é ficha é recusado com mensagem clara", async () => {
  const z = P.zip([{ nome:"x.txt", dados:new TextEncoder().encode("oi") }]);
  await assert.rejects(P.ler(z), /não é uma ficha de campo/);
});
