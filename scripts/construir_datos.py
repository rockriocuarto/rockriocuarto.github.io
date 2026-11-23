"""
Paso 3: construye los JSON del sitio (carpeta data/) a partir de las filas extraídas de las tablas
"Archivo de Bandas del Rock Riocuartense" (filas_crudas.json).
Uso: python3 construir_datos.py.

Pasos:
  1. Normalizar nombres de bandas (variantes de escritura, homónimos).
  2. Separar cada celda de "Músicos" en (persona, rol, invitado).
  3. Unificar personas escritas de distintas maneras (tabla ALIAS).
  4. Agregar por (persona, banda) los años en que aparece -> membresías.
  5. Escribir data/*.json

Cada decisión de limpieza queda documentada en ALIAS, BAND_ALIAS y DUDAS,
para que pueda revisarse y discutirse.
"""
import json, re, unicodedata, collections
import os
AQUI = os.path.dirname(os.path.abspath(__file__))
from separar_musicos import split_people
from contenido import AUTORES, REDES_PROYECTO, FOTOS, EXTRA_BANDAS, BANDAS_TXT, MUSICOS_TXT, HITOS, RELACIONES, ENTREVISTAS, FUENTES, EPOCAS

def key(s):
    s = unicodedata.normalize("NFKD", s)
    s = "".join(c for c in s if not unicodedata.combining(c))
    s = re.sub(r'[“”"«»´`\']', "", s).lower()
    return re.sub(r"\s+", " ", s).strip()

def slug(s):
    s = s.replace("Æ", "Ae").replace("æ", "ae")
    return re.sub(r"[^a-z0-9]+", "-", key(s)).strip("-")

# ---------- 1. Bandas ----------
BAND_ALIAS = {
    '"Brussell"': "Brussell",
    "70 Balcones (Solista)": "70 Balcones",
    "Nights Rockets": "Night Rockets",
    "Victor Rapetti (Solista)": "Víctor Rapetti (solista)",
    "Victor Rapetti": "Víctor Rapetti (solista)",
    "Nights Rocket´s": "Night Rockets",
    "La Cervecera Blues Band": "La Cervecera",
    "Soul Family": "Soul Familyar",
    "Soul Family (Familiar)": "Soul Familyar",
    "UHLE - Unidos Hasta la Eternidad": "UHLE",
    "UHLE (Unidos Hasta La Eternidad)": "UHLE",
    "El Error (Laudanos)": "El Error",
    "Los mucamos cama adentro": "Los Mucamos Cama Adentro",
    "D.G.I. (Diarrea Gastro Intestinal)": "D.G.I.",
    "Trio Nessus": "Trío Nessus",
    "Grupo Berp!": "Berp!",
}
NOMBRE_COMPLETO = {
    "D.G.I.": "Diarrea Gastro Intestinal",
    "UHLE": "Unidos Hasta la Eternidad",
}
def band_name(raw, year):
    n = BAND_ALIAS.get(raw, raw)
    # Homónimos: hay dos bandas distintas llamadas "Apología"
    if n == "Apología":
        n = "Apología (1981)" if year < 1990 else "Apología (1995)"
    return n

