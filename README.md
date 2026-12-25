# Rock de Río Cuarto (1965–2026)

**Sitio:** https://rockriocuarto.github.io/

Mapa interactivo de las bandas de rock de Río Cuarto: quién tocó con quién, cuándo, y cómo se conecta toda la escena a lo largo de seis décadas.

El sitio se construye en el marco de un proyecto de extensión del Departamento de Computación (FCEFQyN, Universidad Nacional de Río Cuarto). Contacto: rockrioiv@dc.exa.unrc.edu.ar.

Es el **proyecto de referencia** para el trabajo práctico de la materia: muestra una forma de resolverlo de punta a punta, desde los datos crudos hasta el sitio publicado. No es la única forma, y se puede mejorar.

## Qué tiene el sitio

| Vista | Qué muestra | Conceptos que trabaja |
|---|---|---|
| **Inicio** | Portada con la tapa del libro, cifras de la red y las fotos de bandas. | Componentes conexas (la cifra de la red principal) |
| **Bandas** | Grafo de bandas unidas por músicos en común. Barra de tiempo para ver la escena año por año. | Proyección de un grafo bipartito, filtros temporales |
| **Músicos** | Grafo bipartito músico–banda. | Grafos bipartitos, grado de un nodo |
| **Trayectorias** | Líneas de tiempo de músicos y de bandas, con hitos. | Intervalos, asignación de carriles, SVG |
| **Caminos** | Grados de separación entre dos músicos, puentes de la red, bandas aisladas. | BFS, componentes conexas, centralidad de intermediación (Brandes), diámetro |
| **Épocas** | Relato por décadas y hitos. | Agregación de datos por período |
| **Fichas** | Cada banda y cada músico tiene su ficha con formaciones, recorrido y fuentes. | Navegación por `#hash`, enlaces entre entidades |

## Verlo en tu computadora

El sitio lee archivos JSON, y los navegadores no lo permiten si se abre `index.html` con doble clic. Hay que levantar un servidor local:

```bash
git clone https://github.com/rockriocuarto/rockriocuarto.github.io.git
cd rockriocuarto.github.io
python3 -m http.server
# abrir http://localhost:8000
```

## Publicarlo en GitHub Pages

1. Crear un repositorio y subir el contenido de esta carpeta.
2. En **Settings → Pages**, elegir la rama `main` y la carpeta `/ (root)`.
3. En un par de minutos queda en `https://<usuario>.github.io/<repositorio>/`. Si el repositorio se llama `<usuario>.github.io`, como este, queda directamente en `https://<usuario>.github.io/`.

El archivo vacío `.nojekyll` le indica a GitHub que sirva los archivos tal cual.

## Estructura

```
index.html              una sola página; las vistas se cambian con #hash
css/estilos.css         todo el estilo (tema claro y oscuro)
js/
  util.js               ayudas: crear elementos, colores, afiche generativo
  datos.js              carga los JSON y arma índices
  grafos.js             algoritmos de grafos escritos a mano
  grafo-base.js         configuración común de Cytoscape
  ficha.js              panel de banda y de músico
  vista-*.js            una vista por archivo
  app.js                arranque, navegación, barra de tiempo, buscador
data/                   los datos (ver abajo)
img/portada            tapa del libro (portada del sitio)
img/bandas, img/musicos fotos en JPEG
scripts/                cómo se generaron los datos
```

