/* ==========================================================================
   vista-inicio.js — portada: tapa del libro, cifras de la red y las fotos
   de las bandas (campo "fotos" de bandas.json).
   ========================================================================== */
(function (RR) {
  'use strict';
  const { el } = RR;

  RR.vistaInicio = {
    iniciado: false,
    iniciar() {
      if (this.iniciado) return;
      const d = RR.datos;

      // Cifras: la red principal se calcula con el mismo BFS que usa la vista Caminos
      const red = RR.componentes(RR.grafoBipartito(d))[0];
      const bandasRed = [...red].filter(n => n.startsWith('b:')).length;
      document.getElementById('portada-cifras').replaceChildren(
        el('div', {}, el('dt', {}, d.bandas.length), el('dd', {}, 'bandas')),
        el('div', {}, el('dt', {}, d.musicos.length), el('dd', {}, 'músicos y músicas')),
        el('div', {}, el('dt', {}, bandasRed), el('dd', {}, 'bandas unidas en una misma red')));

      // Galería: todas las fotos de todas las bandas, ordenadas por año
      const fotos = d.bandas.flatMap(b => b.fotos.map(f => ({ b, f })))
        .sort((x, y) => x.f.anio - y.f.anio || RR.comparar(x.b.nombre, y.b.nombre));
      document.getElementById('portada-fotos').replaceChildren(...fotos.map(({ b, f }) =>
        // Galería "justificada": cada foto crece en proporción a su ancho/alto,
        // así las filas quedan parejas sin recortar y se leen en orden cronológico.
        el('figure', { class: 'foto-banda', style: `--r:${(f.ancho / f.alto || 1.4).toFixed(3)}` },
          el('a', { href: '#banda-' + b.id, 'aria-label': `Ver la ficha de ${b.nombre}` },
            RR.imagen(f.archivo, RR.altFoto(b, f), null, f.ancho, f.alto)),
          el('figcaption', {},
            el('a', { href: '#banda-' + b.id, class: 'foto-banda-nombre' }, b.nombre),
            el('span', { class: 'foto-banda-pie' }, f.pie || f.anio)))));
      document.querySelector('.portada-fotos').hidden = fotos.length === 0;
      if (fotos.length) {
        const primera = fotos[0], ultima = fotos[fotos.length - 1];
        document.getElementById('fotos-bajada').textContent =
          `${fotos.length} fotos, de ${primera.b.nombre} en ${primera.f.anio} a ${ultima.b.nombre} en ${ultima.f.anio}. Tocá una para ver la ficha de la banda.`;
      }
      this.iniciado = true;
    },
  };
})(window.RR);