# ---------- 2-3. Personas ----------
# canónico -> variantes tal como aparecen en las fuentes
ALIAS = {
    "Víctor “Pocho” Alturria": ["Victor Pocho Alturria"],
    "Antonio “Pichi” Pérez": ["Antonio \"Pichi\" Pérez", "Antonio Pichi Pérez"],
    "Daniel “Tanalo” Aguirre": ["Daniel \"Tanalo\" Aguirre", "Daniel Tanalo Aguirre"],
    "David “Puma” Dávila": ["David Dávila", "Daniel David \"Puma\" Dávila"],
    "Daniel Bruhn": ["Daniel Bruhl"],
    "Ives Corneli": ["Ives Cornelli"],
    "Omar Palacio": ["Omar Palacios"],
    "Bana Pereyra": ["Vana Pereyra"],
    "Ricardo “Betún” Bustamante": ["Ricardo Betún Bustamante", "Betun Bustamante", "R Bustamante"],
    "Iván “Cacho” Palacios": ["Iván Cacho Palacios", "Iván Palacio"],
    "Carlos “Furche” Anselmi": ["Furchi Anselmi"],
    "Osvaldo “Pato” Natera": ["Pato Natera", "Osvaldo Pato Natera"],
    "Claudia Prett": ["Gringa Claudia Prett Saldarriaga"],
    "Carlos “Peti” Radaelli": ["Peti Radaelli"],
    "Germán Ponce": ["German Ponce"],
    "Fernando Cassini": ["Fernando Casini"],
    "Daniel “Chabón” Díaz": ["Daniel Chabón Díaz", "Chabón Díaz", "Chabón Carpito Diaz"],
    "María Angélica “Angie” Cánepa": ["María Angélica Cánepa", "Angie Cánepa", "Angélica Canepa"],
    "Leonardo “Leo” Fagiano": ["Leo Fagiano", "Leonardo Fagiano"],
    "Tomás “Tite” Quiroz": ["Tomás Quiroz", "Tite Quiroz"],
    "Fabián Quiroz": ["Fabian Quiroga", "Fabián Quiróz"],
    "David “Enano” Di Palma": ["David Di Palma", "Enano Di Palma"],
    "Martín “Caverna” Angelino": ["Martin Caverna Angelino", "Martín Angelino"],
    "Walter “Negro” Coria": ["Walter Negro Coria", "Walter Coria"],
    "Claudio “Lagarto” Barbero": ["Claudio Barbero", "Claudio Lagarto Barbero"],
    "Gabriel “Lombriz” Paoloni": ["“Lombriz” Paoloni", "“Lombris” Paoloni"],
    "Hugo “Gula” Nievas": ["Hugo Nievas"],
    "Martín “Machín” Quiroga": ["Martín “Machin” Quiroga", "Martín Quiroga"],
    "Darky Sissali": ["Darky Sisalli"],
    "Diego “Glami” Francia": ["Diego Frencia"],
    "Gustavo “Carucho” Lepori": ["Gustavo Lepori"],
    "Marcos Gaumet": ["Marcos Gaunet"],
    "Federico Gaumet": ["Federico Gaunet"],
    "Facundo Masi": ["Facundo Massi"],
    "Marcelo Rivero": ["Marcelo Ribero"],
    "Ambrosio Canale": ["Ambrosio Canalé", "“Gringo” Ambrosio"],
    "Federico Basso": ["Fede Basso"],
    "Bruno Valetti": ["Bruno Valleti"],
    "César “Pancho” Garay": ["Pancho Garay"],
    "Bruno “Tarufeti” Ponso": ["Bruno Ponso", "Bruno Ponzo"],
    "Darío “Vizcacha” Pérez": ["Darío Pérez"],
    "Dorcas “Flaco” Stoll": ["Dorcas Stoll"],
    "Eduardo “Miflín” Ferreyra": ["Eduardo “Miflin” Ferreyra", "Miflin Ferreyra"],
    "Andrés “Diente” Gallo": ["Andrés Gallo"],
    "Mariano Correa": ["Mariano “Bronce mágico” Correa"],
    "Víctor Rapetti": ["Victor Rapetti"],
    "Leonardo “Leo” Riera": ["Leo Riera", "Leonardo Riera"],
    "Sebastián “Chatrán” Mazzoni": ["Chatrán Mazzoni", "Chatran Mazzoni"],
    "Facundo Eugenio “Chichón”": ["Chichón"],
    "Julián Muzzolon": ["Julian Muzzolon"],
    "Pablo “Pila” Silva": ["Pablo Silva"],
    "Guillermo Yenaropulos": ["Guille Yenaropulos"],
    "Martín Benítez": ["Martín Benitez"],
    "Adrián “Bachi” Gutiérrez": ["Adrian Gutierrez", "Bachi Gutiérrez"],
    "César Girón": ["Cesar Guiron"],
    "Emanuel Retamozo": ["Emanuel Retamozzo", "Emmanuel Retamozo"],
    "Federico Gamba": ["Fede Gamba"],
    "Maximiliano “Maxi” Monge": ["Maximiliano Monge", "Maxi Monge"],
    "Alejandro Tamiozzo": ["Ale Tamiozzo"],
    "Germán Forsberg": ["German Forsberg"],
    "Carlos “Flaco” Fernández": ["Carlos Flaco Fernández"],
    "Eduardo “Papi” Capmany": ["Eduardo Papi Capmany"],
    "Clever “Gringo” Rosa": ["Clever Gringo Rosa"],
    "Juan “Nono” Tealdi": ["Juan Nono Tealdi"],
    "Rubén “Gringo” Arcangeli": ["Ruben Gringo Arcangeli"],
    "Marcelo Gutiérrez": [],
    "Miguel García": [],
    "Darío Aiassa": [],
    "Darío Cuello": [],
    "Sandro López": [],
    "Aníbal Carnicer": [],
    "Marcos Fernández": [],
    "Raúl Sosa": [],
    # archivo 2006-2026
    "Fernando Aguirre": ["Fer Aguirre"],
    "José “Ivy” Ivulich": ["José Ivulich", "José \"Ivi\" Ivulich"],
    "Sancho Otero Pizarro": ["“Sancho” Otero Pizarro", "Sancho Otero"],
    "Santiago Valetti": ["Santi Valetti"],
    "“Orgía” Esmael": ["“Orgia” Esmael", "Orgia Esmael"],
    "Julián Wagner": ["Julian Wagner", "Julian “Hul” Wagner"],
    "Carla Giorgis": ["Carla “Karlota” Giorgis"],
    "“Nene” Magnani": ["Nene Magnani"],
    "“Britty” Domínguez": ["“Britty” Dominguez"],
    "Juan Cruz “Chispiro” Cánepa": ["Chispiro", "Juan Cruz Cánepa “Chispiro”"],
    "Emanuel Fanzini": ["Emmanuel Fanzini"],
    "Diego “Gringo” García": ["Gringo Diego Garcia"],
}
# Unificaciones plausibles pero no confirmadas: se aplican y se señalan en la ficha.
DUDAS = {
    "Ricardo “Betún” Bustamante": "En Trío Nessus y Profecía figura como «R Bustamante»; se asume que es la misma persona.",
    "Iván “Cacho” Palacios": "En Mandrágora (1981) figura como «Iván Palacio»; se asume que es la misma persona.",
    "Fabián Quiroz": "En Genético (1988) aparece como «Fabian Quiroga» y como «Fabián Quiróz»; se unificaron.",
    "Martín “Machín” Quiroga": "En Juanita La Meona figura como «Martín Quiroga» en bajo; se asume que es la misma persona.",
    "Ambrosio Canale": "En D.G.I. (1997) figura como «“Gringo” Ambrosio»; coincide con Marcos Fernández en Sion, por eso se unificaron.",
    "Diego “Glami” Francia": "En Doom Retro Down figura como «Diego Frencia».",
    "César Girón": "En Soul Familyar figura como «Cesar Guiron»; comparte formación con Pinto y Nievas en Sol Latino.",
    "Carlos González": "El nombre aparece en Privé, Privado, Problema de Ojo y Sion; podría tratarse de más de una persona.",
    "Facundo Eugenio “Chichón”": "En Kingston Jam figura sólo como «Chichón»; comparte banda con Wagner y Giorgis, de Dominó.",
}
VAR2CANON = {}
for canon, vs in ALIAS.items():
    VAR2CANON[key(canon)] = canon
    for v in vs:
        VAR2CANON[key(v)] = canon

