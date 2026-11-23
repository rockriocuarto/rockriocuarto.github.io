/* ==========================================================================
   grafos.js — algoritmos de grafos escritos a mano (sin librerías) para que
   se puedan leer y modificar. Cytoscape sólo se usa para DIBUJAR.

   Trabajamos con el grafo bipartito músico–banda:
     - nodos "m:<id>" para músicos y "b:<id>" para bandas
     - una arista entre un músico y cada banda en la que tocó
   Un camino entre dos músicos alterna siempre músico → banda → músico...
   ========================================================================== */
(function (RR) {
  'use strict';

  /**
   * Lista de adyacencia del grafo bipartito.
   * @returns {Map<string, Set<string>>}
   */
  RR.grafoBipartito = function (datos) {
    const adj = new Map();
    const agregar = (a, b) => {
      if (!adj.has(a)) adj.set(a, new Set());
      adj.get(a).add(b);
    };
    for (const b of datos.bandas) adj.set('b:' + b.id, new Set());
    for (const m of datos.musicos) adj.set('m:' + m.id, new Set());
    for (const mem of datos.membresias) {
      agregar('m:' + mem.musico, 'b:' + mem.banda);
      agregar('b:' + mem.banda, 'm:' + mem.musico);
    }
    return adj;
  };

  /**
   * Búsqueda en anchura (BFS): devuelve el camino más corto entre dos nodos,
   * como lista de nodos [origen, ..., destino], o null si no hay camino.
   * Como todas las aristas "pesan" lo mismo, BFS garantiza el mínimo.
   */
  RR.caminoMasCorto = function (adj, origen, destino) {
    if (origen === destino) return [origen];
    const previo = new Map([[origen, null]]); // también sirve como "visitados"
    const cola = [origen];
    for (let i = 0; i < cola.length; i++) {   // usar un índice evita el costo de shift()
      const actual = cola[i];
      for (const vecino of adj.get(actual) || []) {
        if (previo.has(vecino)) continue;
        previo.set(vecino, actual);
        if (vecino === destino) {
          // reconstruir el camino yendo hacia atrás
          const camino = [destino];
          let p = actual;
          while (p !== null) { camino.push(p); p = previo.get(p); }
          return camino.reverse();
        }
        cola.push(vecino);
      }
    }
    return null;
  };

  /**
   * BFS completo desde un nodo: distancia (en saltos) a cada nodo alcanzable.
   * @returns {Map<string, number>}
   */
  RR.distancias = function (adj, origen) {
    const dist = new Map([[origen, 0]]);
    const cola = [origen];
    for (let i = 0; i < cola.length; i++) {
      const u = cola[i];
      for (const v of adj.get(u) || []) {
        if (!dist.has(v)) { dist.set(v, dist.get(u) + 1); cola.push(v); }
      }
    }
    return dist;
  };

  /**
   * Componentes conexas: grupos de nodos alcanzables entre sí.
   * @returns {Array<Set<string>>} ordenadas de mayor a menor
   */
  RR.componentes = function (adj) {
    const visto = new Set();
    const comps = [];
    for (const inicio of adj.keys()) {
      if (visto.has(inicio)) continue;
      const comp = new Set([inicio]);
      const pila = [inicio];
      visto.add(inicio);
      while (pila.length) {
        const u = pila.pop();
        for (const v of adj.get(u)) {
          if (!visto.has(v)) { visto.add(v); comp.add(v); pila.push(v); }
        }
      }
      comps.push(comp);
    }
    return comps.sort((a, b) => b.size - a.size);
  };

  /**
   * Centralidad de intermediación (algoritmo de Brandes, 2001).
   * Mide por cuántos caminos más cortos entre otros pares pasa cada nodo:
   * los músicos con valor alto son "puentes" entre escenas.
   * Complejidad O(V·E): con ~700 nodos tarda unos milisegundos.
   * @returns {Map<string, number>}
   */
  RR.intermediacion = function (adj) {
    const C = new Map([...adj.keys()].map(k => [k, 0]));
    for (const s of adj.keys()) {
      const pila = [];
      const pred = new Map();
      const sigma = new Map([[s, 1]]);   // cantidad de caminos más cortos desde s
      const dist = new Map([[s, 0]]);
      const cola = [s];
      for (let i = 0; i < cola.length; i++) {
        const v = cola[i];
        pila.push(v);
        for (const w of adj.get(v)) {
          if (!dist.has(w)) { dist.set(w, dist.get(v) + 1); cola.push(w); }
          if (dist.get(w) === dist.get(v) + 1) {
            sigma.set(w, (sigma.get(w) || 0) + sigma.get(v));
            if (!pred.has(w)) pred.set(w, []);
            pred.get(w).push(v);
          }
        }
      }
      const delta = new Map();
      while (pila.length) {
        const w = pila.pop();
        for (const v of pred.get(w) || []) {
          const dv = (delta.get(v) || 0) + (sigma.get(v) / sigma.get(w)) * (1 + (delta.get(w) || 0));
          delta.set(v, dv);
        }
        if (w !== s) C.set(w, C.get(w) + (delta.get(w) || 0));
      }
    }
    // grafo no dirigido: cada par se contó dos veces
    for (const [k, v] of C) C.set(k, v / 2);
    return C;
  };
})(window.RR);
