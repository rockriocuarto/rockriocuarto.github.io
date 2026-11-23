/* ==========================================================================
   vista-bandas.js — grafo de bandas. Dos bandas se conectan si comparten
   al menos un músico (proyección del grafo bipartito sobre las bandas).
   Las flechas punteadas marcan cambios de nombre y continuidades.
   ========================================================================== */
(function (RR) {
  'use strict';
  let cy = null;

  function semilla(id) {            // número pseudoaleatorio estable por id
    let h = 0;
    for (const c of id) h = (h * 31 + c.charCodeAt(0)) | 0;
    return (Math.abs(h) % 1000) / 1000;
  }

  function elementos() {
    const d = RR.datos;
    const nodos = d.bandas.map(b => {
      const integrantes = d.porBanda.get(b.id).length;
      const grado = d.conexiones.get(b.id).size;
      return {
        group: 'nodes', classes: 'banda',
        data: {
          id: b.id, etiqueta: b.nombre,
          desde: b.desde, activos: b.anios,
          color: RR.colorDecada(b.desde),
          tam: 14 + Math.sqrt(b.anios.length) * 9,
          fuente: grado >= 5 ? 22 : grado >= 3 ? 16 : 11,
          integrantes, grado,
        },
        // posición inicial: el tiempo corre de izquierda a derecha
        position: { x: (b.desde - 1965) * 40, y: semilla(b.id) * 900 },
      };
    });
    const aristas = [];
    for (const [a, vecinos] of d.conexiones) {
      for (const [b, pids] of vecinos) {
        if (a >= b) continue;                     // cada par una sola vez
        const unicos = [...new Set(pids)];
        aristas.push({ group: 'edges', data: { id: `${a}__${b}`, source: a, target: b, peso: unicos.length, ancho: 1 + unicos.length * 1.6, musicos: unicos } });
      }
    }
    for (const r of d.relaciones) {
      aristas.push({ group: 'edges', classes: 'relacion', data: { id: `rel-${r.de}-${r.a}`, source: r.de, target: r.a, tipo: r.tipo, nota: r.nota, ancho: 2, desde: d.banda.get(r.a).desde } });
    }
    return nodos.concat(aristas);
  }

  function tooltip(n) {
    const b = RR.datos.banda.get(n.id());
    const g = n.data('grado');
    const conex = g ? `Conectada con ${RR.plural(g, 'banda', 'bandas')}` : 'Sin músicos en común con otras bandas';
    return `<strong>${RR.escapar(b.nombre)}</strong><br>${RR.rango(b.desde, b.hasta)}${b.estilos[0] ? ', ' + RR.escapar(b.estilos[0]) : ''}<br>${conex}`;
  }

  function leyenda() {
    const cont = document.getElementById('leyenda-bandas');
    cont.replaceChildren(
      ...RR.DECADAS.map(dec => RR.el('div', { class: 'item' },
        RR.el('span', { class: 'punto', style: `background:${RR.css('--d' + dec)}` }), `Debut en ${RR.nombreDecada(dec)}`)),
      RR.el('div', { class: 'item' }, RR.el('span', { class: 'raya' }), 'Cambio de nombre o continuidad'));
  }

  RR.vistaBandas = {
    iniciar() {
      if (cy) { cy.resize(); return; }
      leyenda();
      cy = RR.crearGrafo(document.getElementById('cy-bandas'), elementos(), {
        tooltip,
        alClic: n => { location.hash = 'banda-' + n.id(); },
        layout: { nodeRepulsion: 120000, idealEdgeLength: e => 200 / Math.sqrt(e.data('peso') || 1), nodeSeparation: 120, gravity: 0.05, gravityRange: 6 },
      });
      // tooltip de aristas: quiénes conectan las dos bandas
      cy.on('mouseover', 'edge', ev => {
        const e = ev.target, d = RR.datos;
        let html;
        if (e.hasClass('relacion')) html = RR.escapar(e.data('nota'));
        else html = `<strong>${RR.escapar(d.banda.get(e.data('source')).nombre)} y ${RR.escapar(d.banda.get(e.data('target')).nombre)}</strong><br>` +
          RR.escapar(RR.enumerar(e.data('musicos').map(p => d.musico.get(p).nombre)));
        const r = cy.container().getBoundingClientRect(), p = ev.renderedPosition;
        RR.tooltip.mostrar(html, r.left + p.x, r.top + p.y);
      });
      cy.on('mouseout', 'edge', () => RR.tooltip.ocultar());
      this.cy = cy;
    },
    filtrarAnio(anio) {
      if (!cy) return;
      RR.filtrarPorAnio(cy, anio);
      const visibles = cy.nodes().not('.futuro');
      const activas = RR.tiempoCompleto ? visibles : visibles.not('.pasado');
      return RR.tiempoCompleto ? `${RR.plural(visibles.length, 'banda', 'bandas')}`
        : `${RR.plural(activas.length, 'banda activa', 'bandas activas')} en ${anio}`;
    },
    seleccionar(id) {
      if (!cy) return;
      cy.$(':selected').unselect();
      const n = cy.getElementById(id);
      if (n.nonempty()) n.select();
    },
    reestilar() {
      if (!cy) return;
      cy.nodes().forEach(n => n.data('color', RR.colorDecada(n.data('desde'))));
      cy.style(RR.estiloGrafo());
      leyenda();
    },
  };
})(window.RR);