# Bandas que en realidad son el mismo grupo bajo otro nombre (para "apodos" acotados)
LINAJE = {"Kids Feelings": "Kids Feelings / London", "London": "Kids Feelings / London",
          "Lo Parió": "Lo Parió / La Mahara", "La Mahara": "Lo Parió / La Mahara"}
SCOPED_FIX = {("Kids Feelings / London", "Luis M"): "Luis María"}

def person_name(raw, banda):
    n = re.sub(r"\s+", " ", raw).strip(" .,:;")
    n = n.replace('"', "“", 1).replace('"', "”", 1) if n.count('"') == 2 else n
    canon = VAR2CANON.get(key(n))
    if canon:
        return canon, None
    toks = re.sub(r"[“”\"]", "", n).split()
    if len(toks) == 1 or n.startswith("“") or n in ("Pelado Gustavo", "Juan Manuel “Memo”", "Dos Cruciani"):
        scope = LINAJE.get(banda, banda)
        n2 = SCOPED_FIX.get((scope, n), n)
        return n2, scope          # nombre de pila/apodo: sólo identifica dentro de esa banda
    return n, None

# ---------- roles ----------
ROLE_FAMILY = [
    ("voz", r"voz|voces|cantante|coro|mc"),
    ("guitarra", r"guitarr|viola|violero"),
    ("bajo", r"bajo|bajista"),
    ("batería", r"bater|percusi|congas|timbal"),
    ("teclados", r"teclad|piano|sintetiz|acorde"),
    ("vientos", r"saxo|trompet|tromb|flauta|vientos|armónica|armonica|violín"),
    ("bandejas", r"bandejas"),
]
def families(role):
    if not role: return []
    r = role.lower()
    out = [f for f, rx in ROLE_FAMILY if re.search(rx, r)]
    return out or ["otros"]

