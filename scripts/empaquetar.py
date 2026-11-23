"""
Opcional: genera un único archivo HTML con el CSS, el JavaScript y los datos
incluidos, para compartir el sitio como un solo archivo o abrirlo sin servidor.
Las imágenes de img/ se incluyen como data URI. Las librerías (Cytoscape) y las
fuentes siguen cargándose desde internet.

Uso: python3 empaquetar.py  ->  dist/rock-rio-cuarto.html
"""
import base64, json, mimetypes, os, re

AQUI = os.path.dirname(os.path.abspath(__file__))
RAIZ = os.path.join(AQUI, "..")

html = open(os.path.join(RAIZ, "index.html"), encoding="utf-8").read()

def data_uri(ruta):
    """Convierte img/... en data:image/...;base64,... para no depender de archivos sueltos."""
    fp = os.path.join(RAIZ, ruta)
    tipo = mimetypes.guess_type(fp)[0] or "image/jpeg"
    return f"data:{tipo};base64," + base64.b64encode(open(fp, "rb").read()).decode()

def incrustar_imagenes(valor):
    if isinstance(valor, dict): return {k: incrustar_imagenes(v) for k, v in valor.items()}
    if isinstance(valor, list): return [incrustar_imagenes(v) for v in valor]
    if isinstance(valor, str) and valor.startswith("img/"): return data_uri(valor)
    return valor

# 0. Imágenes referenciadas en el HTML
html = re.sub(r'src="(img/[^"]+)"', lambda m: f'src="{data_uri(m.group(1))}"', html)

# 1. CSS en línea
def css(m):
    return "<style>\n" + open(os.path.join(RAIZ, m.group(1)), encoding="utf-8").read() + "\n</style>"
html = re.sub(r'<link rel="stylesheet" href="(css/[^"]+)">', css, html)

# 2. Datos como objeto global (datos.js los usa si existen)
datos = {}
for f in sorted(os.listdir(os.path.join(RAIZ, "data"))):
    if f.endswith(".json"):
        datos[f[:-5]] = incrustar_imagenes(json.load(open(os.path.join(RAIZ, "data", f), encoding="utf-8")))
script_datos = "<script>window.RR_DATOS = " + json.dumps(datos, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/") + ";</script>"

# 3. JS propio en línea (las librerías externas quedan como están)
def js(m):
    codigo = open(os.path.join(RAIZ, m.group(1)), encoding="utf-8").read()
    return "<script>\n" + codigo.replace("</script", "<\\/script") + "\n</script>"
primera = True
def js_con_datos(m):
    global primera
    salida = js(m)
    if primera:
        primera = False
        return script_datos + "\n  " + salida
    return salida
html = re.sub(r'<script src="(js/[^"]+)"></script>', js_con_datos, html)

os.makedirs(os.path.join(RAIZ, "dist"), exist_ok=True)
destino = os.path.join(RAIZ, "dist", "rock-rio-cuarto.html")
open(destino, "w", encoding="utf-8").write(html)
print("Listo:", os.path.relpath(destino, RAIZ), f"({len(html) // 1024} KB)")
