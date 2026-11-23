/* ==========================================================================
   vista-musicos.js — grafo bipartito: bandas (cuadrados) y músicos (puntos).
   Por defecto sólo se dibujan los músicos que tocaron en dos o más bandas,
   que son los que conectan la red; el resto se puede activar.
   ========================================================================== */
(function (RR) {
  'use strict';
  let cy = null;
  let todos = false;

  function elementos() {
    const d = RR.datos;
    const els = [];
    const incluidos = d.musicos.filter(m => todos || d.porMusico.get(m.id).length > 1);
    const bandasUsadas = new Set();
    for (const m of incluidos) for (const mem of d.porMusico.get(m.id)) bandasUsadas.add(mem.banda);
    for (const b of d.bandas) {
      if (!todos && !bandasUsadas.has(b.id)) continue;
      els.push({ group: 'nodes', classes: 'banda cuadrada', data: {
        id: 'b:' + b.id, etiqueta: b.nombre, desde: b.desde, activos: b.anios,
        color: RR.colorDecada(b.desde), tam: 16 + Math.sqrt(b.anios.length) * 6, fuente: 12 } ,
        position: { x: (b.desde - 1965) * 45, y: (b.id.length * 37) % 800 } });
    }
    for (const m of incluidos) {
      const mems = d.porMusico.get(m.id);
      const activos = [...new Set(mems.flatMap(x => x.anios))];
      els.push({ group: 'nodes', classes: 'musico', data: {
        id: 'm:' + m.id, etiqueta: mems.length >= 4 ? m.nombre : '', nombre: m.nombre,
        desde: m.desde, activos, color: RR.css('--tinta'),
        tam: 6 + mems.length * 2.5, fuente: 15 },
        position: { x: (m.desde - 1965) * 45, y: (m.id.length * 53) % 800 } });
      for (const mem of mems) {
        els.push({ group: 'edges', data: { id: `${m.id}__${mem.banda}`, source: 'm:' + m.id, target: 'b:' + mem.banda, ancho: mem.invitado ? 1 : 1.6, desde: mem.anios[0] } });
      }
    }
    return els;
  }

  function tooltip(n) {
    const d = RR.datos;
    if (n.hasClass('musico')) {
      const id = n.id().slice(2), m = d.musico.get(id), mems = d.porMusico.get(id);
      return `<strong>${RR.escapar(RR.nombreMusico(m))}</strong><br>${RR.rango(m.desde, m.hasta)}, ${RR.plural(mems.length, 'banda', 'bandas')}`;
    }
    const b = d.banda.get(n.id().slice(2));
    return `<strong>${RR.escapar(b.nombre)}</strong><br>${RR.rango(b.desde, b.hasta)}`;
  }

  function leyenda() {
    document.getElementById('leyenda-musicos').replaceChildren(
      RR.el('div', { class: 'item' }, RR.el('span', { class: 'cuadro', style: `background:${RR.css('--d1980')}` }), 'Banda, color según década de debut'),
      RR.el('div', { class: 'item' }, RR.el('span', { class: 'punto', style: `background:${RR.css('--tinta')}` }), 'Músico, más grande cuantas más bandas'));
  }

  function construir() {
    if (cy) cy.destroy();
    cy = RR.crearGrafo(document.getElementById('cy-musicos'), elementos(), {
      tooltip,
      alClic: n => { location.hash = (n.hasClass('musico') ? 'musico-' : 'banda-') + n.id().slice(2); },
      layout: { nodeRepulsion: 6500, idealEdgeLength: 45, nodeSeparation: 40 },
    });
    RR.vistaMusicos.cy = cy;
  }

  RR.vistaMusicos = {
    iniciar() {
      if (cy) { cy.resize(); return; }
      leyenda();
      const chk = document.getElementById('todos-musicos');
      chk.addEventListener('change', () => {
        todos = chk.checked;
        construir();
        RR.app.aplicarAnio();
      });
      construir();
    },
    filtrarAnio(anio) {
      if (!cy) return;
      RR.filtrarPorAnio(cy, anio);
      const m = cy.nodes('.musico').not('.futuro');
      return RR.tiempoCompleto ? RR.plural(m.length, 'músico', 'músicos')
        : RR.plural(m.not('.pasado').length, 'músico activo', 'músicos activos') + ` en ${anio}`;
    },
    /** Resalta un camino (lista de ids "m:x"/"b:y") y lo encuadra. */
    resaltarCamino(nodosCamino) {
      if (!cy) return;
      cy.elements().removeClass('camino');
      // si algún músico del camino no está dibujado, mostrar todos
      if (nodosCamino.some(id => cy.getElementById(id).empty()) && !todos) {
        todos = true;
        document.getElementById('todos-musicos').checked = true;
        construir();
      }
      const col = cy.collection();
      nodosCamino.forEach((id, i) => {
        const n = cy.getElementById(id);
        col.merge(n);
        if (i > 0) col.merge(n.edgesWith(cy.getElementById(nodosCamino[i - 1])));
      });
      col.addClass('camino');
      cy.elements().not(col).addClass('atenuado');
      cy.one('tap', () => cy.elements().removeClass('atenuado camino'));
      cy.animate({ fit: { eles: col, padding: 90 } }, { duration: RR.reducirMovimiento() ? 0 : 500 });
    },
    limpiarCamino() { cy && cy.elements().removeClass('camino'); },
    seleccionar(tipo, id) {
      if (!cy) return;
      cy.$(':selected').unselect();
      const n = cy.getElementById((tipo === 'banda' ? 'b:' : 'm:') + id);
      if (n.nonempty()) n.select();
    },
    reestilar() {
      if (!cy) return;
      cy.nodes('.banda').forEach(n => n.data('color', RR.colorDecada(n.data('desde'))));
      cy.style(RR.estiloGrafo());
      leyenda();
    },
  };
})(window.RR);