# ---------- 4. Agregación ----------
rows = json.load(open(os.path.join(AQUI, "filas_crudas.json")))
# Archivo 2006-2026: información preliminar, todavía en revisión
rows += json.load(open(os.path.join(AQUI, "filas_crudas_2006_2026.json")))
PRELIMINAR_DESDE = 2006
bands = {}
mem = {}
people = {}
for r in rows:
    y = r["anio"]
    bname = band_name(r["banda"], y)
    bid = slug(bname)
    b = bands.setdefault(bid, {"id": bid, "nombre": bname, "anios": set(), "estilos": collections.Counter(),
                                "formaciones": {}, "fuentes": set(), "variantes": set()})
    b["anios"].add(y)
    if r["estilo"]:
        est = re.sub(r"\s*conseguir\s*//\s*\d+|\s*El rock que\s*$", "", r["estilo"]).strip(" ,.")
        # mismo estilo escrito con distinta capitalización ("ska-reggae" / "Ska-reggae") cuenta una vez
        est = est[:1].upper() + est[1:]
        b["estilos"][est] += 1
    if r["banda"] != bname: b["variantes"].add(r["banda"])
    b["fuentes"].add((r["src"], r["page"]))
    musicos = re.sub(r"\s*El rock que\s*$|\s*(256|258|260|262|264|266|268|270|272|274|276|278|280|282|284)?\s*//\s*El rock que supimos\s*", " ", r["musicos"])
    musicos = musicos.replace(" conseguir", "").strip()
    lineup = []
    for raw, role, guest in split_people(musicos):
        if raw.lower().startswith(("en formato", "más tarde")): continue
        name, scope = person_name(raw, r["banda"] if r["banda"] in LINAJE else bname)
        pid = slug(name + ("-" + scope if scope else ""))
        p = people.setdefault(pid, {"id": pid, "nombre": name, "ambito": scope, "variantes": set()})
        if raw.strip() != name: p["variantes"].add(raw.strip())
        role_n = (role or "").strip()
        if "invitad" in role_n.lower():
            guest = True; role_n = re.sub(r"\s*invitad[oa]", "", role_n, flags=re.I)
        if "ocasional" in role_n.lower():
            guest = True
        m = mem.setdefault((pid, bid), {"musico": pid, "banda": bid, "anios": set(), "roles": collections.Counter(), "invitado": True})
        m["anios"].add(y)
        if role_n: m["roles"][role_n.lower()] += 1
        if not guest: m["invitado"] = False
        lineup.append(pid)
    # puede haber más de una fila para la misma banda y año: se suman los integrantes
    previa = b["formaciones"].setdefault(y, [])
    previa += [p for p in lineup if p not in previa]

# ---------- 5. Salida ----------
def runs(years):
    ys = sorted(years); out = []
    for y in ys:
        if out and y == out[-1][1] + 1: out[-1][1] = y
        else: out.append([y, y])
    return out

