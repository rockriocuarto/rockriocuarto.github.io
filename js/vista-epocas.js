/* ==========================================================================
   vista-epocas.js — relato por décadas con hitos, y la página "Acerca"
   (fuentes, cómo se armaron los datos, cómo colaborar).
   ========================================================================== */
(function (RR) {
  'use strict';
  const { el } = RR;

  RR.vistaEpocas = {
    iniciado: false,
    iniciar() {
      if (this.iniciado) return;
      const d = RR.datos;
      const cont = document.getElementById('epocas');
      const nodos = [
        el('div', { class: 'encabezado-vista' },
          el('h1', {}, 'Épocas'),
          el('p', { class: 'bajada' }, 'Seis décadas de rock en la ciudad, contadas a partir de los testimonios reunidos por Fernando Aguirre y Darío Bartoccioni y de un archivo preliminar de los años recientes.'))];
      for (const ep of d.epocas) {
        const nacen = d.bandas.filter(b => b.desde >= ep.desde && b.desde <= ep.hasta);
        const activas = d.bandas.filter(b => b.anios.some(y => y >= ep.desde && y <= ep.hasta));
        const hitos = d.hitos.filter(h => h.anio >= ep.desde - (ep.id === '60' ? 2 : 0) && h.anio <= ep.hasta);
        const color = ep.preliminar ? RR.css('--d2010') : RR.colorDecada(ep.desde < 1970 ? 1960 : ep.desde);
        nodos.push(el('article', { class: 'epoca' + (ep.preliminar ? ' epoca-preliminar' : ''), style: `--color-epoca:${color}`, id: 'epoca-' + ep.id },
          el('div', { class: 'epoca-numero', 'aria-hidden': 'true' }, ep.numero || ep.id),
          el('div', {},
            el('h2', {}, ep.titulo.replace(/\s*\(información preliminar\)/, ''), ep.preliminar ? el('span', { class: 'etiqueta-preliminar' }, 'preliminar') : null),
            el('p', { class: 'texto' }, ep.texto),
            el('p', { class: 'cifras' }, `${RR.plural(nacen.length, 'banda nueva', 'bandas nuevas')}, ${RR.plural(activas.length, 'activa', 'activas')} en el período (${ep.desde}–${ep.hasta})`),
            el('ul', { class: 'bandas-epoca' }, nacen.map(b => el('li', {}, RR.enlaceBanda(b.id)))),
            hitos.length ? el('ul', { class: 'hitos', 'aria-label': 'Hitos' }, hitos.map(h => el('li', {},
              el('span', { class: 'hito-anio' }, h.anio), el('span', { class: 'hito-titulo' }, h.titulo),
              el('p', {}, h.texto)))) : null)));
      }
      if (!d.bandas.some(b => b.anios.includes(1990))) {
        nodos.push(el('p', { class: 'encabezado-vista vacio' }, 'El archivo no registra bandas para 1990: es un hueco entre los dos libros que vale la pena investigar.'));
      }
      cont.replaceChildren(...nodos);
      this.iniciado = true;
    },
  };

  /** Enlace a una red social, con el nombre de la red como etiqueta. */
  function enlaceRed(r) {
    return el('li', {}, el('span', { class: 'red-tipo' }, r.tipo),
      el('a', { href: r.url, target: '_blank', rel: 'noopener' }, r.texto));
  }

  function tarjetaAutor(a) {
    return el('figure', { class: 'autor' },
      RR.imagen(a.foto, `Foto de ${a.nombre}`, 'autor-foto', 600, 600),
      el('figcaption', {},
        el('span', { class: 'autor-nombre' }, a.nombre),
        el('ul', { class: 'redes' },
          el('li', {}, el('span', { class: 'red-tipo' }, 'Correo'), el('a', { href: 'mailto:' + a.email }, a.email)),
          a.redes.map(enlaceRed))));
  }

  RR.vistaAcerca = {
    iniciado: false,
    iniciar() {
      if (this.iniciado) return;
      const d = RR.datos;
      const conEntrevista = d.musicos.filter(m => m.entrevista);
      const correo = () => el('a', { href: 'mailto:' + RR.CONTACTO }, RR.CONTACTO);
      const cont = document.getElementById('acerca');
      cont.replaceChildren(el('div', { class: 'acerca' },
        el('h1', {}, 'Acerca de este sitio'),
        el('p', { class: 'bajada' }, `Un mapa de quién tocó con quién en el rock de Río Cuarto, desde los primeros grupos beat de ${RR.ANIO_INICIO} hasta hoy.`),

        el('h2', {}, 'En números'),
        el('dl', {},
          el('dt', {}, d.bandas.length), el('dd', {}, 'bandas registradas'),
          el('dt', {}, d.musicos.length), el('dd', {}, 'músicos y músicas'),
          el('dt', {}, d.membresias.length), el('dd', {}, 'pasos de una persona por una banda'),
          el('dt', {}, conEntrevista.length), el('dd', {}, 'músicos con entrevista publicada')),

        el('h2', {}, 'Un proyecto de extensión universitaria'),
        el('p', {}, 'La construcción de este sitio es parte de un proyecto de extensión del Departamento de Computación de la Facultad de Ciencias Exactas, Físico-Químicas y Naturales de la Universidad Nacional de Río Cuarto, que busca contribuir con técnicas de almacenamiento, visualización y consulta de información a proyectos culturales de impacto local y regional.'),

        el('h2', {}, 'Fuentes'),
        ...d.fuentes.map(f => el('p', { class: 'fuente-libro' }, el('cite', {}, f.titulo), `. ${f.autores}. ${f.editorial}. ${f.detalle}`)),
        el('p', {}, `Las formaciones, años y estilos salen de los archivos de bandas del rock riocuartense reunidos por Fernando Aguirre y Darío Bartoccioni. La información posterior a ${RR.PRELIMINAR_DESDE - 1} es preliminar y está en revisión. Los textos de las fichas son resúmenes de las entrevistas publicadas en los libros, no citas textuales: para leer los testimonios completos, consultá los libros.`),

        el('h2', {}, 'Los autores'),
        el('p', {}, 'Los libros y archivos en los que se basa este sitio son obra de:'),
        el('div', { class: 'autores' }, d.autores.autores.map(tarjetaAutor)),

        el('h2', {}, `${d.autores.proyecto.nombre} en las redes`),
        el('p', {}, 'Para seguir el proyecto de los libros:'),
        el('ul', { class: 'redes' }, d.autores.proyecto.redes.map(enlaceRed)),

        el('h2', {}, 'Contacto'),
        el('p', {}, 'Si encontrás imprecisiones en la información del sitio o algún otro problema, escribinos a ', correo(), '. Para consultas sobre los libros, podés escribirles directamente a sus autores.')));
      this.iniciado = true;
    },
  };
})(window.RR);