No hay paso de compilación: son scripts clásicos que comparten el objeto global `RR`. La única dependencia externa es [Cytoscape.js](https://js.cytoscape.org/) con la distribución [fCoSE](https://github.com/iVis-at-Bilkent/cytoscape.js-fcose), cargadas desde jsDelivr con versión fija.

## Modelo de datos

Tres archivos son la fuente de verdad. Todo lo demás se deriva.

**`data/bandas.json`**
```json
{
  "id": "dossier",
  "nombre": "Dossier",
  "desde": 1983, "hasta": 1997,
  "anios": [1983, 1984, 1985, 1986, 1991, "..."],
  "estilos": ["Heavy Metal", "Heavy Rock"],
  "formaciones": [{ "desde": 1983, "hasta": 1983, "integrantes": ["fernando-cassini", "..."] }],
  "descripcion": "Antes se llamaron King Devil y Neurosis...",
  "fotos": [],
  "fuentes": [{ "libro": "libro1", "pagina": 208 }]
}
```

**`data/musicos.json`**
```json
{
  "id": "mariano-villegas",
  "nombre": "Mariano Villegas",
  "ambito": null,
  "instrumentos": ["guitarra", "voz", "bajo"],
  "desde": 1984, "hasta": 2005,
  "descripcion": "...",
  "entrevista": null,
  "nota": null,
  "foto": null
}
```
`ambito` se completa cuando la persona figura sólo con nombre de pila o apodo (por ejemplo «Diego» en Causa de Acción): así no se confunde con otros «Diego». `nota` explica unificaciones dudosas.

**`data/membresias.json`** — la relación entre ambos:
```json
{ "musico": "mariano-villegas", "banda": "el-error", "anios": [1993, 1994, 2003],
  "periodos": [[1993, 1994], [2003, 2003]], "roles": ["guitarra"], "invitado": false }
```

Cada banda tiene una lista `fotos` (vacía si no hay ninguna):
```json
"fotos": [
  { "archivo": "img/bandas/goma-de-mascar-1971.jpg", "anio": 1971, "pie": "En Salta, 1971." },
  { "archivo": "img/bandas/goma-de-mascar-1973.jpg", "anio": 1973, "pie": "Parque Sarmiento, 1973." }
]
```
Campos opcionales: `alt` (descripción para lectores de pantalla, por ejemplo en un afiche) y `credito`. Las fotos se declaran en `scripts/contenido.py` (diccionario `FOTOS`); `construir_datos.py` verifica que cada archivo exista y que el nombre esté en minúsculas, porque GitHub Pages distingue mayúsculas.

Además: `autores.json` (autores de los libros, con foto, correo y redes, y las redes del proyecto), `relaciones.json` (cambios de nombre y continuidades entre bandas), `hitos.json`, `epocas.json` y `fuentes.json`.

## De dónde salen los datos

Los anexos «Archivo de bandas del rock riocuartense» de los libros de **Fernando Aguirre y Darío Bartoccioni**:

- *Así éramos, así somos… así seremos. Testimonios y memorias del rock en Río Cuarto (1964-1989)*. Ediciones del Puente, 2025.
- *El rock que supimos conseguir* (segunda parte), versión de trabajo, 2026.
- *Archivo provisorio de bandas del rock riocuartense (2006-2026)*, documento de trabajo. **Información preliminar**: las bandas y años posteriores a 2005 se marcan como tales en el sitio (campo `preliminarDesde`).

Los textos de las fichas son resúmenes propios de las entrevistas de esos libros, no citas. Los PDF y el documento de Word no se incluyen en el repositorio; quien los tenga puede ponerlos en `scripts/fuentes/` para regenerar los datos.

### El proceso (`scripts/`)

```
PDF  ──extraer_tablas.py────────▶ filas_crudas.json ───────────┐
DOCX ──extraer_archivo_docx.py──▶ filas_crudas_2006_2026.json ──┴─construir_datos.py──▶ data/*.json
                                                                     ▲
                                          separar_musicos.py ────────┘   contenido.py (textos, fotos, hitos)
```

1. **`extraer_tablas.py`** lee cada palabra del PDF con su posición y reconstruye la tabla: una fila empieza donde aparece un año. (Requiere `pip install pdfplumber` y los PDF en `scripts/fuentes/`.)
   **`extraer_archivo_docx.py`** hace lo mismo con el archivo 2006-2026, que llegó como tabla de Word (requiere `pip install python-docx`). Es un buen ejemplo para comparar: con datos ya estructurados, la extracción es trivial.
2. **`separar_musicos.py`** convierte «Arnaldo Buffarini, Guillermo Martinelli y Ricardo Vieyra (bajo) - Marcelo Terzo (batería)» en cuatro personas con su rol.
3. **`construir_datos.py`** unifica variantes de nombres (tabla `ALIAS`), separa homónimos (dos bandas «Apología»), agrupa años y escribe `data/`. Tiene chequeos de integridad al final.
4. **`empaquetar.py`** (opcional) arma un único HTML con todo adentro, imágenes incluidas, en `dist/`.

Como los archivos `filas_crudas*.json` sí están incluidos, los pasos 2 y 3 se pueden repetir sin los PDF:

```bash
cd scripts
python3 construir_datos.py
```

## Ideas para seguir (desafíos)

Ordenadas de menor a mayor dificultad:

1. **Fotos.** Ya hay 21 fotos de 20 bandas. Conseguir más con permiso, optimizarlas (JPEG, menos de 200 KB, unos 960 px de ancho; se evita WebP porque Safari en Mac viejas no lo muestra) y sumarlas a `FOTOS`. Aparecen solas en la ficha y en la portada.
2. **Filtro por estilo.** Agregar a la vista Bandas un selector que atenúe todo lo que no sea, por ejemplo, punk o heavy.
3. **Lugares.** Los testimonios nombran el Viejo Mercado, el Cine Roca, La Rosada, el Teatro Municipal… Armar `lugares.json` y un mapa con [Leaflet](https://leafletjs.com/).
4. **Validación.** Escribir un JSON Schema para los tres archivos principales y un *workflow* de GitHub Actions que lo verifique en cada *pull request*.
5. **Camino ponderado.** Hoy todos los pasos valen lo mismo. ¿Y si compartir diez años en una banda acercara más que compartir uno? Implementar Dijkstra con ese peso.
6. **Comunidades.** Aplicar un algoritmo de detección de comunidades (Louvain, propagación de etiquetas) y ver si las «escenas» que encuentra coinciden con los estilos.
7. **El hueco de 1990.** El archivo no tiene filas para ese año. Investigar y completarlo.
8. **Corregir el archivo.** Revisar con los propios músicos las unificaciones dudosas, marcadas en las fichas (campo `nota`).

## Cómo colaborar

Para corregir un dato, editar el JSON correspondiente (o mejor, las tablas de `scripts/` y regenerar) y proponer el cambio con un *pull request* que diga de dónde sale la corrección.
