// Tercera pieza del motor: el cuaderno. Anota datos, hace cada paso con la
// calculadora (la fórmula que se muestra es la que se calcula), revisa que el
// reemplazo escrito dé lo mismo y guarda las comprobaciones por otro camino.
// Si algo no cierra, el cuaderno queda inválido y no sale ningún número.
import { evaluar, leerExpresion, margen, nombre, valorDe } from './cuentas.js';
import { ver } from './numeros.js';

export const G = 9.8;
const cerca = (a, b, tol = 1e-6) => Number.isFinite(a) && Number.isFinite(b) && Math.abs(a - b) <= tol * Math.max(1e-12, Math.abs(a), Math.abs(b)) + 1e-12;

/** Nombre de cada magnitud: [castellano, jopara]. */
export const QUE = {
  v: ['la velocidad', 'velocidad'], 'v-final': ['la velocidad final', 'velocidad final'], 'v-inicial': ['la velocidad inicial', 'velocidad inicial'], 'v-llegada': ['la velocidad al llegar abajo', 'velocidad og̃uahẽvo iguýpe'],
  'v-media': ['la velocidad media', 'velocidad media'], a: ['la aceleración', 'aceleración'], t: ['el tiempo', 'tiempo'], d: ['la distancia', 'distancia'], h: ['la altura', 'altura'],
  Hmax: ['la altura máxima', 'altura máxima'], alcance: ['el alcance', 'alcance'], F: ['la fuerza', 'fuerza'], 'F-neta': ['la fuerza neta', 'fuerza neta'], fr: ['la fuerza de rozamiento', 'fuerza de rozamiento'],
  N: ['la fuerza normal', 'fuerza normal'], P: ['el peso', 'peso'], m: ['la masa', 'masa'], mu: ['el coeficiente de rozamiento', 'coeficiente de rozamiento'], T: ['la tensión de la cuerda', 'tensión cuerda-pe'],
  W: ['el trabajo', 'trabajo'], Pot: ['la potencia', 'potencia'], Ec: ['la energía cinética', 'energía cinética'], Ep: ['la energía potencial', 'energía potencial'], Em: ['la energía mecánica', 'energía mecánica'],
  Ee: ['la energía elástica', 'energía elástica'], E: ['la energía', 'energía'], p: ['la presión', 'presión'], M: ['el momento de la fuerza', 'momento de la fuerza'], f: ['la frecuencia', 'frecuencia'],
  periodo: ['el período', 'período'], omega: ['la velocidad angular', 'velocidad angular'], 'v-tan': ['la velocidad tangencial', 'velocidad tangencial'], ac: ['la aceleración centrípeta', 'aceleración centrípeta'],
  Fc: ['la fuerza centrípeta', 'fuerza centrípeta'], vueltas: ['la cantidad de vueltas', 'mboy vueltapa'], angulo: ['el ángulo', 'ángulo'], rend: ['el rendimiento', 'rendimiento'], r: ['el radio', 'radio'],
  brazo: ['la distancia al apoyo', 'distancia apoyo-gui'], reacciones: ['lo que carga cada apoyo', 'mboýpa ohupi káda apoyo'], comp: ['las componentes de la velocidad', 'componentes de la velocidad'],
};

export class Cuaderno {
  constructor(l, tema, titulo) {
    Object.assign(this, { l, tema, titulo, v: {}, datos: [], pasos: [], resultados: [], usa: new Set(), sobra: [], supuestos: [], notas: [], pruebas: [], mal: null, contadores: false, relacion: false, maneja: new Set() });
    // «sen 37° = 0,6» dado en el enunciado: la cuenta usa ese valor.
    if (l?.trig) this.v.$trig = l.trig;
  }

  /** Dato del enunciado. `nota`: [es, gn] para aclarar («frena»). */
  dato(sim, q, unidad, { signo = 1, factor = 1, nota = null } = {}) {
    const valor = signo * q.si * factor;
    this.v[sim] = valor;
    this.usa.add(q);
    const original = q.compuesta ?? `${ver(q.valor)} ${q.unidad}`.trim();
    const igual = q.unidad === unidad || !unidad || (!q.unidad && !unidad);
    this.datos.push({ sim, valor, unidad, original: igual || q.supuesta ? null : original, supuesta: q.supuesta ?? false, nota, enunciado: true });
    return valor;
  }

  /** Valor que sale de las palabras («parte del reposo» → v₀ = 0). */
  fija(sim, valor, unidad, nota) {
    this.v[sim] = valor;
    this.datos.push({ sim, valor, unidad, original: null, nota });
    return valor;
  }

  /** Un dato que está en el enunciado y no hace falta. */
  sobraDato(q, es, gn) { this.usa.add(q); this.sobra.push([es, gn]); }

  usar(...qs) { for (const q of qs) if (q) this.usa.add(q); }

  tiene(...sims) { return sims.every(s => Number.isFinite(this.v[s])); }

