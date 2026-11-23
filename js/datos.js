/* ==========================================================================
   datos.js — carga los JSON de /data y arma índices para consultarlos rápido.

   Modelo (ver README):
     bandas.json      una entrada por banda, con sus formaciones año a año
     musicos.json     una entrada por persona
     membresias.json  la relación músico–banda: años, roles, si fue invitado
   El resto de las estructuras (quién comparte banda con quién, etc.)
   se DERIVA de estas tres. Nunca se guardan datos duplicados.
   ========================================================================== */
(function (RR) {
  'use strict';

  const ARCHIVOS = ['bandas', 'musicos', 'membresias', 'relaciones', 'hitos', 'fuentes', 'epocas', 'autores'];

  async function leerJSON(nombre) {
    // Si el sitio se empaquetó en un solo archivo, los datos ya vienen incluidos.
    if (window.RR_DATOS && window.RR_DATOS[nombre]) return window.RR_DATOS[nombre];
    // no-cache: el navegador pregunta si el archivo cambió en lugar de usar una copia vieja
    // (GitHub Pages guarda copias por 10 minutos y los datos actualizados tardarían en verse)
    const r = await fetch(`data/${nombre}.json`, { cache: 'no-cache' });
    if (!r.ok) throw new Error(`No se pudo leer data/${nombre}.json (${r.status})`);
    return r.json();
  }

  RR.cargarDatos = async function () {
    const crudos = await Promise.all(ARCHIVOS.map(leerJSON));
    const d = Object.fromEntries(ARCHIVOS.map((n, i) => [n, crudos[i]]));

    // Índices por id
    d.banda = new Map(d.bandas.map(b => [b.id, b]));
    d.musico = new Map(d.musicos.map(m => [m.id, m]));
    d.fuente = new Map(d.fuentes.map(f => [f.id, f]));

    // Membresías agrupadas por banda y por músico
    d.porBanda = new Map(d.bandas.map(b => [b.id, []]));
    d.porMusico = new Map(d.musicos.map(m => [m.id, []]));
    for (const m of d.membresias) {
      d.porBanda.get(m.banda).push(m);
      d.porMusico.get(m.musico).push(m);
    }
    for (const lista of d.porMusico.values()) lista.sort((a, b) => a.anios[0] - b.anios[0]);

    // Conexiones banda–banda: para cada par, la lista de músicos que comparten.
    // Es la "proyección" del grafo bipartito músico–banda sobre las bandas.
    d.conexiones = new Map(d.bandas.map(b => [b.id, new Map()]));
    for (const [pid, mems] of d.porMusico) {
      for (let i = 0; i < mems.length; i++) {
        for (let j = i + 1; j < mems.length; j++) {
          const a = mems[i].banda, b = mems[j].banda;
          if (a === b) continue;
          for (const [x, y] of [[a, b], [b, a]]) {
            const m = d.conexiones.get(x);
            if (!m.has(y)) m.set(y, []);
            m.get(y).push(pid);
          }
        }
      }
    }

    // Relaciones explícitas (renombres, continuidades) en ambos sentidos
    d.relacionesDe = new Map();
    for (const r of d.relaciones) {
      for (const [k, v, dir] of [[r.de, r.a, 'despues'], [r.a, r.de, 'antes']]) {
        if (!d.relacionesDe.has(k)) d.relacionesDe.set(k, []);
        d.relacionesDe.get(k).push({ ...r, otra: v, dir });
      }
    }

    RR.datos = d;
    return d;
  };

  /** Nombre para mostrar: a los conocidos sólo por el nombre de pila se les agrega la banda. */
  RR.nombreMusico = function (m) {
    return m.ambito ? `${m.nombre} (${m.ambito})` : m.nombre;
  };

  /** Cantidad de bandas distintas de un músico. */
  RR.cantidadBandas = pid => RR.datos.porMusico.get(pid).length;

  /** Texto de fuente: "Así éramos…, pág. 203". */
  RR.textoFuente = function (libro, pagina) {
    const f = RR.datos.fuente.get(libro);
    if (!f) return '';
    const corto = f.titulo.split('.')[0].split(' (')[0];
    return pagina ? `${corto}, pág. ${pagina}` : corto;
  };
})(window.RR);
