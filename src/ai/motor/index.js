// El motor que verifica al tutor. `resolver()` lee el mensaje, prueba las leyes
// de cada tema y solo devuelve un resultado si pasa todas las puertas:
//   1. cada cuenta escrita vuelve a dar lo mismo (cuaderno);
//   2. al menos una comprobación por otro camino coincide;
//   3. todos los datos del enunciado se usaron o se dijo por qué sobran;
//   4. no quedó ningún número sin entender;
//   5. se contesta lo que se preguntó, no otra cosa;
//   6. si dos temas resuelven distinto, no se elige: se pregunta;
//   7. si hay una palabra que cambia el problema y el tema no la tiene en
//      cuenta («otra pelota», «en el último segundo»), no se contesta.
// Si algo falla no sale ningún número: se dice qué se entendió y qué falta.
import { Cuaderno, cerca } from './nucleo.js';
import { INOFENSIVO, leer } from './leer.js';
import { MANEJA, senales } from './senales.js';
import { leerUnidad, unidadPorNombre } from './numeros.js';
import { encuentro, mru, mruv, persecucion, tramos, trenYPuente, vertical } from './cinematica.js';
import { corriente, dosInstantes, etapas, idaYVuelta, posicion, sonido, unSegundo } from './etapas.js';
import { circular, parabolico } from './proyectil.js';
import { implicitos } from './implicitos.js';
import { RELOJ, correa, curvaPlana, lomaYRizo, reloj } from './curvas.js';
import { ascensor, estatico, frenaPorRozamiento, inclinado, peso, rozamientoYNormal, poleas, segundaLey, unidos } from './dinamica.js';
import { apoyos, momento, palanca, paralelas, torno } from './equilibrio.js';
import { energias, resorte, trabajoYPotencia } from './energia.js';
import { empuje, hidrostatica, prensa, presion } from './fluidos.js';
import { calor, convertir, convertirVarios, leySimple, resistencias } from './otros.js';
import { MAS } from './mas.js';
import { CLASICOS } from './clasicos.js';
import { COTIDIANOS } from './cotidianos.js';

const ESCENARIOS = { trenYPuente, persecucion, encuentro, idaYVuelta, sonido, corriente, posicion, unSegundo, dosInstantes, etapas, tramos, mru, mruv, vertical, parabolico, circular, lomaYRizo, curvaPlana, correa, reloj, poleas, unidos, inclinado, ascensor, estatico, rozamientoYNormal, frenaPorRozamiento, segundaLey, peso, palanca, torno, apoyos, paralelas, momento, prensa, presion, hidrostatica, empuje, resorte, energias, trabajoYPotencia, resistencias, leySimple, calor, ...MAS, ...CLASICOS, ...COTIDIANOS };

// «Pasá 500 g a kg»: con esa orden, lo que sigue a la «a» es la unidad de llegada.
const ORDENA_PASAR = /\b(?:pas[ae]\w*|convert\w+|conviert\w+|convirt\w+|cambi\w+|transform\w+|expres\w+|reduc\w+|llev[ae]\w*)\b/, CONVIERTE = new RegExp(`${ORDENA_PASAR.source}[^.?]*$`);

/** Unidades en las que piden la respuesta: «en km/h», «¿cuántos minutos…?». */
export function unidadesPedidas(l) {
  const lista = [];
  const zona = l.pide.length ? l.pide.map(p => p.frase).join(' . ') : l.s;
  for (const m of zona.matchAll(/\b(?:en|a|cuantos|cuantas|de) (?=[a-z°%])/g)) {
    const u = leerUnidad(zona.slice(m.index + m[0].length));
    const ordena = m[0] === 'a ' && CONVIERTE.test(zona.slice(0, m.index));
    if (u && (m[0] !== 'de ' && m[0] !== 'a ' || ordena || u.largo > 2 || u.dim === 'temperatura') && !lista.some(x => x.ver === u.ver)) lista.push(u);
  }
  return lista;
}

const LIMITE = { 'm/s': 3e8, 's': 1e12, 'm': 1e13, 'kg': 1e26 };
const NO_NEGATIVO = new Set(['s', 'kg', 'Hz', 'Pa', 'Ω', 'vueltas']);