  /** Cambia los símbolos de la fórmula por sus valores. */
  reemplazo(rhs) {
    const sims = Object.keys(this.v).filter(k => k !== '$trig').sort((a, b) => b.length - a.length).map(s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    const re = new RegExp(`(?<![A-Za-zÁ-úΑ-ωΔ_{])(?:${sims.join('|')})(?![A-Za-zÁ-úΑ-ω_{}0-9])`, 'g');
    return rhs.replace(re, (sim, pos) => {
      const valor = this.v[sim];
      const texto = `${ver(valor, 4)}${/^[θαβ]/.test(sim) ? '°' : ''}`;
      const despues = rhs[pos + sim.length];
      return valor < 0 && (despues === '²' || /[·+−/(]\s*$/.test(rhs.slice(0, pos))) ? `(${texto})` : / × 10/.test(texto) ? `(${texto})` : texto;
    });
  }

  /**
   * Paso del cuaderno: `sim = rhs`. Devuelve el valor o NaN (y marca el
   * cuaderno como inválido) si la cuenta no existe o el reemplazo no coincide.
   */
  paso(sim, rhs, unidad, { porque = null, formula = null, cifras = 2, guardar = true } = {}) {
    if (this.l?.pi) rhs = rhs.replace(/π/g, ver(this.l.pi, 4));
    const valor = evaluar(rhs, this.v);
    if (!Number.isFinite(valor)) { this.mal ??= `sin valor: ${sim} = ${rhs}`; return NaN; }
    const reemplazo = this.reemplazo(rhs);
    const arbol = leerExpresion(reemplazo);
    const escrito = valorDe(arbol, { $trig: this.v.$trig });
    if (!arbol || Math.abs(escrito - valor) > margen(arbol) * 1.5 + 2e-3 * Math.abs(valor) + 1e-9) { this.mal ??= `reemplazo distinto: ${sim} = ${reemplazo} (${escrito} ≠ ${valor})`; return NaN; }
    if (guardar) this.v[sim] = valor;
    // «t = 2 / 1» no se repite si ya se mostró el mismo paso.
    if (!this.pasos.some(p => p.sim === sim && p.formula === (formula ?? `${sim} = ${rhs}`))) this.pasos.push({ sim, formula: formula ?? `${sim} = ${rhs}`, reemplazo: `${sim} = ${reemplazo}`, valor, unidad, cifras, porque });
    return valor;
  }

  /** Marca una respuesta pedida. `que`: clave de QUE o [es, gn]. */
  resultado(sim, que, unidad, valor = this.v[sim], extra = {}) {
    if (!Number.isFinite(valor)) { this.mal ??= `resultado sin valor: ${sim}`; return; }
    if (!this.resultados.some(r => r.sim === sim && r.valor === valor)) this.resultados.push({ sim, que: Array.isArray(que) ? que : QUE[que] ?? [que, que], unidad, valor, ...extra });
  }

  supone(es, gn) { this.supuestos.push([es, gn]); }
  nota(es, gn) { this.notas.push([es, gn]); }

  /** Comprobación por otro camino: los dos números tienen que coincidir. */
  prueba(es, gn, a, b, tol = 1e-6) {
    // Con un seno redondeado o π = 3,14 el otro camino da casi lo mismo.
    if (cerca(a, b, this.v.$trig ? Math.max(tol, 0.03) : this.l?.pi ? Math.max(tol, 2e-3) : tol)) this.pruebas.push([es, gn]);
    else this.mal ??= `no coincide (${es}): ${a} ≠ ${b}`;
  }
}

/** Movimiento con aceleración constante, sumando de a tramitos (otro camino). */
export function simular(v0, a, t, n = 400) {
  const dt = t / n;
  let x = 0, v = v0;
  for (let i = 0; i < n; i += 1) { x += (v + a * dt / 2) * dt; v += a * dt; }
  return { x, v };
}

// Sin nada concreto que pedir no falta un dato: es un problema que no sabe comprobar.
export const falta = (tema, ...cosas) => (cosas.length ? { estado: 'falta', tema, cosas } : { estado: 'nose', tema });
export const duda = (tema, es, gn) => ({ estado: 'duda', tema, motivo: [es, gn] });
export const imposible = (tema, es, gn, extra = {}) => ({ estado: 'imposible', tema, motivo: [es, gn], ...extra });
export { cerca, nombre, ver };

/**
 * Encadena fórmulas hasta llegar a `objetivo` con la menor cantidad de pasos.
 * `tabla`: { símbolo: [[los que hacen falta], fórmula, porqué?] }.
 */
export function derivar(c, tabla, unidades, objetivo, opciones = {}) {
  if (c.tiene(objetivo)) return c.v[objetivo];
  const conocidos = new Set(Object.keys(c.v).filter(k => Number.isFinite(c.v[k])));
  const buscar = (sim, sabe, resto, camino) => {
    if (sabe.has(sim)) return [];
    if (resto <= 0 || camino.has(sim)) return null;
    let mejor = null;
    for (const [usa, rhs, porque] of tabla[sim] ?? []) {
      let plan = []; const ya = new Set(sabe);
      for (const x of usa) {
        const parte = buscar(x, ya, resto - 1, new Set([...camino, sim]));
        if (!parte) { plan = null; break; }
        for (const p of parte) { plan.push(p); ya.add(p[0]); }
      }
      if (plan && (!mejor || plan.length + 1 < mejor.length)) mejor = [...plan, [sim, rhs, porque]];
    }
    return mejor;
  };
  const plan = buscar(objetivo, conocidos, opciones.pasos ?? 4, new Set());
  if (!plan) return NaN;
  for (const [sim, rhs, porque] of plan) if (!c.tiene(sim)) c.paso(sim, rhs, unidades[sim], { porque });
  return c.v[objetivo] ?? NaN;
}
