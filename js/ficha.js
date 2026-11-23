/* ==========================================================================
   ficha.js — panel lateral con la información de una banda o de un músico.
   Se abre con las direcciones #banda-<id> y #musico-<id>.
   ========================================================================== */
(function (RR) {
  'use strict';
  const { el } = RR;

  RR.enlaceBanda = function (id, texto) {
    const b = RR.datos.banda.get(id);
    return el('a', { href: '#banda-' + id }, texto || b.nombre);
  };
  RR.enlaceMusico = function (id, texto) {
    const m = RR.datos.musico.get(id);
    return el('a', { href: '#musico-' + id }, texto || RR.nombreMusico(m));
  };

  /** Foto con epígrafe. Acepta {archivo, pie, credito} o una ruta suelta. */
  RR.figuraFoto = function (foto, alt) {
    const f = typeof foto === 'string' ? { archivo: foto } : foto;
    const pie = [f.pie, f.credito ? `Foto: ${f.credito}.` : ''].filter(Boolean).join(' ');
    return el('figure', { class: 'figura-foto' },
      RR.imagen(f.archivo, f.alt || alt, 'foto', f.ancho, f.alto),
      pie ? el('figcaption', {}, pie) : null);
  };

  /** Texto alternativo: el campo alt si existe; si no, banda + epígrafe. */
  RR.altFoto = (banda, foto) => foto.alt || `Foto de ${banda.nombre}${foto.pie ? ': ' + foto.pie.replace(/\.$/, '') : ''}`;

  /**
   * <img> que, si el archivo no carga (ruta mal escrita, archivo sin subir),
   * muestra un aviso con la ruta en lugar de un hueco vacío.
   * No usa loading="lazy": algunos Safari no cargan imágenes diferidas
   * dentro de paneles con scroll propio, como la ficha o la portada.
   */
  RR.imagen = function (src, alt, clase, ancho, alto) {
    // width/height permiten reservar el espacio antes de que la imagen llegue
    const img = el('img', { class: clase, src, alt, decoding: 'async', width: ancho, height: alto });
    img.addEventListener('error', () => {
      const ruta = src.startsWith('data:') ? 'imagen incluida' : src;
      img.replaceWith(el('div', { class: 'foto-faltante', role: 'img', 'aria-label': alt },
        el('span', {}, 'No se pudo cargar la foto'), el('code', {}, ruta)));
    }, { once: true });
    return img;
  };

  function abrir(nodos, titulo) {
    const panel = document.getElementById('ficha');
    const cuerpo = document.getElementById('ficha-cuerpo');
    cuerpo.replaceChildren(...nodos);
    panel.hidden = false;
    panel.scrollTop = 0;
    document.title = `${titulo} | Rock de Río Cuarto`;
    // mover el foco al título para lectores de pantalla
    const h = cuerpo.querySelector('h2');
    if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); }
  }

  RR.ficha = {
    cerrar() {
      document.getElementById('ficha').hidden = true;
      document.title = `Rock de Río Cuarto (${RR.ANIO_INICIO}–${RR.ANIO_FIN})`;
    },

    banda(id) {
      const d = RR.datos, b = d.banda.get(id);
      if (!b) return false;
      const color = RR.colorDecada(b.desde);
      const nodos = [];

      // primera foto arriba; si no hay ninguna, el afiche generativo
      if (b.fotos.length) nodos.push(RR.figuraFoto(b.fotos[0], RR.altFoto(b, b.fotos[0])));
      else nodos.push(RR.afiche(b));
      nodos.push(el('p', { class: 'tipo' }, b.estilos[0] ? b.estilos[0] : 'Banda'));
      nodos.push(el('h2', { id: 'ficha-titulo' }, b.nombre));
      if (b.nombreCompleto) nodos.push(el('p', { class: 'tipo' }, b.nombreCompleto));
      const cant = b.anios.length;
      nodos.push(el('p', { class: 'anios' }, RR.rango(b.desde, b.hasta),
        // las bandas agregadas por una foto todavía no están en el archivo
        b.nota ? null : el('span', { class: 'tipo' }, `, ${RR.plural(cant, 'año', 'años')} en el archivo`)));
      nodos.push(RR.tiraAnios(b.anios, color));
      if (b.estilos.length > 1) nodos.push(el('ul', { class: 'chips', 'aria-label': 'Estilos' }, b.estilos.map(e => el('li', {}, e))));
      if (b.descripcion) nodos.push(el('p', { class: 'descripcion' }, b.descripcion));
      if (b.nota) nodos.push(el('p', { class: 'preliminar' }, b.nota));
      else if (b.preliminarDesde) nodos.push(el('p', { class: 'preliminar' }, b.desde >= b.preliminarDesde
        ? 'Información preliminar: proviene de un archivo todavía en elaboración.'
        : `La información desde ${b.preliminarDesde} es preliminar: proviene de un archivo todavía en elaboración.`));
      if (b.fotos.length > 1) {
        nodos.push(el('h3', {}, 'Más fotos'));
        for (const foto of b.fotos.slice(1)) nodos.push(RR.figuraFoto(foto, RR.altFoto(b, foto)));
      }

      // Antes / después (renombres y continuidades)
      const rels = d.relacionesDe.get(id) || [];
      if (rels.length) {
        nodos.push(el('h3', {}, 'Antes y después'));
        nodos.push(el('ul', { class: 'lista-simple' }, rels.map(r =>
          el('li', {}, el('span', {}, r.dir === 'antes' ? 'Viene de ' : 'Sigue en ', RR.enlaceBanda(r.otra)),
            el('span', { class: 'dato' }, r.tipo === 'renombre' ? 'cambio de nombre' : r.tipo === 'continuidad' ? 'continuidad' : 'derivación')))));
      }

      // Formaciones
      nodos.push(el('h3', {}, b.formaciones.length > 1 ? 'Formaciones' : 'Formación'));
      if (!b.formaciones.length) nodos.push(el('p', { class: 'vacio' }, 'Todavía no hay integrantes registrados.'));
      const memPorMusico = new Map(d.porBanda.get(id).map(m => [m.musico, m]));
      for (const f of b.formaciones) {
        const items = f.integrantes.map(pid => {
          const mem = memPorMusico.get(pid);
          const rol = mem.roles.length ? mem.roles.join(' / ') : '';
          return el('li', { class: mem.invitado ? 'invitado' : null },
            RR.enlaceMusico(pid, d.musico.get(pid).nombre),
            rol || mem.invitado ? el('span', { class: 'rol' }, [rol, mem.invitado ? 'invitado' : ''].filter(Boolean).join(', ')) : null);
        });
        nodos.push(el('div', { class: 'formacion' },
          el('div', { class: 'formacion-anios' }, RR.rango(f.desde, f.hasta)),
          items.length ? el('ul', { class: 'lista-personas' }, items) : el('p', { class: 'vacio' }, 'Sin integrantes registrados')));
      }

      // Bandas conectadas por músicos compartidos (sólo si se conoce la formación)
      const con = [...d.conexiones.get(id)].sort((a, b) => b[1].length - a[1].length);
      if (b.formaciones.length) nodos.push(el('h3', {}, 'Comparte músicos con'));
      if (!b.formaciones.length) { /* nada que mostrar */ }
      else if (con.length) {
        nodos.push(el('ul', { class: 'lista-simple' }, con.map(([otra, pids]) =>
          el('li', {}, RR.enlaceBanda(otra),
            el('span', { class: 'dato' }, RR.enumerar([...new Set(pids)].map(p => d.musico.get(p).nombre.replace(/“[^”]*”\s*/, ''))))))));
      } else {
        nodos.push(el('p', { class: 'vacio' }, 'Según el archivo, ningún integrante tocó en otra banda de la ciudad.'));
      }

      // Fuentes
      const porLibro = new Map();
      for (const f of b.fuentes) {
        if (!porLibro.has(f.libro)) porLibro.set(f.libro, []);
        porLibro.get(f.libro).push(f.pagina);
      }
      if (porLibro.size) nodos.push(el('h3', {}, porLibro.size > 1 ? 'Fuentes' : 'Fuente'));
      for (const [libro, pags] of porLibro) {
        const ps = [...new Set(pags)].filter(Boolean).sort((a, b) => a - b);
        const corto = RR.textoFuente(libro);
        // los libros citan página; el archivo 2006-2026 es un documento sin paginar
        nodos.push(el('p', { class: 'fuente' }, ps.length
          ? `${corto}, «Archivo de bandas», ${ps.length > 1 ? 'págs.' : 'pág.'} ${ps.join(', ')}.`
          : `${RR.datos.fuente.get(libro).titulo}.`));
      }
      abrir(nodos, b.nombre);
      return true;
    },

    musico(id) {
      const d = RR.datos, m = d.musico.get(id);
      if (!m) return false;
      const mems = d.porMusico.get(id);
      const nodos = [];
      const instr = m.instrumentos.length ? RR.enumerar(m.instrumentos).replace(/^./, c => c.toUpperCase()) : 'Músico';
      nodos.push(el('p', { class: 'tipo' }, instr));
      nodos.push(el('h2', { id: 'ficha-titulo' }, m.nombre));
      if (m.ambito) nodos.push(el('p', { class: 'tipo' }, `Figura sólo por su nombre o apodo en ${m.ambito}.`));
      nodos.push(el('p', { class: 'anios' }, RR.rango(m.desde, m.hasta),
        el('span', { class: 'tipo' }, `, ${RR.plural(mems.length, 'banda', 'bandas')}`)));
      if (m.foto) nodos.push(RR.figuraFoto(m.foto, `Foto de ${m.nombre}`));
      if (m.descripcion) nodos.push(el('p', { class: 'descripcion' }, m.descripcion));
      if (m.entrevista) {
        const e = m.entrevista;
        const con = e.conjunta ? ` (junto a ${d.musico.get(e.conjunta).nombre})` : '';
        nodos.push(el('p', { class: 'fuente' }, `Entrevista${con} en ${RR.textoFuente(e.libro, e.pagina)}. Realizada el ${e.fecha}.`));
      }
      if (m.nota) nodos.push(el('p', { class: 'nota' }, m.nota));
      if (m.preliminar) nodos.push(el('p', { class: 'preliminar' }, 'Información preliminar: proviene de un archivo todavía en elaboración.'));

      nodos.push(el('h3', {}, 'Recorrido'));
      nodos.push(trayectoriaMini(mems));
      nodos.push(el('ul', { class: 'lista-simple' }, mems.map(mem =>
        el('li', {}, el('span', {}, RR.enlaceBanda(mem.banda), mem.roles.length ? el('span', { class: 'rol tipo' }, ', ' + mem.roles.join(' / ')) : null),
          el('span', { class: 'dato' }, mem.periodos.map(p => RR.rango(p[0], p[1])).join(', ') + (mem.invitado ? ', invitado' : ''))))));

      // Con quién tocó
      const comp = new Map();
      for (const mem of mems) {
        for (const otro of d.porBanda.get(mem.banda)) {
          if (otro.musico === id) continue;
          comp.set(otro.musico, (comp.get(otro.musico) || 0) + 1);
        }
      }
      const repetidos = [...comp].filter(([, n]) => n > 1).sort((a, b) => b[1] - a[1]);
      if (repetidos.length) {
        nodos.push(el('h3', {}, 'Compañeros frecuentes'));
        nodos.push(el('ul', { class: 'lista-simple' }, repetidos.slice(0, 8).map(([pid, n]) =>
          el('li', {}, RR.enlaceMusico(pid), el('span', { class: 'dato' }, `${n} bandas juntos`)))));
      }
      nodos.push(el('p', {}, el('a', { href: '#caminos', onclick: () => { RR.caminos && RR.caminos.prefijar(id); } }, 'Buscar caminos desde este músico')));
      abrir(nodos, m.nombre);
      return true;
    }
  };

  /** Mini línea de tiempo: una fila por banda sobre el eje de todo el período. */
  function trayectoriaMini(mems) {
    const desde = RR.ANIO_INICIO, hasta = RR.ANIO_FIN + 1, W = 410, fila = 18, H = mems.length * fila + 18;
    const x = y => ((y - desde) / (hasta - desde)) * W;
    const s = RR.svg('svg', { viewBox: `0 0 ${W} ${H}`, width: '100%', role: 'img', 'aria-label': 'Línea de tiempo de sus bandas' });
    for (const y of [1970, 1980, 1990, 2000, 2010, 2020]) {
      s.append(RR.svg('line', { x1: x(y), x2: x(y), y1: 0, y2: H - 14, stroke: RR.css('--papel-3') }));
      s.append(RR.svg('text', { x: x(y), y: H - 2, 'font-size': 10, 'text-anchor': 'middle', fill: RR.css('--tinta-suave') }, y));
    }
    mems.forEach((mem, i) => {
      const b = RR.datos.banda.get(mem.banda);
      for (const [a, z] of mem.periodos) {
        const r = RR.svg('rect', { x: x(a), y: i * fila + 3, width: Math.max(4, x(z + 1) - x(a) - 1), height: fila - 6, rx: 2,
          fill: RR.colorDecada(a), opacity: mem.invitado ? 0.5 : 1 });
        r.append(RR.svg('title', {}, `${b.nombre} (${RR.rango(a, z)})`));
        s.append(r);
      }
    });
    return s;
  }
})(window.RR);