def decade(y): return (y // 10) * 10

# Medidas de cada foto: el navegador reserva el lugar antes de que cargue
# y la galería de la portada calcula las proporciones de cada fila.
try:
    from PIL import Image
except ImportError:
    Image = None
for fotos in FOTOS.values():
    for f in fotos:
        if Image:
            with Image.open(os.path.join(AQUI, "..", f["archivo"])) as im:
                f["ancho"], f["alto"] = im.size

bandas_out = []
for b in bands.values():
    ys = sorted(b["anios"])
    # formaciones: agrupar años consecutivos con la misma formación
    forms = []
    for y in ys:
        lu = b["formaciones"][y]
        if forms and set(forms[-1]["integrantes"]) == set(lu) and forms[-1]["hasta"] == y - 1:
            forms[-1]["hasta"] = y
        else:
            forms.append({"desde": y, "hasta": y, "integrantes": lu})
    estilos = []
    for e, _ in b["estilos"].most_common():
        if key(e) not in {key(x) for x in estilos}: estilos.append(e)
    txt = BANDAS_TXT.get(b["id"], {})
    bandas_out.append({
        "id": b["id"], "nombre": b["nombre"],
        "nombreCompleto": NOMBRE_COMPLETO.get(b["nombre"]),
        "desde": ys[0], "hasta": ys[-1], "anios": ys, "decada": decade(ys[0]),
        "estilos": estilos,
        "formaciones": forms,
        "descripcion": txt.get("texto"),
        "fotos": sorted(FOTOS.get(b["id"], []), key=lambda f: f["anio"]),
        "variantes": sorted(b["variantes"]),
        "fuentes": [{"libro": s, "pagina": p} for s, p in sorted(b["fuentes"], key=lambda x: (x[0], x[1] or 0))],
        # años desde los que la información es preliminar (archivo 2006-2026), o None
        "preliminarDesde": PRELIMINAR_DESDE if ys[-1] >= PRELIMINAR_DESDE else None,
        "nota": None,
    })

# Bandas que todavía no están en ningún archivo y se agregaron a partir de una foto
for e in EXTRA_BANDAS:
    assert slug(e["nombre"]) == e["id"] and e["id"] not in bands, e["id"]
    ys = sorted(e["anios"])
    bandas_out.append({
        "id": e["id"], "nombre": e["nombre"], "nombreCompleto": None,
        "desde": ys[0], "hasta": ys[-1], "anios": ys, "decada": decade(ys[0]),
        "estilos": e.get("estilos", []), "formaciones": [],
        "descripcion": BANDAS_TXT.get(e["id"], {}).get("texto"),
        "fotos": sorted(FOTOS.get(e["id"], []), key=lambda f: f["anio"]),
        "variantes": [], "fuentes": [],
        "preliminarDesde": ys[0], "nota": e["nota"],
    })
    bands[e["id"]] = None   # para los chequeos de integridad
bandas_out.sort(key=lambda b: (b["desde"], b["nombre"]))

musicos_out = []
for p in people.values():
    ms = [m for m in mem.values() if m["musico"] == p["id"]]
    fams = collections.Counter()
    for m in ms:
        for role, c in m["roles"].items():
            for f in families(role): fams[f] += c
    allyears = sorted(set().union(*[m["anios"] for m in ms]))
    txt = MUSICOS_TXT.get(p["id"], {})
    musicos_out.append({
        "id": p["id"], "nombre": p["nombre"],
        "ambito": p["ambito"],
        "instrumentos": [f for f, _ in fams.most_common()],
        "desde": allyears[0], "hasta": allyears[-1],
        "descripcion": txt.get("texto"),
        "entrevista": ENTREVISTAS.get(p["id"]),
        "nota": DUDAS.get(p["nombre"]),
        "preliminar": allyears[0] >= PRELIMINAR_DESDE,
        "foto": None,
        "variantes": sorted(p["variantes"]),
    })
musicos_out.sort(key=lambda m: key(m["nombre"]))

membresias_out = []
for m in mem.values():
    membresias_out.append({
        "musico": m["musico"], "banda": m["banda"],
        "anios": sorted(m["anios"]), "periodos": runs(m["anios"]),
        # sin roles redundantes: si figura "guitarra" y "guitarra y voz", queda el más completo
        "roles": [r for r, _ in m["roles"].most_common() if not any(r != o and r in o for o in m["roles"])],
        "invitado": m["invitado"],
    })
membresias_out.sort(key=lambda m: (m["banda"], m["musico"]))

# chequeos de integridad
bids = {b["id"] for b in bandas_out}; pids = {p["id"] for p in musicos_out}
for rel in RELACIONES:
    assert rel["de"] in bids and rel["a"] in bids, rel
for pid in ENTREVISTAS: assert pid in pids, pid
for bid in BANDAS_TXT: assert bid in bids, bid
for bid, fotos in FOTOS.items():
    assert bid in bids, bid
    for f in fotos:
        assert os.path.exists(os.path.join(AQUI, "..", f["archivo"])), f["archivo"]
        assert f["archivo"] == f["archivo"].lower(), "GitHub Pages distingue mayúsculas: usar minúsculas"
for pid in MUSICOS_TXT: assert pid in pids, pid
for h in HITOS:
    for b in h.get("bandas", []): assert b in bids, (h, b)

import os
SALIDA = os.path.join(AQUI, "..", "data")
os.makedirs(SALIDA, exist_ok=True)
def dump(name, obj):
    json.dump(obj, open(os.path.join(SALIDA, f"{name}.json"), "w"), ensure_ascii=False, indent=1)
dump("bandas", bandas_out)
dump("musicos", musicos_out)
dump("membresias", membresias_out)
dump("relaciones", RELACIONES)
dump("hitos", HITOS)
dump("fuentes", FUENTES)
dump("epocas", EPOCAS)
for a in AUTORES:
    assert os.path.exists(os.path.join(AQUI, "..", a["foto"])), a["foto"]
dump("autores", {"autores": AUTORES, "proyecto": REDES_PROYECTO})
print(len(bandas_out), "bandas,", len(musicos_out), "músicos,", len(membresias_out), "membresías")