/** Puertas: devuelve el motivo por el que NO se puede contestar, o null. */
export function revisarCuaderno(c, l, nombre = '') {
  if (c.mal) return `cuenta: ${c.mal}`;
  if (!c.resultados.length) return 'sin resultado';
  const ajenas = senales(l).filter(x => !(MANEJA[nombre] ?? []).includes(x.id) && !c.maneja.has(x.id));
  // «¿Qué velocidad tenía al principio, antes de empezar a acelerar?» es la inicial, y solo la inicial.
  if (ajenas.length === 1 && /^(?:antes-de|al-principio)$/.test(ajenas[0].id) && c.resultados.every(r => /^[vh]_\{0\}$/.test(r.sim)) && !/\b(?:T\d+|L\d+|un segundo) antes\b/.test(l.s)) ajenas.pop();
  if (ajenas.length) return `señal: ${ajenas.map(x => x.id).join(' ')}`;
  const repetido = c.resultados.find(r => !r.dato && c.datos.some(d => d.enunciado && d.sim === r.sim) && !c.pasos.some(p => p.sim === r.sim));
  if (repetido) return `contesta con un dato: ${repetido.sim}`;
  if (l.pide.length > 1 && preguntasDistintas(l) > c.resultados.length + (c.responde ?? 0)) return `quedan preguntas sin contestar: ${l.pide.map(p => p.que).join(', ')}`;
  if (!c.pruebas.length) return 'sin comprobación';
  // Un rozamiento de cero no es una respuesta: quiere decir que se dio por hecho que no había.
  if (c.resultados.some(r => /^(?:μ|f_\{r)/.test(r.sim) && Math.abs(r.valor) < 1e-9)) return 'rozamiento cero';
  const libres = l.datos.filter(q => !q.ruido && !c.usa.has(q) && !l.contadores.some(x => x.marca === q.marca && c.contadores));
  if (libres.length) return `dato sin usar: ${libres.map(q => q.marca).join(' ')}`;
  if (l.sueltos.some(q => !c.usa.has(q))) return `número sin entender: ${l.sueltos.map(q => q.texto).join(' ')}`;
  if (l.contadores.length && !c.contadores && l.contadores.some(x => !x.inofensivo)) return `cantidad sin tener en cuenta: ${l.contadores.map(x => `${x.n} ${x.que}`).join(', ')}`;
  if (l.relacion && !c.relacion) return 'hay una relación (doble, mitad, veces) sin tener en cuenta';
  for (const r of c.resultados) {
    if (!Number.isFinite(r.valor) || Math.abs(r.valor) > (LIMITE[r.unidad] ?? 1e30)) return `valor fuera de lugar: ${r.sim}`;
    if (NO_NEGATIVO.has(r.unidad) && r.valor < 0) return `valor negativo: ${r.sim}`;
  }
  return null;
}

/** Cuántas preguntas distintas hay: «¿cuánto tarda en subir y cuánto en volver?» son dos. */
function preguntasDistintas(l) {
  const limpia = p => p.cola.replace(/[^a-z0-9 ]/g, ' ').replace(/\b(?:el|la|los|las|de|del|y|e|a|al|en|su|que|se|un|una)\b/g, ' ').replace(/\s+/g, ' ').trim();
  const lista = [];
  for (const p of l.pide) { const cola = limpia(p); if (!lista.some(x => x.que === p.que && (!cola || !x.cola || x.cola.includes(cola) || cola.includes(x.cola)))) lista.push({ que: p.que, cola }); }
  return lista.length;
}
// Escenarios con su propio dibujo: si uno de estos duda, uno general no lo pisa.
const PROPIOS = new Set(['trenYPuente', 'persecucion', 'encuentro', 'idaYVuelta', 'sonido', 'corriente', 'posicion', 'unSegundo', 'dosInstantes', 'etapas', 'vertical', 'parabolico', 'circular', 'lomaYRizo', 'curvaPlana', 'correa', 'reloj', 'poleas', 'unidos', 'inclinado', 'ascensor', 'estatico', 'rozamientoYNormal', 'frenaPorRozamiento', 'palanca', 'torno', 'apoyos', 'paralelas', 'momento', 'prensa', 'hidrostatica', 'empuje', 'resorte', ...Object.keys(MAS), ...Object.keys(CLASICOS), ...Object.keys(COTIDIANOS)]);

const iguales = (a, b) => a.resultados.every(r => b.resultados.some(s => (r.unidad === s.unidad || !r.unidad) && cerca(Math.abs(r.valor), Math.abs(s.valor), 2e-3))) || b.resultados.every(r => a.resultados.some(s => r.unidad === s.unidad && cerca(Math.abs(r.valor), Math.abs(s.valor), 2e-3)));

/**
 * Resuelve lo leído. Devuelve { estado, l, … }:
 *  - 'resuelto': c (cuaderno verificado)
 *  - 'falta' | 'duda' | 'imposible': tema + cosas/motivo
 *  - 'nose': hay datos pero ninguna ley conocida los explica
 *  - 'nada': no es un problema con datos
 */
const GENERALES = new Set(['mru', 'mruv', 'etapas', 'leySimple']);
const LO_MISMO = { masa: /^la masa$/, tiempo: /^el tiempo$/, distancia: /^la distancia$/, aceleracion: /^la aceleración$/, fuerza: /^la fuerza$/, peso: /^el peso$/, potencia: /^la potencia$/, trabajo: /^el trabajo$/, presion: /^la presión$/, densidad: /^la densidad$/, energia: /^la energía$/ };
const COMO_VENIA = /\b(?:iba|venia|traia|llevaba|tenia|inicial|al (?:principio|comienzo)|antes de)\b/;
/** «¿A cuánto iba?» no se contesta con «decime con qué velocidad empieza». */
function pideLoPreguntado(l, cosas = []) {
  return cosas.some(([es]) => l.pide.some(p => LO_MISMO[p.que]?.test(es) || (/^velocidad/.test(p.que) && /^con qué velocidad empieza/.test(es) && (p.que === 'velocidad-inicial' || COMO_VENIA.test(p.cola)))));
}

/**
 * En guaraní, una palabra sin traducir puede dar vuelta el problema («no
 * llega», «la mitad», «vuelve»): con una así, no hay resultado ni reclamo.
 */
export function resolverLectura(l, opciones = {}) {
  const r = buscar(l, opciones);
  if (!l.raras?.length || !['resuelto', 'imposible', 'falta'].includes(r.estado)) return r;
  const cuales = l.raras.slice(0, 3).map(w => `«${w}»`).join(', '), una = l.raras.length === 1;
  return { estado: 'duda', l, tema: r.tema ?? r.c?.tema ?? null, raras: l.raras, motivo: [`no entiendo ${una ? 'la palabra' : 'estas palabras'} ${cuales}, y puede cambiar el resultado`, `nantendéi ko ñe’ẽ ${cuales}, ha ikatu omoambue resultado`] };
}

function buscar(l, { traza = null } = {}) {
  if (l.datos.some(q => q.letra === 'V' && Math.abs(q.si) > 3.001e8)) return { estado: 'imposible', l, tema: 'mru', motivo: ['nada puede ir más rápido que la luz (300 000 km/s). Revisá esa velocidad', 'mba’eve ndaikatúi oho pya’eve luz-gui (300 000 km/s). Ehecha jey upe velocidad'] };
  if (l.datos.some(q => 'TM'.includes(q.letra) && q.si < 0)) return { estado: 'imposible', l, tema: null, motivo: ['un tiempo o una masa no pueden ser negativos. Revisá ese dato', 'tiempo térã masa ndaikatúi ha’e negativo. Ehecha jey upe dato'] };
  if (/\bmru\b|movimiento rectilineo uniforme\b(?! \w*variado)/.test(l.t) && !/\bmruv\b|\bmrua\b|variado/.test(l.t) && l.de('A').some(q => q.valor)) return { estado: 'duda', l, tema: 'mru', motivo: ['dice que es un MRU y también da una aceleración: en el MRU la velocidad no cambia. Fijate cuál de las dos cosas vale', 'he’i ha’eha MRU ha avei ome’ẽ aceleración: MRU-pe velocidad nokambiái. Ehecha mávapa ovale'] };
  // Las señales que nadie sabe tratar mandan: con ellas, ni ese dato alcanzaría.
  const callado = implicitos(l);
  if (callado && !senales(l).some(x => !['nave', 'otro', 'extremo', 'fases', 'vuelta', 'desfase', 'choque', 'rozamiento'].includes(x.id))) return { ...callado, l, implicito: true };
  if (!l.datos.length && !RELOJ.test(l.s)) return { estado: 'nada', l };
  const buenos = [], avisos = [];
  const anotar = (nombre, r) => { if (traza) traza.push([nombre, r]); };
  for (const [nombre, escenario] of Object.entries(ESCENARIOS)) {
    let r = null;
    try { r = escenario(l); } catch (error) { anotar(nombre, `ERROR ${error.message}`); if (traza) traza.push(['pila', error.stack]); continue; }
    if (!r) continue;
    if (r instanceof Cuaderno) {
      const motivo = revisarCuaderno(r, l, nombre);
      anotar(nombre, motivo ?? 'ok');
      if (!motivo) buenos.push({ nombre, c: r }); else avisos.push({ nombre, estado: 'nose', motivoInterno: motivo, tema: r.tema });
    } else {
      // Una señal que el tema no entiende también invalida un «no puede ser» o un
      // «te falta tal dato»: en un choque, ni con ese dato saldría la cuenta.
      if (['imposible', 'falta'].includes(r.estado) && senales(l).some(x => !(MANEJA[nombre] ?? []).includes(x.id) && !(x.id === 'antes-de' && l.pide.every(p => p.que === 'velocidad-inicial' || (p.que === 'velocidad' && /\btenia antes de (?:empezar|comenzar) a\b/.test(p.cola)))))) r = { ...r, estado: 'nose', motivoInterno: `${r.estado} con señales`, cosas: undefined };
      anotar(nombre, `${r.estado}: ${(r.cosas ?? [r.motivo ?? [r.motivoInterno]]).map(x => x[0]).join(' + ')}`); avisos.push({ nombre, ...r });
    }
  }
  if (!buenos.length) {
    const destino = unidadesPedidas(l).find(u => l.datos.length === 1 && u.dim === l.datos[0].dim);
    const c = destino ? convertir(l, destino) : ORDENA_PASAR.test(l.s) ? convertirVarios(l) : null;
    if (c && !revisarCuaderno(c, l)) { anotar('convertir', 'ok'); buenos.push({ nombre: 'convertir', c }); }
  }
  const dudaPropia = buenos.length && !buenos.some(b => PROPIOS.has(b.nombre)) && avisos.find(a => a.estado === 'duda' && PROPIOS.has(a.nombre));
  if (dudaPropia) return { ...dudaPropia, l };
  if (buenos.length) {
    const [primero] = buenos;
    if (buenos.some(b => !iguales(primero.c, b.c))) return { estado: 'duda', l, tema: primero.c.tema, motivo: ['encontré dos formas de entender el problema y no dan lo mismo', 'ajuhu mokõi mba’éichapa oñentende problema ha nome’ẽi peteĩcha'] };
    // Una contradicción detectada por otro tema pesa más que una respuesta.
    const contra = avisos.find(a => a.estado === 'imposible' && a.tema === primero.c.tema);
    if (contra) return { ...contra, l };
    return { estado: 'resuelto', l, c: primero.c, escenario: primero.nombre };
  }
  // Primero lo que pide un tema concreto (un plano, un ascensor) y después el
  // movimiento en general; y nunca se le pide al alumno lo mismo que él pregunta.
  const faltas = avisos.filter(a => a.estado === 'falta' && !pideLoPreguntado(l, a.cosas));
  const elegido = avisos.find(a => a.estado === 'imposible') ?? faltas.find(a => !GENERALES.has(a.nombre)) ?? faltas[0] ?? avisos.find(a => a.estado === 'duda') ?? avisos.find(a => a.estado === 'nose') ?? (avisos.length ? { ...avisos[0], estado: 'nose', cosas: undefined } : null);
  if (elegido) return { ...elegido, l };
  return { estado: 'nose', l };
}

export function resolver(texto, opciones = {}) {
  return resolverLectura(leer(texto), opciones);
}

export { INOFENSIVO, leer, senales, unidadPorNombre };
