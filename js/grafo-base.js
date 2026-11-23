/* ==========================================================================
   grafo-base.js — configuración común de Cytoscape para las dos vistas de
   grafo: estilos tomados del tema, tooltip, resaltado de vecinos, clic para
   abrir la ficha y filtro por año.
   ========================================================================== */
(function (RR) {
  'use strict';

  if (window.cytoscape && window.cytoscapeFcose) cytoscape.use(cytoscapeFcose);

  /** Estilo visual de Cytoscape a partir de las variables CSS del tema. */
  RR.estiloGrafo = function () {
    const c = n => RR.css(n);
    const fuente = 'Big Shoulders Display, Arial Narrow, sans-serif';
    return [
      { selector: 'node', style: {
          'background-color': 'data(color)',
          'background-opacity': 0.88,
          'width': 'data(tam)', 'height': 'data(tam)',
          'label': 'data(etiqueta)',
          'font-family': fuente, 'font-weight': 700,
          'font-size': 'data(fuente)',
          'color': c('--tinta'),
          'text-valign': 'bottom', 'text-margin-y': 3,
          'text-outline-color': c('--papel'), 'text-outline-width': 2.5,
          'min-zoomed-font-size': 7,
          'border-width': 0,
          'transition-property': 'opacity', 'transition-duration': 180,
        } },
      { selector: 'node.banda', style: { 'shape': 'ellipse' } },
      { selector: 'node.banda.cuadrada', style: { 'shape': 'round-rectangle' } },
      { selector: 'node.musico', style: {
          'background-color': c('--tinta'), 'background-opacity': 0.75,
          'font-family': 'Atkinson Hyperlegible, sans-serif', 'font-weight': 400,
          'color': c('--tinta-suave'),
        } },
      { selector: 'edge', style: {
          'width': 'data(ancho)',
          'line-color': c('--tinta-suave'),
          'opacity': 0.32,
          'curve-style': 'haystack',
          'transition-property': 'opacity', 'transition-duration': 180,
        } },
      { selector: 'edge.relacion', style: {
          'line-color': c('--rosa'), 'line-style': 'dashed', 'opacity': 0.85, 'width': 2,
          'curve-style': 'bezier', 'target-arrow-shape': 'triangle', 'target-arrow-color': c('--rosa'), 'arrow-scale': 0.9,
        } },
      // estados de filtro por año
      { selector: '.futuro', style: { 'display': 'none' } },
      { selector: 'node.pasado', style: { 'opacity': 0.22 } },
      { selector: 'edge.pasado', style: { 'opacity': 0.08 } },
      // resaltado al pasar el mouse
      { selector: '.atenuado', style: { 'opacity': 0.08, 'text-opacity': 0 } },
      { selector: 'node.foco', style: { 'border-width': 3, 'border-color': c('--tinta'), 'z-index': 10, 'text-opacity': 1, 'opacity': 1 } },
      { selector: 'node.vecino', style: { 'opacity': 1, 'text-opacity': 1, 'z-index': 9 } },
      { selector: 'edge.vecino', style: { 'opacity': 0.9, 'line-color': c('--rosa'), 'z-index': 8 } },
      // camino encontrado en la vista Caminos
      { selector: 'node.camino', style: { 'border-width': 4, 'border-color': c('--amarillo'), 'opacity': 1, 'text-opacity': 1, 'z-index': 20, 'font-size': 16 } },
      { selector: 'node.musico.camino', style: { 'label': 'data(nombre)', 'color': c('--tinta'), 'font-weight': 700 } },
      { selector: 'edge.camino', style: { 'line-color': c('--amarillo'), 'opacity': 1, 'width': 5, 'z-index': 19 } },
      { selector: 'node:selected', style: { 'border-width': 4, 'border-color': c('--rosa') } },
    ];
  };

  /**
   * Crea un grafo y conecta los comportamientos comunes.
   * @param {HTMLElement} contenedor
   * @param {Array} elementos  nodos y aristas en formato Cytoscape
   * @param {object} op  { tooltip(ele) -> html, alClic(ele), layout }
   */
  RR.crearGrafo = function (contenedor, elementos, op) {
    const cy = cytoscape({
      container: contenedor,
      elements: elementos,
      style: RR.estiloGrafo(),
      layout: { name: 'preset' },
      minZoom: 0.04, maxZoom: 4,
      boxSelectionEnabled: false,
      autoungrabify: false,
    });

    const layout = cy.layout(Object.assign({
      name: window.cytoscapeFcose ? 'fcose' : 'cose',
      quality: 'proof',
      randomize: false,
      animate: false,
      nodeRepulsion: 9000,
      idealEdgeLength: 70,
      edgeElasticity: 0.3,
      gravity: 0.3,
      gravityRangeCompound: 1.5,
      numIter: 2500,
      packComponents: true,
      nodeSeparation: 60,
      padding: 40,
    }, op.layout || {}));
    layout.run();
    cy.fit(undefined, 40);
    // la altura de la cabecera se ajusta al cargar: volver a encuadrar en el próximo cuadro
    requestAnimationFrame(() => { if (!cy.destroyed()) { cy.resize(); cy.fit(undefined, 30); } });

    // Tooltip y resaltado de vecindario
    cy.on('mouseover', 'node', ev => {
      const n = ev.target;
      if (n.hasClass('futuro')) return;
      const vec = n.closedNeighborhood();
      cy.elements().not(vec).addClass('atenuado');
      vec.nodes().addClass('vecino');
      vec.edges().addClass('vecino');
      n.addClass('foco');
      const p = ev.renderedPosition || n.renderedPosition();
      const r = contenedor.getBoundingClientRect();
      RR.tooltip.mostrar(op.tooltip(n), r.left + p.x, r.top + p.y);
    });
    cy.on('mouseout', 'node', () => {
      cy.elements().removeClass('atenuado vecino foco');
      RR.tooltip.ocultar();
    });
    cy.on('tap', 'node', ev => { RR.tooltip.ocultar(); op.alClic(ev.target); });
    cy.on('viewport', () => RR.tooltip.ocultar());

    return cy;
  };

  /** Aplica el filtro temporal: oculta lo que todavía no existe y atenúa lo que ya terminó. */
  RR.filtrarPorAnio = function (cy, anio) {
    cy.batch(() => {
      cy.nodes().forEach(n => {
        const desde = n.data('desde'), activos = n.data('activos');
        n.toggleClass('futuro', desde > anio);
        n.toggleClass('pasado', !RR.tiempoCompleto && desde <= anio && !activos.includes(anio));
      });
      cy.edges().forEach(e => {
        const s = e.source(), t = e.target();
        const futuro = s.hasClass('futuro') || t.hasClass('futuro') || (e.data('desde') || 0) > anio;
        e.toggleClass('futuro', futuro);
        e.toggleClass('pasado', !futuro && (s.hasClass('pasado') || t.hasClass('pasado')));
      });
    });
  };

  /** Re-aplica colores cuando cambia el tema claro/oscuro. */
  RR.reestilar = function (cy, recolorear) {
    if (!cy) return;
    recolorear && recolorear();
    cy.style(RR.estiloGrafo());
  };
})(window.RR);
