"""
Paso 1b: extrae la tabla del «Archivo provisorio de bandas del rock riocuartense
(2006-2026)», que llegó como documento de Word. A diferencia de los PDF, acá la
tabla ya viene estructurada: se lee fila por fila con python-docx.
Salida: filas_crudas_2006_2026.json, con el mismo formato que filas_crudas.json.
Uso: pip install python-docx && python3 extraer_archivo_docx.py
"""
import json, os, re
from docx import Document

AQUI = os.path.dirname(os.path.abspath(__file__))
FUENTE = os.path.join(AQUI, "fuentes", "archivo-2006-2026.docx")

filas = []
for tabla in Document(FUENTE).tables:
    for fila in tabla.rows:
        celdas = [re.sub(r"\s+", " ", c.text).strip() for c in fila.cells]
        if len(celdas) < 4 or celdas[0] == "Banda":
            continue
        banda, musicos, anio, estilo = celdas[:4]
        if not re.fullmatch(r"(19|20)\d\d", anio):
            # filas sin año: en este archivo son repeticiones de otra fila del mismo bloque
            print("Fila sin año, se omite:", banda)
            continue
        filas.append({"src": "archivo3", "page": None, "banda": banda, "musicos": musicos,
                      "anio": int(anio), "estilo": estilo})

json.dump(filas, open(os.path.join(AQUI, "filas_crudas_2006_2026.json"), "w"), ensure_ascii=False, indent=1)
print(len(filas), "filas")
