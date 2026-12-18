/* Ficha de Campo NEOENERGIA: guarda os arquivos do app para abrir SEM internet.
   Rede primeiro (pega versão nova quando há sinal), cache como reserva. Os dados da ficha ficam no IndexedDB, não aqui. */
var CACHE = "neo-campo-v11";
var ARQS = ["./", "index.html", "formulario.js", "pacote.js", "municipios.js", "malhas/BR.json", "manifest.webmanifest", "icone.svg", "logo-enprol.jpg", "mapa.html", "projeto/neo-projeto.json"];
self.addEventListener("install", function(e){ self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(function(c){ return Promise.all(ARQS.map(function(u){ return c.add(new Request(u, { cache:"reload" })).catch(function(){}); })); })); });
self.addEventListener("activate", function(e){ e.waitUntil(caches.keys().then(function(ks){ return Promise.all(ks.map(function(k){ return k === CACHE ? null : caches.delete(k); })); }).then(function(){ return self.clients.claim(); })); });
self.addEventListener("fetch", function(e){
  if(e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(function(r){ if(r && r.ok){ var c = r.clone(); caches.open(CACHE).then(function(k){ k.put(e.request, c); }); } return r; })
    .catch(function(){ return caches.match(e.request).then(function(r){ return r || caches.match("index.html"); }); }));
});
