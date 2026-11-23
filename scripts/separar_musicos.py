"""
Paso 2: separa el texto libre de la columna «Músicos» en (persona, rol, invitado).
Se importa desde construir_datos.py; ejecutarlo solo lista los nombres encontrados.
"""
import re, json, unicodedata
FIX_STR = {  # correcciones puntuales de texto antes de parsear
  "Hernán Fredes (batería": "Hernán Fredes (batería)",
  "(guitarra y– voz)": "(guitarra y voz)",
  "(bacteria)": "(batería)",
  "David Di Palma: (guitarra)": "David Di Palma (guitarra)",
  "Luis María(bajo)": "Luis María (bajo)",
  "Alejandro y Martín Tamiozzo": "Alejandro Tamiozzo - Martín Tamiozzo",
  "Nicolás Gomez – Voz Lucio Di Santo – Guitarra Emmanuel Francisca – Bajo Federico Luján – Batería":
     "Nicolás Gomez (voz) - Lucio Di Santo (guitarra) - Emmanuel Francisca (bajo) - Federico Luján (batería)",
  "Bateristas rotativos, entre ellos Darío Busso, Miguel Lunardi (más tarde conocido como Miguel “Conejito” Alejandro) y Carlos “Furche” Anselmi, Alcides Cañada":
     "Darío Busso (batería rotativa) - Miguel Lunardi (batería rotativa) - Carlos “Furche” Anselmi (batería rotativa) - Alcides Cañada (batería rotativa)",
  "Bateristas rotativos, entre ellos Darío Busso, Miguel Lunardi (más tarde conocido como Miguel “Conejito” Alejandro) y Carlos “Furche” Anselmi.":
     "Darío Busso (batería rotativa) - Miguel Lunardi (batería rotativa) - Carlos “Furche” Anselmi (batería rotativa)",
  "Fernando Cassini Fabián Staffolani": "Fernando Cassini - Fabián Staffolani",
  "Antonio \"Pichi\" Pérez - (primera guitarra)": "Antonio \"Pichi\" Pérez (primera guitarra)",
  # archivo 2006-2026
  "Daniel (Maglu) Rosa en guitarra y voz - Germán (Gringo) Lescano (batería) - Claudio (Koki) Rosa (bajo)":
     "Daniel “Maglu” Rosa (guitarra y voz) - Germán “Gringo” Lescano (batería) - Claudio “Koki” Rosa (bajo)",
  "Juanma Landa en voz": "Juanma Landa (voz)",
  "Juan Rayson Franco Ricciardi Matias Ponce de León Juan Ribolsi Luciano Gentile":
     "Juan Rayson - Franco Ricciardi - Matias Ponce de León - Juan Ribolsi - Luciano Gentile",
  "“Pecho” y “Pop Korn (plomos)": "“Pecho” y “Pop Korn” (plomos)",
  "Chichón Facu Peluquero": "Facu “Chichón” Peluquero",
}
GUEST = re.compile(r'(m[úu]sicos? invitados?:?|invitad[oa]s?( especial)?:?)', re.I)

def split_people(s):
    """Devuelve lista de (nombre, rol, invitado)."""
    for a,b in FIX_STR.items(): s=s.replace(a,b)
    s=s.replace("–","-").replace("\u00a0"," ")
    out=[]
    guest=False
    # tokens: texto fuera de paréntesis y roles entre paréntesis
    parts=re.split(r'(\([^)]*\))', s)
    pending=[]   # nombres que comparten el próximo rol
    for part in parts:
        if part.startswith("("):
            role=part[1:-1].strip()
            if pending:
                for (n,g) in pending: out.append((n,role,g))
                pending=[]
            continue
        # puede contener marcador de invitados
        segs=GUEST.split(part)
        txt_chunks=[]
        i=0
        while i < len(segs):
            seg=segs[i]
            if seg is None: i+=1; continue
            if GUEST.fullmatch(seg.strip() or "x"):
                # flush pending as no-role, switch guest on
                for (n,g) in pending: out.append((n,None,g))
                pending=[]; guest=True; i+=1; continue
            if seg.strip().lower() in ("especial",):
                i+=1; continue
            # separar por " - " (corte duro) y por "," / " y " (corte blando: comparten rol)
            hard=re.split(r'\s+-\s+|^\s*[-.]\s*|\s*-\s*$', seg)
            for hi,h in enumerate(hard):
                if h is None: continue
                soft=[x.strip(" .,;:-") for x in re.split(r'\s*,\s*|\s+y\s+', h)]
                soft=[x for x in soft if x]
                if not soft: continue
                if hi < len(hard)-1:
                    # este bloque termina en corte duro: sin rol
                    for (n,g) in pending: out.append((n,None,g))
                    pending=[]
                    for x in soft: out.append((x,None,guest))
                else:
                    if hi>0 or not part.strip().startswith((",", " y")):
                        pass
                    # bloque final: si previo era corte duro, pending se vacía
                    if hi>0:
                        for (n,g) in pending: out.append((n,None,g))
                        pending=[]
                    pending += [(x,guest) for x in soft]
            i+=1
    for (n,g) in pending: out.append((n,None,g))
    return out

if __name__=="__main__":
    rows=json.load(open("filas_crudas.json"))
    from collections import Counter
    c=Counter()
    for r in rows:
        for n,role,g in split_people(r["musicos"]): c[n]+=1
    for n,k in sorted(c.items()): print(k, n)
