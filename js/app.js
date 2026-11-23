/* ==========================================================================
   app.js — arranque, navegación por #hash, barra de tiempo y buscador.

   Direcciones:
     #inicio #bandas #musicos #trayectorias #caminos #epocas #acerca   (vistas)
     #banda-<id>  #musico-<id>                                 (fichas)
   Las fichas se abren encima de la vista actual.
   ========================================================================== */
(function (RR) {
  'use strict';

  const VISTAS = {
    inicio: () => RR.vistaInicio,
    bandas: () => RR.vistaBandas,
    musicos: () => RR.vistaMusicos,
    trayectorias: () => RR.vistaTrayectorias,
    caminos: () => RR.caminos,
    epocas: () => RR.vistaEpocas,
    acerca: () => RR.vistaAcerca,
  };
  const CON_TIEMPO = new Set(['bandas', 'musicos']);
  const TODO = RR.ANIO_FIN + 1;  // posición del control que significa "todo el período"
  let vistaActual = null;
  let reproduciendo = null;

  function mostrarVista(nombre) {
    if (vistaActual === nombre) return;
    vistaActual = nombre;
    for (const v of Object.keys(VISTAS)) document.getElementById('vista-' + v).hidden = v !== nombre;
    document.querySelectorAll('.nav a').forEach(a => {
      if (a.dataset.vista === nombre) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    document.getElementById('tiempo').hidden = !CON_TIEMPO.has(nombre);
    detener();
    VISTAS[nombre]().iniciar();
    if (CON_TIEMPO.has(nombre)) RR.app.aplicarAnio();
    if (nombre === 'musicos' && RR.caminoPendiente) {
      rango().value = TODO;               // un camino cruza décadas: mostrar todo el período
      RR.vistaMusicos.resaltarCamino(RR.caminoPendiente);
      RR.app.aplicarAnio();
      RR.caminoPendiente = null;
    }
  }

  function ruta() {
    const h = decodeURIComponent(location.hash.slice(1));
    const ficha = h.match(/^(banda|musico)-(.+)$/);
    if (ficha) {
      if (!vistaActual) mostrarVista('inicio');
      const ok = ficha[1] === 'banda' ? RR.ficha.banda(ficha[2]) : RR.ficha.musico(ficha[2]);
      if (!ok) { RR.ficha.cerrar(); return; }
      if (vistaActual === 'bandas' && ficha[1] === 'banda') RR.vistaBandas.seleccionar(ficha[2]);
      if (vistaActual === 'musicos') RR.vistaMusicos.seleccionar(ficha[1], ficha[2]);
      return;
    }
    RR.ficha.cerrar();
    mostrarVista(VISTAS[h] ? h : 'inicio');
  }

  /* ---------- Barra de tiempo ---------- */
  const rango = () => document.getElementById('tiempo-rango');

  RR.app = {
    aplicarAnio() {
      const v = +rango().value;
      RR.tiempoCompleto = v >= TODO;
      const anio = RR.tiempoCompleto ? RR.ANIO_FIN : v;
      document.getElementById('tiempo-anio').textContent = RR.tiempoCompleto ? 'Todo' : v;
      rango().setAttribute('aria-valuetext', RR.tiempoCompleto ? 'Todo el período' : String(v));
      if (!CON_TIEMPO.has(vistaActual)) return;
      const info = VISTAS[vistaActual]().filtrarAnio(anio);
      document.getElementById('tiempo-info').textContent = info || '';
    },
  };

  function detener() {
    if (!reproduciendo) return;
    clearInterval(reproduciendo);
    reproduciendo = null;
    const b = document.getElementById('tiempo-play');
    b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5v14l12-7z"/></svg>';
    b.setAttribute('aria-label', 'Reproducir la evolución año por año');
  }
  function reproducir() {
    if (reproduciendo) return detener();
    const r = rango();
    if (+r.value >= RR.ANIO_FIN) r.value = RR.ANIO_INICIO;
    RR.app.aplicarAnio();
    const b = document.getElementById('tiempo-play');
    b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 5h4v14H6zM14 5h4v14h-4z"/></svg>';
    b.setAttribute('aria-label', 'Pausar');
    reproduciendo = setInterval(() => {
      if (+r.value >= RR.ANIO_FIN) { detener(); return; }
      r.value = +r.value + 1;
      RR.app.aplicarAnio();
    }, 450);
  }

  /* ---------- Buscador ---------- */
  function prepararBuscador() {
    const d = RR.datos;
    const mapa = new Map();
    const opciones = [];
    for (const b of d.bandas) {
      const t = `${b.nombre} (banda, ${RR.rango(b.desde, b.hasta)})`;
      mapa.set(t, 'banda-' + b.id);
      opciones.push(RR.el('option', { value: t }));
    }
    for (const m of d.musicos) {
      const t = `${RR.nombreMusico(m)} (${RR.plural(d.porMusico.get(m.id).length, 'banda', 'bandas')})`;
      mapa.set(t, 'musico-' + m.id);
      opciones.push(RR.el('option', { value: t }));
    }
    document.getElementById('lista-busqueda').replaceChildren(...opciones);
    const inp = document.getElementById('buscar');
    const ir = () => {
      const destino = mapa.get(inp.value);
      if (destino) { location.hash = destino; inp.value = ''; inp.blur(); return true; }
      return false;
    };
    inp.addEventListener('input', ir);
    inp.addEventListener('keydown', e => {
      if (e.key !== 'Enter') return;
      if (ir()) return;
      // si no hay coincidencia exacta, ir al primer resultado que contenga el texto
      const q = RR.normalizar(inp.value);
      if (!q) return;
      const t = [...mapa.keys()].find(k => RR.normalizar(k).includes(q));
      if (t) { inp.value = t; ir(); }
    });
  }

  /* ---------- Arranque ---------- */
  async function iniciar() {
    try {
      await RR.cargarDatos();
    } catch (err) {
      document.getElementById('contenido').replaceChildren(RR.el('div', { class: 'error-carga' },
        RR.el('h1', {}, 'No se pudieron cargar los datos'),
        RR.el('p', {}, String(err.message)),
        RR.el('p', {}, 'Si abriste index.html directamente desde la carpeta, el navegador bloquea la lectura de los JSON. Levantá un servidor local con «python3 -m http.server» y entrá a http://localhost:8000.')));
      return;
    }
    if (!window.cytoscape) {
      document.querySelectorAll('.vista-grafo').forEach(v => v.prepend(RR.el('p', { class: 'error-carga' }, 'No se pudo cargar la librería de grafos (Cytoscape). Revisá la conexión a internet.')));
    }
    // la ficha se ubica debajo de la cabecera, cuya altura cambia según el ancho
    const medir = () => document.documentElement.style.setProperty('--cabecera-alto', document.querySelector('.cabecera').offsetHeight + 'px');
    medir();
    window.addEventListener('resize', RR.debounce(medir, 100));
    prepararBuscador();
    rango().max = TODO;
    rango().value = TODO;
    rango().addEventListener('input', () => { detener(); RR.app.aplicarAnio(); });
    document.getElementById('tiempo-play').addEventListener('click', reproducir);
    document.getElementById('ficha-cerrar').addEventListener('click', () => { location.hash = vistaActual || 'inicio'; });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && !document.getElementById('ficha').hidden) location.hash = vistaActual || 'inicio';
    });
    // tema claro / oscuro: recolorear grafos y SVG
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
      RR.vistaBandas.reestilar(); RR.vistaMusicos.reestilar(); RR.vistaTrayectorias.reestilar();
    });
    window.addEventListener('hashchange', ruta);
    ruta();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
  else iniciar();
})(window.RR);
