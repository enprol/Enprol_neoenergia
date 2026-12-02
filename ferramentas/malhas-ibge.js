// Gera campo/malhas/: limites das UFs (BR.json) e dos municípios de cada UF (<UF>.json), do IBGE, para o celular
// achar UF e município a partir da coordenada do GPS, sem internet.
// Uso: node ferramentas/malhas-ibge.js            (todas as UFs)
//      node ferramentas/malhas-ibge.js PB CE      (só essas)
// Formato de saída (compacto): { fonte, baixadoEm, itens:[{ c:"código IBGE", n:"nome", uf?, b:[oeste,sul,leste,norte], p:[ [ [lon,lat],… ] (anel externo), … ] }] }
const fs = require("fs"), path = require("path");
const OUT = path.join(__dirname, "..", "campo", "malhas");
const API = "https://servicodados.ibge.gov.br/api";
const UFS = ["AC","AL","AM","AP","BA","CE","DF","ES","GO","MA","MG","MS","MT","PA","PB","PE","PI","PR","RJ","RN","RO","RR","RS","SC","SE","SP","TO"];
const r4 = x => Math.round(x * 1e4) / 1e4;   // ~11 m: sobra para dizer em que município o ponto está

async function json(u){ for(let i = 0; i < 4; i++){ try{ const r = await fetch(u); if(r.ok) return await r.json(); }catch(e){} await new Promise(s => setTimeout(s, 1500)); } throw new Error("falhou: " + u); }
function poligonos(g){ const ps = g.type === "Polygon" ? [g.coordinates] : g.coordinates; return ps.map(p => p[0].map(c => [r4(c[0]), r4(c[1])])); }
function caixa(ps){ let b = [180, 90, -180, -90]; ps.forEach(p => p.forEach(c => { b[0] = Math.min(b[0], c[0]); b[1] = Math.min(b[1], c[1]); b[2] = Math.max(b[2], c[0]); b[3] = Math.max(b[3], c[1]); })); return b; }
function grava(nome, itens){ const o = { fonte:"IBGE — API de malhas v3 (qualidade intermediária) e localidades", baixadoEm:new Date().toISOString().slice(0, 10), itens };
  fs.writeFileSync(path.join(OUT, nome), JSON.stringify(o)); return fs.statSync(path.join(OUT, nome)).size; }

(async () => {
  fs.mkdirSync(OUT, { recursive:true });
  const pedidas = process.argv.slice(2).map(s => s.toUpperCase());
  const estados = await json(API + "/v1/localidades/estados");
  const sigla = {}; estados.forEach(e => { sigla[e.id] = e.sigla; });
  const br = await json(API + "/v3/malhas/paises/BR?formato=application/vnd.geo+json&intrarregiao=UF&qualidade=intermediaria");
  const tamBR = grava("BR.json", br.features.map(f => { const p = poligonos(f.geometry); return { c:f.properties.codarea, n:sigla[f.properties.codarea], b:caixa(p), p }; }));
  console.log("BR.json", (tamBR / 1024).toFixed(0), "KB");
  for(const uf of (pedidas.length ? pedidas : UFS)){
    const nomes = {}; (await json(API + "/v1/localidades/estados/" + uf + "/municipios")).forEach(m => { nomes[m.id] = m.nome; });
    const m = await json(API + "/v3/malhas/estados/" + uf + "?formato=application/vnd.geo+json&intrarregiao=municipio&qualidade=intermediaria");
    const tam = grava(uf + ".json", m.features.map(f => { const p = poligonos(f.geometry); return { c:f.properties.codarea, n:nomes[f.properties.codarea] || f.properties.codarea, b:caixa(p), p }; }));
    console.log(uf + ".json", m.features.length, "municípios", (tam / 1024).toFixed(0), "KB");
  }
})().catch(e => { console.error(e.message); process.exit(1); });
