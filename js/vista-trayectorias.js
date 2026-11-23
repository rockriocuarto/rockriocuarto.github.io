/* ==========================================================================
   vista-trayectorias.js — líneas de tiempo dibujadas en SVG "a mano".
   Modo músicos: una fila por músico con tres o más bandas; cada tramo es
   una banda. Si en un mismo año tocó en dos bandas, la fila se divide en
   carriles (asignación voraz de intervalos).
   Modo bandas: una fila por banda con los años en que aparece en el archivo.
   ========================================================================== */
(function (RR) {
  'use strict';
  const { svg } = RR;
  const DESDE = RR.ANIO_INICIO - 1, HASTA = RR.ANIO_FIN + 1;
  let modo = 'musicos';

  /** Asigna cada intervalo [a,b] al primer carril libre. Devuelve [{...item, carril}] y la cantidad de carriles. */
  function carriles(items) {
    const fin = [];
    const orden = [...items].sort((x, y) => x.a - y.a);
    for (const it of orden) {
      let c = fin.findIndex(f => f < it.a);
      if (c === -1) { c = fin.length; fin.push(it.b); } else fin[c] = it.b;
      it.carril = c;
    }
    return { items: orden, n: Math.max(1, fin.length) };
  }

  function filas() {
    const d = RR.datos;
    if (modo === 'bandas') {
      return d.bandas.map(b => {
        const tramos = [];
        for (const y of b.anios) {
          const ult = tramos[tramos.length - 1];
          if (ult && ult.b === y - 1) ult.b = y; else tramos.push({ a: y, b: y });
        }
        return { tipo: 'banda', id: b.id, nombre: b.nombre, items: tramos.map(t => ({ ...t, banda: b.id, carril: 0 })), n: 1 };
      });
    }
    return d.musicos
      .filter(m => d.porMusico.get(m.id).length >= 3)
      .sort((a, b) => a.desde - b.desde || RR.comparar(a.nombre, b.nombre))
      .map(m => {
        const items = d.porMusico.get(m.id).flatMap(mem => mem.periodos.map(([a, b]) => ({ a, b, banda: mem.banda, invitado: mem.invitado })));
        const r = carriles(items);
        return { tipo: 'musico', id: m.id, nombre: m.nombre, items: r.items, n: r.n };
      });
  }

  function dibujar() {
    const cont = document.getElementById('trayectorias');
    const W = Math.max(760, cont.clientWidth);
    const izq = modo === 'bandas' ? 210 : 190, der = 16, arriba = 54;
    const carril = modo === 'bandas' ? 14 : 18, sep = 6;
    const datos = filas();
    const x = y => izq + ((y - DESDE) / (HASTA - DESDE)) * (W - izq - der);
    let alto = arriba;
    for (const f of datos) { f.y = alto; alto += f.n * carril + sep; }
    alto += 10;

    const s = svg('svg', { class: 'tray-svg', width: W, height: alto, viewBox: `0 0 ${W} ${alto}`, role: 'img',
      'aria-label': modo === 'bandas' ? 'Línea de tiempo de todas las bandas' : 'Trayectorias de los músicos con tres o más bandas' });

    // eje: décadas y años
    const eje = svg('g', { class: 'eje' });
    for (let y = RR.ANIO_INICIO; y <= RR.ANIO_FIN; y++) {
      const dec = y % 10 === 0;
      eje.append(svg('line', { x1: x(y), x2: x(y), y1: arriba - 8, y2: alto, 'stroke-width': dec ? 1.2 : 0.5, opacity: dec ? 1 : 0.5 }));
      if (y === RR.PRELIMINAR_DESDE) {
        // franja que marca el período con datos preliminares
        eje.append(svg('rect', { x: x(y), y: arriba - 8, width: x(RR.ANIO_FIN + 1) - x(y), height: alto, fill: RR.css('--papel-2'), opacity: 0.6 }));
        eje.append(svg('text', { x: x(y) + 4, y: arriba - 30, 'text-anchor': 'start', class: 'eje-preliminar' }, 'Datos preliminares →'));
      }
      if (dec || y === RR.ANIO_INICIO || y === RR.ANIO_FIN) eje.append(svg('text', { x: x(y), y: arriba - 14, 'text-anchor': 'middle' }, y));
    }
    s.append(eje);

    // hitos
    for (const h of RR.datos.hitos) {
      if (h.anio < DESDE) continue;
      const c = svg('circle', { class: 'hito-marca', cx: x(h.anio) + 4, cy: 12, r: 7, tabindex: 0 });
      const mostrar = ev => RR.tooltip.mostrar(`<strong>${h.anio}: ${RR.escapar(h.titulo)}</strong><br>${RR.escapar(h.texto)}`, ev.clientX || c.getBoundingClientRect().x, ev.clientY || c.getBoundingClientRect().y);
      c.addEventListener('mouseenter', mostrar);
      c.addEventListener('focus', mostrar);
      c.addEventListener('mouseleave', RR.tooltip.ocultar);
      c.addEventListener('blur', RR.tooltip.ocultar);
      s.append(c);
    }

    const d = RR.datos;
    for (const f of datos) {
      const g = svg('g');
      const h = f.n * carril;
      g.append(svg('rect', { class: 'fondo-fila', x: 0, y: f.y - 2, width: W, height: h + 4, fill: 'transparent' }));
      const nombre = svg('text', { class: 'fila-nombre', x: izq - 10, y: f.y + Math.min(h, carril) / 2 + 4, 'text-anchor': 'end', tabindex: 0, role: 'link' }, f.nombre.length > 26 ? f.nombre.slice(0, 25) + '…' : f.nombre);
      const ir = () => { location.hash = f.tipo + '-' + f.id; };
      nombre.addEventListener('click', ir);
      nombre.addEventListener('keydown', e => { if (e.key === 'Enter') ir(); });
      g.append(nombre);
      for (const it of f.items) {
        const b = d.banda.get(it.banda);
        const x0 = x(it.a) + 1, x1 = x(it.b + 1) - 1, yy = f.y + it.carril * carril;
        const r = svg('rect', { class: 'tramo', x: x0, y: yy, width: Math.max(3, x1 - x0), height: carril - 3, rx: 2,
          fill: RR.colorDecada(b.desde), opacity: it.invitado ? 0.45 : 0.95 });
        r.addEventListener('mousemove', ev => RR.tooltip.mostrar(`<strong>${RR.escapar(b.nombre)}</strong><br>${RR.rango(it.a, it.b)}${it.invitado ? ', como invitado' : ''}`, ev.clientX, ev.clientY));
        r.addEventListener('mouseleave', RR.tooltip.ocultar);
        r.addEventListener('click', () => { location.hash = 'banda-' + b.id; });
        g.append(r);
        // etiqueta dentro del tramo si entra
        if (modo === 'musicos' && x1 - x0 > b.nombre.length * 6.2 + 8) {
          g.append(svg('text', { class: 'tramo-etiqueta', x: x0 + 5, y: yy + carril - 7 }, b.nombre));
        }
      }
      s.append(g);
    }
    cont.replaceChildren(s);
  }

  RR.vistaTrayectorias = {
    iniciado: false,
    iniciar() {
      if (!this.iniciado) {
        document.querySelectorAll('input[name="modo-tray"]').forEach(r =>
          r.addEventListener('change', () => { modo = r.value; dibujar(); }));
        window.addEventListener('resize', RR.debounce(() => { if (!document.getElementById('vista-trayectorias').hidden) dibujar(); }, 200));
        this.iniciado = true;
      }
      dibujar();
    },
    reestilar() { if (this.iniciado) dibujar(); },
  };
})(window.RR);
