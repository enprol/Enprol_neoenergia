# Converte as camadas vigentes do projeto QGIS do contrato para os mapas do escritório (escritorio/mapa.js).
#   py ferramentas/camadas-qgis.py "<pasta>/<projeto>.qgz"
# Só LÊ a pasta do QGIS. A saída traz nome de proprietário e limite de imóvel: vai para _privado/camadas/ (fora do git) e
# nunca pode ser publicada. Rodar de novo quando o projeto mudar: a lista de camadas vem do próprio .qgz (grupos abaixo),
# então a troca de Ver.02 por Ver.03 no QGIS é acompanhada sem mexer aqui. Precisa de: py -m pip install pyshp pyproj
import datetime, hashlib, json, os, re, sys, urllib.parse, xml.etree.ElementTree as ET, zipfile
import shapefile
from pyproj import Transformer

sys.stdout.reconfigure(encoding="utf-8")
# grupo do QGIS -> posição em EMPREENDIMENTOS (campo/formulario.js); -1 = vale para o contrato todo
GRUPOS = {"CAJAZEIRA 230KV": 0, "CAJAZEIRA 69KV": 1, "COREMAS 230KV": 2, "COREMAS 500KV": 3, "CAJAZEIRA SUBST": -1, "COREMAS SUBST": -1}
TIPOS = [("TORRES", "torre", "Point"), ("TRA", "tracado", "Line"), ("IMOVEIS", "imovel", "Polygon"), ("SUBST", "se", "Polygon")]
GEO = Transformer.from_crs("EPSG:31984", "EPSG:4326", always_xy=True)

def abrir(shp):
    base = shp[:-4]
    for cod in ("utf-8", "cp1252"):   # há camadas nas duas codificações; partes passadas uma a uma por causa do ponto em "_Ver.03"
        r = shapefile.Reader(shp=open(base + ".shp", "rb"), shx=open(base + ".shx", "rb"), dbf=open(base + ".dbf", "rb"), encoding=cod)
        try: r.records(); return r
        except UnicodeDecodeError: continue
    raise SystemExit("codificação desconhecida: " + shp)

def ponto(p):
    lon, lat = GEO.transform(p[0], p[1]); return [round(lat, 6), round(lon, 6)]

def aneis(s):
    c = list(s.parts) + [len(s.points)]
    return [[ponto(p) for p in s.points[c[i]:c[i + 1]]] for i in range(len(c) - 1)]

def campo(rec, *nomes):
    for n in nomes:
        v = str(rec.get(n) or "").strip()
        if v and v != "None": return re.sub(r"\s+", " ", v)
    return ""

def main(qgz):
    pasta = os.path.dirname(os.path.abspath(qgz)); z = zipfile.ZipFile(qgz)
    r = ET.fromstring(z.read(next(n for n in z.namelist() if n.endswith(".qgs"))))
    mapa = {m.findtext("id"): m for m in r.iter("maplayer")}; itens = []; fontes = []
    for g in r.find("layer-tree-group").findall("layer-tree-group"):
        emp = GRUPOS.get(g.get("name").upper())
        if emp is None: continue
        for c in g.findall("layer-tree-layer"):
            nome, m = c.get("name"), mapa[c.get("id")]
            tipo = next((t for chave, t, geo in TIPOS if chave in nome.upper() and m.get("geometry") == geo), None)
            if not tipo or not nome.startswith("ENP_"): print("  fora:", nome); continue
            crs = m.findtext("srs/spatialrefsys/authid")
            if crs != "EPSG:31984": raise SystemExit(f"{nome}: sistema {crs}, esperado EPSG:31984")
            shp = os.path.normpath(os.path.join(pasta, urllib.parse.unquote(c.get("source").split("|")[0])))
            leitor, n = abrir(shp), 0
            for sr in leitor.iterShapeRecords():
                if not sr.shape.points: continue
                rec, o = sr.record.as_dict(), {"t": tipo, "e": emp}
                if tipo == "torre": o["r"] = campo(rec, "Torre", "TORRE", "Name", "field_1");   # nas Ver.03 a planilha virou camada sem nome de coluna o["g"] = ponto(sr.shape.points[0])
                else: o["g"] = aneis(sr.shape)
                if tipo == "tracado": o["k"] = "eixo" if "EIXO" in campo(rec, "IDENTIFICA").upper() else "faixa"; o["r"] = campo(rec, "TRECHO")
                if tipo == "imovel": o["r"] = campo(rec, "N_PROP_V.1"); o["p"] = campo(rec, "PROP")
                if tipo == "se": o["r"] = "Acesso à subestação" if "ACESSO" in nome.upper() else "Subestação"
                itens.append(o); n += 1
            fontes.append({"camada": nome, "feicoes": n, "sha256": hashlib.sha256(open(shp, "rb").read()).hexdigest()})
            print(f"  {g.get('name'):<16} {nome:<40} {n}")
    d = {"formato": "ENPROL-NEO-camadas", "geradoEm": datetime.datetime.now().isoformat(timespec="seconds"), "projeto": os.path.basename(qgz),
         "projetoEm": datetime.datetime.fromtimestamp(os.path.getmtime(qgz)).isoformat(timespec="seconds"), "fontes": fontes, "itens": itens}
    saida = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "_privado", "camadas", "NEO_camadas.js")
    os.makedirs(os.path.dirname(saida), exist_ok=True)
    with open(saida, "w", encoding="utf-8", newline="\n") as f: f.write("window.CAMADAS_QGIS = " + json.dumps(d, ensure_ascii=False, separators=(",", ":")) + ";\n")
    print(f"{len(itens)} feições -> {saida} ({os.path.getsize(saida) // 1024} KB). NÃO publicar.")

if len(sys.argv) != 2: raise SystemExit('uso: py ferramentas/camadas-qgis.py "<projeto>.qgz"')
main(sys.argv[1])
