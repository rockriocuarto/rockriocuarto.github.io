/* ==========================================================================
   vista-caminos.js — grados de separación entre músicos y estadísticas de
   alcanzabilidad de la red (componentes, intermediación, diámetro).
   ========================================================================== */
(function (RR) {
  'use strict';
  const { el } = RR;
  let adj = null;
  const porNombre = new Map();   // texto mostrado en el buscador -> id
  let ultimoCamino = null;

  function prepararLista() {
    const d = RR.datos;
    const lista = document.getElementById('lista-musicos');
    const opciones = [];
    for (const m of [...d.musicos].sort((a, b) => RR.comparar(a.nombre, b.nombre))) {
      let txt = RR.nombreMusico(m);
      if (porNombre.has(txt)) txt += ` [${m.id}]`;
      porNombre.set(txt, m.id);
      opciones.push(el('option', { value: txt }));
    }
    lista.replaceChildren(...opciones);
  }
  const textoDe = id => [...porNombre].find(([, v]) => v === id)[0];

  function buscar(idA, idB) {
    const d = RR.datos;
    const res = document.getElementById('resultado-camino');
    const camino = RR.caminoMasCorto(adj, 'm:' + idA, 'm:' + idB);
    const A = d.musico.get(idA), B = d.musico.get(idB);
    if (!camino) {
      ultimoCamino = null;
      res.replaceChildren(el('p', { class: 'resumen-camino' }, `No hay ningún camino entre ${A.nombre} y ${B.nombre}.`),
        el('p', {}, 'Pertenecen a partes de la red que no comparten ningún músico. Puede ser un hueco del archivo: si conocés una conexión, escribinos a ', el('a', { href: 'mailto:' + RR.CONTACTO }, RR.CONTACTO), '.'));
      return;
    }
    ultimoCamino = camino;
    const nBandas = (camino.length - 1) / 2;
    const pasos = [];
    camino.forEach((nodo, i) => {
      if (i > 0) pasos.push(el('li', { 'aria-hidden': 'true' }, el('span', { class: 'union' })));
      const [tipo, id] = [nodo.slice(0, 1), nodo.slice(2)];
      if (tipo === 'm') {
        pasos.push(el('li', {}, el('a', { class: 'paso', href: '#musico-' + id }, d.musico.get(id).nombre)));
      } else {
        const b = d.banda.get(id);
        // en qué años coincidieron los dos músicos vecinos en esta banda
        const ant = camino[i - 1].slice(2), sig = camino[i + 1].slice(2);
        const ya = new Set(d.porBanda.get(id).find(m => m.musico === ant).anios);
        const comunes = d.porBanda.get(id).find(m => m.musico === sig).anios.filter(y => ya.has(y));
        const txt = comunes.length ? `juntos en ${RR.rango(comunes[0], comunes[comunes.length - 1])}` : RR.rango(b.desde, b.hasta);
        pasos.push(el('li', {}, el('a', { class: 'paso banda', href: '#banda-' + id }, b.nombre, el('span', { class: 'anios' }, txt))));
      }
    });
    res.replaceChildren(
      el('p', { class: 'resumen-camino' }, idA === idB ? 'Es la misma persona.' :
        [`${A.nombre} y ${B.nombre} están a `, el('strong', {}, RR.plural(nBandas, 'banda', 'bandas')), ' de distancia.']),
      el('ol', { class: 'camino', 'aria-label': 'Camino más corto' }, pasos),
      el('p', {}, el('button', { type: 'button', class: 'boton secundario', onclick: verEnGrafo }, 'Ver el camino en el grafo de músicos')));
  }

  function verEnGrafo() {
    RR.caminoPendiente = ultimoCamino;
    location.hash = 'musicos';
  }

  function estadisticas() {
    const d = RR.datos;
    const cont = document.getElementById('caminos-stats');
    const comps = RR.componentes(adj);
    const gigante = comps[0];
    const bandasG = [...gigante].filter(n => n[0] === 'b').length;
    const musicosG = gigante.size - bandasG;
    const aisladas = d.bandas.filter(b => d.conexiones.get(b.id).size === 0);

    // Intermediación: sólo nos interesan los músicos
    const C = RR.intermediacion(adj);
    const top = [...C].filter(([k]) => k[0] === 'm').sort((a, b) => b[1] - a[1]).slice(0, 10);
    const max = top[0][1];

    // Diámetro aproximado: el par de músicos más alejado dentro de la red principal
    let lejos = { dist: 0 };
    for (const n of gigante) {
      if (n[0] !== 'm') continue;
      for (const [v, dist] of RR.distancias(adj, n)) {
        if (v[0] === 'm' && dist > lejos.dist) lejos = { dist, a: n.slice(2), b: v.slice(2) };
      }
    }

    const masBandas = [...d.musicos].sort((a, b) => d.porMusico.get(b.id).length - d.porMusico.get(a.id).length).slice(0, 10);

    cont.replaceChildren(
      el('section', {},
        el('h2', {}, 'Una sola red'),
        el('p', {}, `${bandasG} de las ${d.bandas.length} bandas y ${musicosG} de los ${d.musicos.length} músicos forman una única red: desde cualquiera de ellos se puede llegar a cualquier otro saltando de banda en banda. ${RR.plural(aisladas.length, 'banda no comparte', 'bandas no comparten')} músicos con ninguna otra.`),
        el('p', {}, `Los dos músicos más alejados de esa red, ${d.musico.get(lejos.a).nombre} y ${d.musico.get(lejos.b).nombre}, están a ${lejos.dist / 2} bandas de distancia.`),
        el('button', { type: 'button', class: 'boton secundario', onclick: () => prefijarPar(lejos.a, lejos.b) }, 'Ver ese camino')),
      el('section', {},
        el('h2', {}, 'Los puentes'),
        el('p', {}, 'Músicos por los que pasan más caminos cortos entre otros pares (centralidad de intermediación). Si se los quitara, la red quedaría más fragmentada.'),
        el('ol', { class: 'ranking' }, top.map(([k, v]) => el('li', {},
          el('span', {}, RR.enlaceMusico(k.slice(2)), el('span', { class: 'barra', style: `width:${(v / max) * 100}%` })),
          el('span', { class: 'dato' }, RR.plural(d.porMusico.get(k.slice(2)).length, 'banda', 'bandas')))))),
      el('section', {},
        el('h2', {}, 'Los que más tocaron'),
        el('p', {}, 'Músicos con más bandas distintas en el archivo. No siempre coinciden con los puentes: importa también qué tan distintas son esas bandas entre sí.'),
        el('ol', { class: 'ranking' }, masBandas.map(m => el('li', {},
          el('span', {}, RR.enlaceMusico(m.id)),
          el('span', { class: 'dato' }, RR.plural(d.porMusico.get(m.id).length, 'banda', 'bandas')))))),
      el('section', {},
        el('h2', {}, 'Bandas sin conexiones'),
        el('p', {}, 'Según el archivo, ninguno de sus integrantes tocó en otra banda registrada.'),
        el('p', {}, aisladas.flatMap((b, i) => [i ? ', ' : '', RR.enlaceBanda(b.id)]), '.')));
  }

  function prefijarPar(a, b) {
    document.getElementById('camino-a').value = textoDe(a);
    document.getElementById('camino-b').value = textoDe(b);
    buscar(a, b);
    document.getElementById('resultado-camino').scrollIntoView({ behavior: RR.reducirMovimiento() ? 'auto' : 'smooth', block: 'center' });
  }

  RR.caminos = {
    iniciado: false,
    pendiente: null,
    iniciar() {
      if (!this.iniciado) {
        adj = RR.grafoBipartito(RR.datos);
        prepararLista();
        const form = document.getElementById('form-caminos');
        const ia = document.getElementById('camino-a'), ib = document.getElementById('camino-b');
        const validar = inp => { inp.setCustomValidity(porNombre.has(inp.value) ? '' : 'Elegí un nombre de la lista'); };
        ia.addEventListener('input', () => validar(ia));
        ib.addEventListener('input', () => validar(ib));
        form.addEventListener('submit', ev => {
          ev.preventDefault();
          validar(ia); validar(ib);
          if (!form.reportValidity()) return;
          buscar(porNombre.get(ia.value), porNombre.get(ib.value));
        });
        document.getElementById('camino-azar').addEventListener('click', () => {
          // dos músicos al azar de la red principal, de décadas distintas si se puede
          const g = RR.componentes(adj)[0];
          const ms = [...g].filter(n => n[0] === 'm').map(n => n.slice(2));
          const a = ms[Math.floor(Math.random() * ms.length)];
          const lejanos = ms.filter(x => Math.abs(RR.datos.musico.get(x).desde - RR.datos.musico.get(a).desde) > 15);
          const pool = lejanos.length ? lejanos : ms;
          prefijarPar(a, pool[Math.floor(Math.random() * pool.length)]);
        });
        estadisticas();
        this.iniciado = true;
        // ejemplo inicial: de la primera generación beat a los dos mil
        if (!this.pendiente) prefijarParSilencioso('victor-pocho-alturria', 'natalia-lunardi');
      }
      if (this.pendiente) { ia_prefijar(this.pendiente); this.pendiente = null; }
    },
    /** Abre la vista con un músico ya cargado en "Desde". */
    prefijar(id) { this.pendiente = id; },
  };

  function prefijarParSilencioso(a, b) {
    if (!RR.datos.musico.has(a) || !RR.datos.musico.has(b)) return;
    document.getElementById('camino-a').value = textoDe(a);
    document.getElementById('camino-b').value = textoDe(b);
    buscar(a, b);
  }
  function ia_prefijar(id) {
    const ia = document.getElementById('camino-a'), ib = document.getElementById('camino-b');
    ia.value = textoDe(id);
    ib.value = '';
    document.getElementById('resultado-camino').replaceChildren();
    ib.focus();
  }
})(window.RR);
