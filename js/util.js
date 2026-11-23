/* ==========================================================================
   util.js — funciones de ayuda compartidas por todas las vistas.
   Todo el código del sitio cuelga del objeto global RR ("Rock Riocuartense")
   para no ensuciar el espacio global y no necesitar un empaquetador.
   ========================================================================== */
window.RR = window.RR || {};

(function (RR) {
  'use strict';

  /** Crea un elemento DOM: el('a', {href: '#x', class: 'y'}, 'texto', otroNodo) */
  RR.el = function (tag, attrs, ...hijos) {
    const nodo = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v === null || v === undefined || v === false) continue;
      if (k === 'class') nodo.className = v;
      else if (k.startsWith('on') && typeof v === 'function') nodo.addEventListener(k.slice(2), v);
      else if (k === 'html') nodo.innerHTML = v;
      else nodo.setAttribute(k, v === true ? '' : v);
    }
    for (const h of hijos.flat()) {
      if (h === null || h === undefined || h === false) continue;
      nodo.append(h instanceof Node ? h : document.createTextNode(String(h)));
    }
    return nodo;
  };

  /** Crea un elemento SVG con atributos. */
  RR.svg = function (tag, attrs, ...hijos) {
    const nodo = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v === null || v === undefined) continue;
      nodo.setAttribute(k, v);
    }
    for (const h of hijos.flat()) {
      if (h === null || h === undefined) continue;
      nodo.append(h instanceof Node ? h : document.createTextNode(String(h)));
    }
    return nodo;
  };

  /** Lee una variable CSS del tema actual (los colores cambian en modo oscuro). */
  RR.css = function (nombre) {
    return getComputedStyle(document.documentElement).getPropertyValue(nombre).trim();
  };

  /** Color asociado a la década de un año (1965 → --d1960). */
  RR.colorDecada = function (anio) {
    const d = Math.min(2020, Math.max(1960, Math.floor(anio / 10) * 10));
    return RR.css('--d' + d);
  };

  /** ¿Está activo el tema oscuro? */
  RR.oscuro = () => document.documentElement.dataset.theme === 'dark' ||
    (document.documentElement.dataset.theme !== 'light' && window.matchMedia('(prefers-color-scheme: dark)').matches);

  /** Período que cubre el sitio. Para extenderlo alcanza con cambiar ANIO_FIN. */
  RR.ANIO_INICIO = 1965;
  RR.ANIO_FIN = 2026;
  /** Desde este año los datos provienen de un archivo todavía en revisión. */
  RR.PRELIMINAR_DESDE = 2006;
  RR.CONTACTO = 'rockrioiv@dc.exa.unrc.edu.ar';

  RR.DECADAS = [1960, 1970, 1980, 1990, 2000, 2010, 2020];
  /** "los 60", "los 2000", "los 2010"... */
  RR.nombreDecada = d => 'los ' + (d < 2000 ? String(d).slice(2) : d);

  /** "1983–1997" o "1984" si empieza y termina el mismo año. */
  RR.rango = (a, b) => a === b ? String(a) : `${a}–${b}`;

  /** Une una lista en castellano: ["a","b","c"] → "a, b y c". */
  RR.enumerar = function (lista) {
    if (lista.length <= 1) return lista.join('');
    return lista.slice(0, -1).join(', ') + ' y ' + lista[lista.length - 1];
  };

  RR.plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;

  /** Comparación alfabética que ignora tildes. */
  RR.comparar = (a, b) => a.localeCompare(b, 'es', { sensitivity: 'base' });

  /** Normaliza texto para búsquedas: sin tildes, sin comillas, minúsculas. */
  RR.normalizar = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[“”"«»]/g, '').toLowerCase().trim();

  RR.debounce = function (fn, ms) {
    let t;
    return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), ms); };
  };

  RR.reducirMovimiento = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Tooltip compartido ---------- */
  RR.tooltip = {
    mostrar(html, x, y) {
      const t = document.getElementById('tooltip');
      t.innerHTML = html;
      t.hidden = false;
      const r = t.getBoundingClientRect();
      const px = Math.min(x + 14, window.innerWidth - r.width - 8);
      const py = y + 16 + r.height > window.innerHeight ? y - r.height - 12 : y + 16;
      t.style.left = px + 'px';
      t.style.top = py + 'px';
    },
    ocultar() { document.getElementById('tooltip').hidden = true; }
  };

  RR.escapar = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* ---------- Afiche generativo ----------
     Mientras no haya fotos, cada banda tiene un "afiche" de dos tintas
     generado a partir de su nombre: siempre el mismo para la misma banda. */
  function hash(s) {
    let h = 2166136261;
    for (const c of s) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  RR.afiche = function (banda) {
    const h = hash(banda.id);
    const azul = RR.css('--azul'), rosa = RR.css('--rosa-fluo'), papel = RR.css('--papel-2');
    const W = 400, H = 220;
    const s = RR.svg('svg', { viewBox: `0 0 ${W} ${H}`, class: 'afiche', role: 'img', 'aria-label': `Afiche ilustrativo de ${banda.nombre}` });
    s.append(RR.svg('rect', { width: W, height: H, fill: papel }));
    // en papel claro las tintas se multiplican; en fondo oscuro se suman (como luz)
    const mezcla = RR.oscuro() ? 'screen' : 'multiply';
    const g1 = RR.svg('g', { fill: azul, opacity: 0.9, style: `mix-blend-mode: ${mezcla}` });
    const g2 = RR.svg('g', { fill: rosa, opacity: 0.85, style: `mix-blend-mode: ${mezcla}` });
    // formas: círculos y franjas cuya posición depende del hash
    const n = 3 + (h % 3);
    for (let i = 0; i < n; i++) {
      const v = hash(banda.id + i);
      const cx = v % W, cy = (v >>> 8) % H, r = 30 + (v >>> 16) % 70;
      (i % 2 ? g2 : g1).append(RR.svg('circle', { cx, cy, r }));
    }
    const franja = (h >>> 4) % 2 === 0;
    if (franja) g2.append(RR.svg('rect', { x: 0, y: (h >>> 6) % (H - 40), width: W, height: 22 + (h % 18) }));
    s.append(g1, g2);
    // iniciales con desfase de registro
    const ini = banda.nombre.replace(/^(The|Los|Las|La|El|Grupo)\s+/i, '').replace(/[^\p{L}\p{N} ]/gu, '')
      .split(/\s+/).filter(Boolean).slice(0, 2).map(p => p[0]).join('').toUpperCase() || '·';
    const attrs = { x: 24, y: H - 28, 'font-family': 'Big Shoulders Display, Impact, sans-serif', 'font-weight': 900, 'font-size': 120 };
    s.append(RR.svg('text', { ...attrs, x: 30, y: H - 24, fill: rosa, opacity: 0.9 }, ini));
    s.append(RR.svg('text', { ...attrs, fill: RR.css('--tinta') }, ini));
    s.append(RR.svg('text', { x: W - 16, y: 30, 'text-anchor': 'end', 'font-family': 'Big Shoulders Display, Impact, sans-serif', 'font-weight': 700, 'font-size': 26, fill: RR.css('--tinta') }, RR.rango(banda.desde, banda.hasta)));
    return s;
  };

  /** Tira de años de todo el período con los años activos marcados. */
  RR.tiraAnios = function (anios, color) {
    const desde = RR.ANIO_INICIO, hasta = RR.ANIO_FIN, n = hasta - desde + 1;
    const W = 410, H = 26, w = W / n;
    const set = new Set(anios);
    const s = RR.svg('svg', { viewBox: `0 0 ${W} ${H}`, class: 'tira-anios', role: 'img', 'aria-label': 'Años en los que aparece en el archivo' });
    for (let i = 0; i < n; i++) {
      const y = desde + i;
      s.append(RR.svg('rect', { x: i * w + 0.5, y: 2, width: w - 1, height: 14, rx: 1,
        fill: set.has(y) ? color : RR.css('--papel-3') }));
    }
    for (const y of [desde, 1980, 1995, 2010, hasta]) {
      const ancla = y === desde ? 'start' : y === hasta ? 'end' : 'middle';
      const xx = y === desde ? 0 : y === hasta ? W : (y - desde) * w + w / 2;
      s.append(RR.svg('text', { x: xx, y: H, 'font-size': 9, 'text-anchor': ancla, fill: RR.css('--tinta-suave') }, y));
    }
    return s;
  };
})(window.RR);
