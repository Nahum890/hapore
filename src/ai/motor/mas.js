// Problemas cortos que salen con una o dos leyes y que los demás escenarios no
// miran: péndulo, choque, lámpara colgada, polea simple, cuerpo lanzado hacia
// arriba por un plano, barra que pesa, río cruzado, presión total, cuerpo que
// flota… Cada uno pide exactamente sus datos y tiene su comprobación. Si el
// enunciado trae algo más, no contesta.
import { preguntaPorUnaParte } from './senales.js';
import { Cuaderno, duda, falta, imposible, simular, ver } from './nucleo.js';
import { gravedadDe, ponerG } from './cinematica.js';
import { liquido } from './fluidos.js';

const pide = (l, re) => l.pide.some(p => re.test(p.que));
const solo = (l, letras, ...otros) => l.datos.every(q => letras.includes(q.letra) || otros.includes(q));
const una = (l, letra) => (l.de(letra).length === 1 ? l.de(letra)[0] : null);
const lugar = (l, q) => l.s.search(new RegExp(`${q.marca}(?!\\d)`));
const preguntaDe = p => `${p.antes} ${p.cola}`;
const PLANO = /\bplano\b|\brampa\b|\bcuesta\b|\bpendiente\b|\binclinad[oa]\b/;
const QUIETO = /\breposo\b|\bquiet[oa]s?\b|\bdetenid[oa]s?\b|\bparad[oa]s?\b|\binmovil(?:es)?\b|\bestacionad[oa]s?\b/;
const SIN_MASA = ['La masa no cambia nada en este problema.', 'Masa nomoambuéi mba’eve ko problema-pe.'];

/* ---------- Oscilaciones ---------- */

/** Péndulo simple: período, largo o velocidad en el punto más bajo. */
export function pendulo(l) {
  const gq = gravedadDe(l).q, L = una(l, 'L'), T = una(l, 'T'), G1 = una(l, 'G'), [m] = l.de('M');
  if (!/\bpendulo\b/.test(l.s) || l.pide.length !== 1 || !solo(l, 'LTGM', gq) || l.de('M').length > 1 || l.de('L').length > 1 || l.de('T').length > 1 || l.de('G').length > 1) return null;
  const [p] = l.pide, c = new Cuaderno(l, G1 ? 'energia' : 'ondas', ['péndulo', 'péndulo']);
  if (m) c.sobraDato(m, ...SIN_MASA);
  if (G1) {
    if (!L || T || !/^velocidad/.test(p.que) || !/punto mas bajo|parte mas baja|abajo|\bfondo\b/.test(preguntaDe(p)) || !/^\W*(?:con|respecto (?:a|de)|de)?(?: la)? ?vertical/.test(l.despues(G1, 40))) return null;
    c.dato('L', L, 'm'); c.dato('θ', G1, '°'); ponerG(c, l);
    c.paso('h', 'L · (1 − cos θ)', 'm', { porque: ['Lo que baja desde donde se suelta.', 'Oguejýva oñepoi haguégui.'] });
    c.paso('v', '√(2 · g · h)', 'm/s', { porque: ['La energía potencial de arriba se vuelve cinética abajo.', 'Energía potencial yvatépe oiko chugui cinética iguýpe.'] });
    c.resultado('v', 'v', 'm/s');
    c.prueba('la energía cinética abajo es la potencial de arriba', 'energía cinética iguýpe ha’e potencial yvatépe', c.v.v ** 2 / 2, c.v.g * c.v.L * (1 - Math.cos(c.v['θ'] * Math.PI / 180)));
    return c;
  }
  if (T && !L && p.que === 'distancia') {
    c.dato('T', T, 's'); ponerG(c, l); c.paso('L', 'g · (T / (2 · π))²', 'm'); c.resultado('L', ['el largo del péndulo', 'péndulo puku'], 'm');
    c.prueba('con ese largo vuelve a salir el período', 'upe puku reheve osẽ jey período', 2 * Math.PI * Math.sqrt(c.v.L / c.v.g), c.v.T);
    return c;
  }
  if (!L || T || !(/^(?:periodo|frecuencia)$/.test(p.que) || (p.que === 'tiempo' && /oscilacion completa|ir y volver|ida y vuelta|vaiven/.test(preguntaDe(p))))) return null;
  c.maneja.add('vuelta');
  c.dato('L', L, 'm'); ponerG(c, l);
  c.paso('T', '2 · π · √(L / g)', 's', { porque: ['Vale para oscilaciones chicas. La masa no importa.', 'Ovale oscilación michĩvape g̃uarã. Masa nimportái.'] });
  if (p.que === 'frecuencia') { c.paso('f', '1 / T', 'Hz'); c.resultado('f', 'f', 'Hz'); } else c.resultado('T', 'periodo', 's');
  c.prueba('con el período vuelve a salir el largo', 'período reheve osẽ jey puku', c.v.g * (c.v.T / 2 / Math.PI) ** 2, c.v.L);
  return c;
}

/** Una masa que oscila en un resorte. */
export function resorteQueOscila(l) {
  const m = una(l, 'M'), k = una(l, 'K');
  if (!/\bresorte|\bmuelle/.test(l.s) || !m || !k || l.datos.length !== 2 || l.pide.length !== 1 || !pide(l, /^(?:periodo|frecuencia)$/)) return null;
  const c = new Cuaderno(l, 'elasticidad', ['masa y resorte', 'masa ha resorte']);
  c.dato('m', m, 'kg'); c.dato('k', k, 'N/m'); c.paso('T', '2 · π · √(m / k)', 's');
  if (pide(l, /^frecuencia$/)) { c.paso('f', '1 / T', 'Hz'); c.resultado('f', 'f', 'Hz'); } else c.resultado('T', 'periodo', 's');
  c.prueba('con el período vuelve a salir la constante', 'período reheve osẽ jey constante', c.v.m * (2 * Math.PI / c.v.T) ** 2, c.v.k);
  return c;
}

/* ---------- Cantidad de movimiento ---------- */

const PEGADOS = /\b(?:qued\w+|sigu\w+|sal\w+|se (?:muev|mov|desplaz)\w+|viaj\w+|van)(?: \w+){0,2} (?:unid|pegad|junt|enganchad|adherid|acoplad|incrustad)\w+|\bincrust\w+|\bse (?:engancha|acopla|pega|une|adhiere)n?\b|(?:perfecta|total|completa)mente inelastic\w+|\bel conjunto\b/;
const CONTRARIO = /sentidos? (?:contrari|opuest)\w+|direccion(?:es)? (?:contraria|opuesta)s?|de frente|al encuentro|uno hacia el otro|en contra\b/, MISMO = /mism[oa] (?:sentido|direccion)|\blo alcanza\b|por detras|\bpersig\w+/;

/** Choque en línea recta: quedan pegados, o elástico contra uno quieto. */
export function choque(l) {
  const ms = l.de('M'), vs = l.de('V'), T = 'cantidad-movimiento';
  if (!/\bchoc\w+|\bchoque\b|\bcolision\w*|\bincrust\w+|\bse (?:engancha|acopla)n?\b/.test(l.s) || !l.pide.length || !l.pide.every(p => /^velocidad(?:-final)?$/.test(p.que))) return null;
  if (ms.length !== 2 || !vs.length || vs.length > 2 || l.datos.length !== 2 + vs.length) return null;
  const pegados = PEGADOS.test(l.s), elastico = /(?<!in)elastic\w+/.test(l.s);
  if (pegados && elastico) return null;
  if (!pegados && !elastico) return falta(T, ['si después del choque quedan unidos o rebotan', 'choque rire opytápa oñondive térã orrebota']);
  const v = [null, null];
  if (vs.length === 2) [v[0], v[1]] = vs;
  else {
    // De quién es la única velocidad: de la masa nombrada antes que ella.
    const a = l.antes(vs[0], 50), previas = ms.filter(m => lugar(l, m) < lugar(l, vs[0]));
    const k = /\bprimer\w*\b(?!.*\bsegund)/.test(a) ? 0 : /\bsegund\w*\b/.test(a) ? 1 : previas.length === 1 ? ms.indexOf(previas[0]) : previas.length === 2 && /M\d+(?: \w+){0,4} $/.test(a) && !/M\d+ y (?:de |otro de )?M\d+(?: \w+){0,4} $/.test(a) ? 1 : -1;
    if (k < 0) return duda(T, 'no me queda claro cuál de los dos lleva esa velocidad', 'nahesakãi mávapa ogueraha upe velocidad');
    if (!QUIETO.test(l.s)) return falta(T, ['la velocidad del otro (o si está quieto)', 'ambue velocidad (térã opytápa)']);
    v[k] = vs[0];
  }
  const c = new Cuaderno(l, T, pegados ? ['choque: siguen juntos', 'choque: oho oñondive'] : ['choque elástico', 'choque elástico']);
  c.contadores = true; for (const s of ['choque', 'otro', 'fases', 'vuelta', 'cada']) c.maneja.add(s);
  let signo = 1;
  if (vs.length === 2) { const con = CONTRARIO.test(l.s), mis = MISMO.test(l.s); if (con === mis) return falta(T, ['si van para el mismo lado o en sentidos contrarios', 'ohópa peteĩ ládo gotyo térã ojovái']); if (con) signo = -1; }
  c.dato('m_{1}', ms[0], 'kg'); c.dato('m_{2}', ms[1], 'kg');
  v.forEach((q, i) => { const s = `v_{${i + 1}}`; if (!q) c.fija(s, 0, 'm/s', ['está quieto', 'opyta']); else c.dato(s, q, 'm/s', i === 1 && signo < 0 ? { signo, nota: ['viene en contra', 'ou ojovái'] } : {}); });
  const m1 = c.v['m_{1}'], m2 = c.v['m_{2}'], v1 = c.v['v_{1}'], v2 = c.v['v_{2}'];
  if (pegados) {
    c.paso('v', '(m_{1} · v_{1} + m_{2} · v_{2}) / (m_{1} + m_{2})', 'm/s', { porque: ['La cantidad de movimiento total no cambia en el choque.', 'Cantidad de movimiento total noñemoambuéi choque-pe.'] });
    c.resultado('v', ['la velocidad con que siguen juntos', 'velocidad oho haguã oñondive'], 'm/s');
    if (c.v.v < 0) c.nota('El signo menos quiere decir que siguen para el lado del segundo.', 'Signo menos he’ise ohoha mokõiha ládo gotyo.');
    c.prueba('lo que pierde uno lo gana el otro', 'operdéva peteĩ ogana ambue', m1 * (v1 - c.v.v), m2 * (c.v.v - v2));
    return c;
  }
  if (v[1] || !v[0]) return null;
  c.paso('v_{1f}', '(m_{1} − m_{2}) / (m_{1} + m_{2}) · v_{1}', 'm/s'); c.paso('v_{2f}', '2 · m_{1} / (m_{1} + m_{2}) · v_{1}', 'm/s');
  const cola = l.pide.map(preguntaDe).join(' '), dos = /segund|\botr[oa]\b/.test(cola), uno = /primer/.test(cola);
  if (!dos || uno) c.resultado('v_{1f}', ['la velocidad del primero después del choque', 'peteĩha velocidad choque rire'], 'm/s');
  if (!uno || dos) c.resultado('v_{2f}', ['la velocidad del segundo después del choque', 'mokõiha velocidad choque rire'], 'm/s');
  if (c.v['v_{1f}'] < 0) c.nota('El signo menos quiere decir que el primero rebota para atrás.', 'Signo menos he’ise peteĩha orrebotaha tapykue gotyo.');
  c.prueba('la energía cinética total es la misma antes y después', 'energía cinética total peteĩcha choque mboyve ha rire', m1 * v1 ** 2, m1 * c.v['v_{1f}'] ** 2 + m2 * c.v['v_{2f}'] ** 2);
  return c;
}

/** Retroceso de un arma o de quien lanza algo estando quieto. */
export function retroceso(l) {
  const ms = l.de('M'), v = una(l, 'V');
  if (!/\bretroce\w+/.test(l.s) || ms.length !== 2 || !v || l.datos.length !== 3 || l.pide.length !== 1 || !pide(l, /^velocidad(?:-final)?$/)) return null;
  // La velocidad es de lo que sale despedido: la masa nombrada justo antes.
  const previas = ms.filter(m => lugar(l, m) < lugar(l, v)), sale = previas.at(-1), queda = ms.find(m => m !== sale);
  if (!sale) return null;
  const c = new Cuaderno(l, 'cantidad-movimiento', ['retroceso', 'retroceso']);
  for (const s of ['otro', 'vuelta', 'fases']) c.maneja.add(s);
  c.dato('m', sale, 'kg', { nota: ['lo que sale', 'osẽva'] }); c.dato('v', v, 'm/s'); c.dato('M', queda, 'kg', { nota: ['lo que retrocede', 'oguevíva'] });
  c.paso('V', 'm · v / M', 'm/s', { porque: ['Antes estaba todo quieto: lo que gana uno para un lado lo gana el otro para el otro.', 'Ñepyrũrã opaite mba’e opyta: oganáva peteĩ peteĩ ládo gotyo ogana ambue ambue ládo gotyo.'] });
  c.resultado('V', ['la velocidad con que retrocede', 'velocidad ogueviha'], 'm/s');
  c.prueba('la suma de las cantidades de movimiento sigue en cero', 'cantidad de movimiento ojejoapýva opyta cero-pe', c.v.M * c.v.V - c.v.m * c.v.v + 1, 1);
  return c;
}

/** Impulso que recibe algo que choca contra una pared y vuelve. */
export function impulsoDeRebote(l) {
  const m = una(l, 'M'), vs = l.de('V');
  if (!/\brebot\w+/.test(l.s) || !m || vs.length !== 2 || l.datos.length !== 3 || l.pide.length !== 1 || !pide(l, /^momento-lineal$/)) return null;
  const c = new Cuaderno(l, 'cantidad-movimiento', ['impulso', 'impulso']); c.maneja.add('choque');
  c.dato('m', m, 'kg'); c.dato('v_{1}', vs[0], 'm/s', { nota: ['al llegar', 'og̃uahẽvo'] }); c.dato('v_{2}', vs[1], 'm/s', { nota: ['al volver', 'oujeývo'] });
  c.paso('J', 'm · (v_{1} + v_{2})', 'N·s', { porque: ['Vuelve para el otro lado: el cambio de velocidad es la suma.', 'Ou jey ambue ládo gotyo: velocidad ñemoambue ha’e suma.'] });
  c.resultado('J', ['el impulso', 'impulso'], 'N·s');
  c.prueba('cantidad de movimiento de después menos la de antes', 'cantidad de movimiento upe rire menos upe mboyve', c.v.m * c.v['v_{2}'] - c.v.m * -c.v['v_{1}'], c.v.J);
  return c;
}

/* ---------- Fuerzas ---------- */

const CUERDA = 'cables?|cuerdas?|sogas?|hilos?|cadenas?|alambres?|cordel(?:es)?|piolas?|piolines?|tensores?';
const pesoColgado = (c, l, m, F) => { if (m) { c.dato('m', m, 'kg'); ponerG(c, l); c.paso('P', 'm · g', 'N'); } else c.dato('P', F, 'N'); return c.v.P; };

/** Algo quieto que cuelga de una cuerda o de dos iguales. */
export function colgado(l) {
  const gq = gravedadDe(l).q, m = una(l, 'M'), F = una(l, 'F'), G1 = una(l, 'G');
  if (!/\bcuelg\w+|\bcolgad\w+|\bcolgar\b|\bsuspend\w+|\bsosten\w+|\bsostien\w+/.test(l.s) || !new RegExp(`\\b(?:${CUERDA})\\b`).test(l.s)) return null;
  if (/ascensor|elevador|polea|aceler|\bsub[ei]|\bbaj|\bplano\b|rampa|resorte|pendulo|gir\w+|\bbarra\b|\bviga\b|\btabla\b|\bregla\b|\bvara\b|\bpalo\b|apoyad|\bagua\b|sumerg|\botr[oa]\b/.test(l.s)) return null;
  if ((m ? 1 : 0) + (F ? 1 : 0) !== 1 || !solo(l, 'MFG', gq) || l.de('G').length > 1 || l.pide.length !== 1 || !pide(l, /^(?:tension|fuerza|reacciones)$/)) return null;
  const n = l.contadores.find(x => new RegExp(`^(?:${CUERDA})$`).test(x.que))?.n ?? 1;
  if (n > 2 || (n === 1 && G1) || l.contadores.length > (n === 2 ? 1 : 0)) return null;
  const c = new Cuaderno(l, 'equilibrio', ['cuerpo colgado', 'cuerpo osãingóva']);
  c.contadores = true; for (const s of ['cada', 'pausa']) c.maneja.add(s);
  const P = pesoColgado(c, l, m, F);
  if (n === 1) {
    c.paso('T', 'P + 0', 'N', { formula: 'T = P', porque: ['Está quieto: la cuerda tira para arriba lo mismo que el peso para abajo.', 'Opyta: cuerda ombotyryry yvate gotyo peso ombotyryryháicha iguy gotyo.'] });
    c.resultado('T', 'T', 'N'); c.prueba('las fuerzas se equilibran', 'fuerza-kuéra ojojoko', c.v.T - P + 1, 1);
    return c;
  }
  if (!G1) {
    if (!/\bvertical(?:es|mente)?\b|\bparalel\w+/.test(l.s)) return falta('equilibrio', ['el ángulo de las cuerdas (o si son verticales)', 'cuerda ángulo (térã verticalpa)']);
    c.paso('T', 'P / 2', 'N'); c.resultado('T', ['la tensión de cada cuerda', 'káda cuerda tensión'], 'N'); c.prueba('entre las dos sostienen el peso', 'mokõivéva ojoko peso', 2 * c.v.T, P);
    return c;
  }
  const d = l.despues(G1, 50), a = l.antes(G1, 40);
  const conHorizontal = /^\W*(?:con|respecto (?:a|de)l?|de|bajo|sobre)?(?: el| la)? ?(?:horizontal|techo|cielo ?rraso|viga)/.test(d), conVertical = /^\W*(?:con|respecto (?:a|de)|de)?(?: la)? ?vertical/.test(d), entreSi = /entre (?:si|ellas|ellos|ambas|ambos|las dos|los dos)/.test(`${a} ${d}`);
  if (conHorizontal + conVertical + entreSi !== 1) return falta('equilibrio', ['si ese ángulo es con la horizontal, con la vertical o entre las cuerdas', 'upe ángulo ha’épa horizontal ndive, vertical ndive térã cuerda-kuéra apytépe']);
  c.dato('θ', G1, '°');
  c.paso('T', conHorizontal ? 'P / (2 · sen θ)' : conVertical ? 'P / (2 · cos θ)' : 'P / (2 · cos (θ / 2))', 'N', { porque: ['Solo la parte vertical de cada cuerda sostiene el peso, y son dos.', 'Káda cuerda pehẽngue vertical añoite ojoko peso, ha ha’e kuéra mokõi.'] });
  c.resultado('T', ['la tensión de cada cuerda', 'káda cuerda tensión'], 'N');
  const alfa = (conHorizontal ? c.v['θ'] : conVertical ? 90 - c.v['θ'] : 90 - c.v['θ'] / 2) * Math.PI / 180;
  c.prueba('las partes verticales de las dos suman el peso', 'mokõive pehẽngue vertical ojejoapýva ome’ẽ peso', 2 * c.v.T * Math.sin(alfa), P);
  return c;
}

/** Una carga que se levanta con una polea fija o con una móvil. */
export function poleaSimple(l) {
  const gq = gravedadDe(l).q, m = una(l, 'M'), F = una(l, 'F');
  if (!/\bpolea\b/.test(l.s) || (m ? 1 : 0) + (F ? 1 : 0) !== 1 || l.datos.length - (gq ? 1 : 0) !== 1 || l.pide.length !== 1 || !pide(l, /^(?:fuerza|tension)$/)) return null;
  if (l.contadores.length || /aceler|\bplano\b|rampa|aparejo|polipasto|\bdos\b|\btres\b|\bpoleas\b|\botr[oa]\b|\bmesa\b|rozamiento|friccion/.test(l.s) || !/\bsub[ei]\w*|\blevant\w+|\beleva\w*|\biza\w*|\bsosten\w+|\bsostien\w+|\bcarga\b/.test(l.s)) return null;
  const movil = /\bpolea movil\b/.test(l.s), c = new Cuaderno(l, 'newton', movil ? ['polea móvil', 'polea móvil'] : ['polea fija', 'polea fija']);
  if (!movil && !/\bpolea (?:fija|simple)\b/.test(l.s)) return falta('newton', ['si la polea es fija o móvil', 'polea ha’épa fija térã móvil']);
  const P = pesoColgado(c, l, m, F);
  c.supone('Sube a velocidad constante, y no cuento el peso de la polea ni su rozamiento.', 'Ojupi velocidad constante-pe, ha ndaipapái polea peso ni rozamiento.');
  if (movil) c.paso('F', 'P / 2', 'N', { porque: ['La carga cuelga de dos tramos de cuerda: cada uno sostiene la mitad.', 'Carga osãingo mokõi cuerda pehẽnguére: káda peteĩ ojoko mbyte.'] });
  else c.paso('F', 'P + 0', 'N', { formula: 'F = P', porque: ['La polea fija solo cambia la dirección de la fuerza.', 'Polea fija omoambue fuerza dirección añónte.'] });
  c.resultado('F', 'F', 'N');
  c.prueba('el trabajo que hacés es el que recibe la carga', 'trabajo rejapóva ha’e carga ohupytýva', c.v.F * (movil ? 2 : 1), P);
  return c;
}

/** Sube por un plano porque lo lanzaron: se va frenando solo. */
export function planoLanzado(l) {
  const gq = gravedadDe(l).q, G1 = una(l, 'G'), v = una(l, 'V'), mu = una(l, 'X'), [m] = l.de('M');
  if (!PLANO.test(l.s) || !G1 || !v || !solo(l, 'MGVX', gq) || l.de('M').length > 1 || l.de('X').length > 1 || !/\blanz\w+|\bimpuls\w+|\bsub[ei]\w*|hacia arriba|cuesta arriba/.test(l.s)) return null;
  if (/constante|polea|cuerda|energia|trabajo|potencia|hacia abajo|cuesta abajo|\bbaja\b/.test(l.s) || (mu && mu.dim !== 'coeficiente') || !l.pide.length || l.contadores.length) return null;
  if (!l.pide.every(p => /^(?:distancia|altura-maxima|altura|aceleracion|tiempo)$/.test(p.que)) || /\bvolver\b|\bvuelv\w+|\bregres\w+/.test(l.s)) return null;
  if (!mu && /rozamiento|friccion|\(aspero\)/.test(l.s)) return falta('newton', ['el coeficiente de rozamiento', 'coeficiente de rozamiento']);
  const c = new Cuaderno(l, 'newton', ['lanzado hacia arriba por un plano', 'oñembohasa yvate gotyo plano rupi']);
  c.maneja.add('rozamiento'); c.maneja.add('direccion');
  if (m) c.sobraDato(m, ...SIN_MASA);
  c.dato('v_{0}', v, 'm/s'); c.dato('θ', G1, '°'); if (mu) c.dato('μ', mu, ''); ponerG(c, l);
  if (!mu && !/\(liso\)/.test(l.s)) c.supone('No hay rozamiento, porque el enunciado no lo nombra.', 'Ndaipóri rozamiento, enunciado nohenóiguinte.');
  c.paso('a', mu ? 'g · sen θ + μ · g · cos θ' : 'g · sen θ', 'm/s²', { porque: mu ? ['Mientras sube lo frenan las dos cosas: su peso y el rozamiento.', 'Ojupi aja ofrena chupe mokõivéva: ipeso ha rozamiento.'] : ['Mientras sube lo frena la parte del peso que tira para abajo del plano.', 'Ojupi aja ofrena chupe peso pehẽngue ombotyryrýva plano iguy gotyo.'] });
  const d = () => c.tiene('d') || c.paso('d', 'v_{0}² / (2 · a)', 'm');
  for (const p of l.pide) {
    const q = preguntaDe(p);
    if (p.que === 'aceleracion') c.resultado('a', ['la desaceleración mientras sube', 'desaceleración ojupi aja'], 'm/s²');
    else if (p.que === 'tiempo') { c.paso('t', 'v_{0} / a', 's'); c.resultado('t', ['lo que tarda en frenarse', 'mboy tiempopa opyta peve'], 's'); }
    else { d(); const porElPlano = /a lo largo|por el plano|sobre el plano|plano arriba/.test(q), alto = (p.que === 'altura' && !porElPlano) || /altura/.test(q), largo = p.que === 'distancia' || porElPlano; if (largo || !alto) c.resultado('d', ['lo que recorre por el plano', 'oguatáva plano rupi'], 'm'); if (alto || !largo) { c.paso('h', 'd · sen θ', 'm'); c.resultado('h', ['la altura a la que llega', 'altura og̃uahẽha'], 'm'); } }
  }
  const r = c.v['θ'] * Math.PI / 180, x = c.v['v_{0}'] ** 2 / (2 * c.v.a);
  c.prueba('la energía con que sale es la que gasta en subir', 'energía osẽ haguã ha’e ojupi hag̃ua oipurúva', c.v['v_{0}'] ** 2 / 2, c.v.g * x * Math.sin(r) + (mu ? c.v['μ'] : 0) * c.v.g * Math.cos(r) * x);
  return c;
}

/** Un bloque en el plano y otro que cuelga, unidos por una polea. */
export function planoConColgante(l) {
  const ms = l.de('M'), G1 = una(l, 'G'), mu = una(l, 'X'), gq = gravedadDe(l).q;
  if (!PLANO.test(l.s) || !/\bpolea\b/.test(l.s) || ms.length !== 2 || !G1 || !solo(l, 'MGX', gq) || l.de('X').length > 1 || (mu && mu.dim !== 'coeficiente') || !l.pide.length || !l.pide.every(p => /^(?:aceleracion|tension)$/.test(p.que))) return null;
  if (!mu && /rozamiento|friccion|\(aspero\)/.test(l.s)) return falta('newton', ['el coeficiente de rozamiento', 'coeficiente de rozamiento']);
  const cuelga = ms.find(q => /(?:colgante|cuelga|colgad[oa]|suspendid[oa])(?: \w+){0,3} $/.test(l.antes(q, 40)) || /^\W*(?:que )?(?:esta )?(?:cuelga|colgad[oa]|colgante|suspendid[oa])/.test(l.despues(q, 30)));
  if (!cuelga) return duda('newton', 'no distingo cuál de los dos cuelga', 'ndaikuaái mávapa osãingo');
  const c = new Cuaderno(l, 'newton', ['plano y polea', 'plano ha polea']);
  c.contadores = true; for (const s of ['otro', 'rozamiento']) c.maneja.add(s);
  c.dato('m_{1}', ms.find(q => q !== cuelga), 'kg', { nota: ['en el plano', 'plano-pe'] }); c.dato('m_{2}', cuelga, 'kg', { nota: ['cuelga', 'osãingo'] }); c.dato('θ', G1, '°'); if (mu) c.dato('μ', mu, ''); ponerG(c, l);
  if (!mu && !/\(liso\)/.test(l.s)) c.supone('No hay rozamiento, porque el enunciado no lo nombra.', 'Ndaipóri rozamiento, enunciado nohenóiguinte.');
  const r = c.v['θ'] * Math.PI / 180, m1 = c.v['m_{1}'], m2 = c.v['m_{2}'], g = c.v.g, tira = m2 * g - m1 * g * Math.sin(r), f = (mu ? c.v['μ'] : 0) * m1 * g * Math.cos(r), sube = tira >= 0;
  if (Math.abs(tira) <= f) return imposible('newton', 'el rozamiento alcanza para sostenerlos: no se mueven (aceleración 0)', 'rozamiento ohupytýma ojoko hag̃ua chupekuéra: noñemomýi (aceleración 0)');
  c.paso('a', `(${sube ? 'm_{2} · g − m_{1} · g · sen θ' : 'm_{1} · g · sen θ − m_{2} · g'}${mu ? ' − μ · m_{1} · g · cos θ' : ''}) / (m_{1} + m_{2})`, 'm/s²', { porque: sube ? ['El que cuelga tira más: baja, y el del plano sube.', 'Osãingóva ombotyryryve: oguejy, ha plano-pegua ojupi.'] : ['La parte del peso que tira por el plano gana: ese bloque baja y el que cuelga sube.', 'Peso pehẽngue plano rupi ogana: upe bloque oguejy ha osãingóva ojupi.'] });
  c.paso('T', sube ? 'm_{2} · (g − a)' : 'm_{2} · (g + a)', 'N', { guardar: true });
  for (const p of l.pide) if (p.que === 'aceleracion') c.resultado('a', 'a', 'm/s²'); else c.resultado('T', 'T', 'N');
  c.prueba('la cuerda tira lo mismo de los dos lados', 'cuerda ombotyryry peteĩcha mokõive ládo-gui', c.v.T, sube ? m1 * c.v.a + m1 * g * Math.sin(r) + f : m1 * g * Math.sin(r) - f - m1 * c.v.a);
  return c;
}

/** Quieto en un plano: el ángulo justo para que resbale, o el rozamiento que lo sostiene. */
export function quietoEnElPlano(l) {
  const mu = una(l, 'X'), G1 = una(l, 'G'), m = una(l, 'M'), gq = gravedadDe(l).q;
  if (!PLANO.test(l.s) || !solo(l, 'MGX', gq) || l.pide.length !== 1 || (mu && mu.dim !== 'coeficiente') || l.de('X').length > 1 || l.de('M').length > 1 || l.contadores.length) return null;
  const c = new Cuaderno(l, 'newton', ['rozamiento en un plano', 'rozamiento plano-pe']);
  for (const s of ['rozamiento', 'extremo', 'negado']) c.maneja.add(s);
  if (mu && !l.de('G').length && pide(l, /^angulo$/) && /(?:empez|empiez|comenz|comienz|antes|justo|punto de|para que)\w*(?: \w+){0,5} (?:desliz|resbal|mov|muev|baj|ca[ei])\w*/.test(l.s)) {
    if (m) c.sobraDato(m, ...SIN_MASA);
    c.dato('μ_{e}', mu, ''); c.paso('θ', 'arctan (μ_{e})', '°', { porque: ['Justo antes de resbalar, lo que tira para abajo iguala al rozamiento máximo: tan θ = μ_{e}.', 'Oñesyrỹi mboyvete, ombotyryrýva iguy gotyo ojoja rozamiento máximo rehe: tan θ = μ_{e}.'] });
    c.resultado('θ', ['el ángulo justo para que empiece a resbalar', 'ángulo oñepyrũ hag̃ua oñesyrỹi'], '°');
    const r = c.v['θ'] * Math.PI / 180; c.prueba('lo que tira para abajo iguala al rozamiento máximo', 'ombotyryrýva iguy gotyo ojoja rozamiento máximo rehe', Math.sin(r), c.v['μ_{e}'] * Math.cos(r));
    return c;
  }
  if (!G1 || !m || !pide(l, /^fuerza-rozamiento$/) || !/reposo|\bquiet[oa]|sin (?:desliz|resbal|mov)\w+|\bno (?:se )?(?:desliz|resbal|muev|ca[ei])\w*|en equilibrio|se mantiene/.test(l.s)) return null;
  c.dato('m', m, 'kg'); c.dato('θ', G1, '°'); ponerG(c, l);
  c.paso('f_{r}', 'm · g · sen θ', 'N', { porque: ['Como está quieto, el rozamiento iguala a la parte del peso que tira para abajo (no es μ · N).', 'Opytágui, rozamiento ojoja peso pehẽngue ombotyryrýva iguy gotyo rehe (ndaha’éi μ · N).'] });
  if (mu) { c.dato('μ_{e}', mu, ''); c.paso('f_{máx}', 'μ_{e} · m · g · cos θ', 'N', { porque: ['Lo máximo que podría aguantar.', 'Ikatúva ohupyty ipuku.'] }); if (c.v['f_{r}'] > c.v['f_{máx}'] * (1 + 1e-9)) return imposible('newton', 'con ese coeficiente no puede quedarse quieto: el rozamiento no alcanza', 'upe coeficiente reheve ndaikatúi opyta: rozamiento ndohupytýi'); }
  c.resultado('f_{r}', 'fr', 'N'); const r = c.v['θ'] * Math.PI / 180;
  c.prueba('el rozamiento y la normal juntos sostienen todo el peso', 'rozamiento ha normal oñondive ojoko peso tuichakue', Math.hypot(c.v['f_{r}'], c.v.m * c.v.g * Math.cos(r)), c.v.m * c.v.g);
  return c;
}

/* ---------- Una barra que pesa ---------- */

const BARRA = 'barra|barrilla|viga|tabla|tablon|regla|varilla|vara|palo|tirante';
/** El único peso que hay, si es el de la propia barra; si no, null. */
export function pesoDeLaBarra(l) {
  const cargas = [...l.de('M'), ...l.de('F')];
  if (cargas.length !== 1) return null;
  const a = l.antes(cargas[0], 140), directo = new RegExp(`\\b(?:${BARRA})(?: \\w+){0,3} (?:de |mide )?(?:L\\d+ ?(?:de (?:largo|longitud) ?)?(?:y |, ?|, que |que |y que |con )?)?(?:de |con )?(?:pesa |masa |una masa de |un peso de |masa de |peso de )?$`).test(a);
  const verbo = new RegExp(`\\b(?:${BARRA})\\b[^.?]*[^.?a-z](?:pesa|tiene un peso de|tiene una masa de) $`).test(a) && !/(?:caja|bolsa|persona|chico|chica|nino|nina|hombre|balde|carga|cuerpo|objeto|bloque|que esta|encima)\b[^.?]* pesa $/.test(a);
  return directo || verbo ? cargas[0] : null;
}

/** Barra pareja apoyada fuera del medio: su peso también cuenta. */
export function barraConPeso(l) {
  const q = pesoDeLaBarra(l), gq = gravedadDe(l).q, ls = l.de('L');
  if (!q || !solo(l, 'MFL', gq) || l.pide.length !== 1 || !ls.length || ls.length > 3 || l.contadores.length || !pide(l, /^(?:fuerza|peso|masa|tension)$/)) return null;
  const total = ls.find(x => new RegExp(`\\b(?:${BARRA})(?: \\w+){0,3} (?:de |mide |con |tiene )?(?:un largo de |largo de )?$`).test(l.antes(x, 50)));
  if (!total) return null;
  const c = new Cuaderno(l, 'momento', ['barra que pesa', 'barra ipohýiva']);
  const peso = () => { if (q.letra === 'M') { c.dato('m', q, 'kg'); ponerG(c, l); c.paso('P', 'm · g', 'N', { porque: ['El peso de la barra tira desde su centro.', 'Barra peso ombotyryry imbytetégui.'] }); } else c.dato('P', q, 'N', { nota: ['el peso de la barra, en su centro', 'barra peso, imbytépe'] }); };
  if (ls.length === 1) {
    // Apoyada en una punta y sostenida en la otra.
    if (pide(l, /^(?:masa|peso)$/) || !/(?:apoy\w+|articul\w+|pivot\w+)(?: \w+){0,4} (?:en|por) (?:el|un|su) extremo\b[^.?]*\bextremo\b|(?:apoy\w+|articul\w+)(?: \w+){0,4} (?:una|la) punta\b[^.?]*\b(?:punta|otra)\b/.test(l.s)) return null;
    c.maneja.add('otro'); peso(); c.dato('L', total, 'm');
    c.paso('F', 'P · (L / 2) / L', 'N', { porque: ['El peso tira a mitad de la barra; la cuerda, desde la punta.', 'Peso ombotyryry barra mbytégui; cuerda, puntágui.'] });
    c.resultado('F', pide(l, /^tension$/) ? 'T' : 'F', 'N'); c.prueba('el apoyo carga la otra mitad', 'apoyo ohupi ambue mbyte', c.v.P - c.v.F, c.v.P * (1 - 0.5));
    return c;
  }
  // «en la marca de 30 cm»: posiciones medidas desde la misma punta.
  const marca = x => /\bmarca (?:de(?: los?)? )?$/.test(l.antes(x, 30)), resto = ls.filter(x => x !== total);
  const apoyo = resto.find(x => /\b(?:apoy\w+|pivot\w+|sosten\w+|sostien\w+|eje)\b[^.?L]*$/.test(l.antes(x, 60)));
  if (!apoyo || (resto.length === 2 && !resto.every(marca)) || (resto.length === 1 && !marca(apoyo) && !/^\W*(?:de|del|desde)(?: un| el| uno de los| su)? ?(?:extremo|punta|borde)/.test(l.despues(apoyo, 40)))) return null;
  const donde = resto.find(x => x !== apoyo) ?? null;
  if (!donde && (/\b(?:otro|opuesto|lejano|libre)\b/.test(l.pide[0].cola) || !/\b(?:ese|mismo|el) (?:mismo )?extremo\b|\besa (?:misma )?punta\b|extremo (?:izquierdo|derecho|mas cercano)/.test(preguntaDe(l.pide[0])))) return null;
  const lado = /izquierd|derech/.exec(l.despues(apoyo, 40))?.[0], pedido = /izquierd|derech/.exec(preguntaDe(l.pide[0]))?.[0];
  if (lado && pedido && lado !== pedido) return null;
  c.maneja.add('otro'); peso(); c.dato('L', total, 'm'); c.dato('x', apoyo, 'm', { nota: ['dónde está el apoyo', 'moõpa oĩ apoyo'] });
  if (donde) c.dato('x_{0}', donde, 'm', { nota: ['dónde se cuelga', 'moõpa oñemosãingo'] }); else c.fija('x_{0}', 0, 'm', ['en la punta', 'puntápe']);
  c.paso('d_{P}', 'L / 2 − x', 'm', { porque: ['Del apoyo al centro de la barra, donde tira su peso.', 'Apoyo-gui barra mbyte peve, ipeso ombotyryryhápe.'] }); c.paso('d_{F}', 'x − x_{0}', 'm', { porque: ['Del apoyo al lugar donde se cuelga.', 'Apoyo-gui oñemosãingoha peve.'] });
  if (c.v['d_{P}'] <= 0 || c.v['d_{F}'] <= 0) return null;
  c.paso('F', 'P · d_{P} / d_{F}', 'N', { porque: ['Para que no gire, los dos momentos son iguales.', 'Ani hag̃ua ojere, mokõive momento ojoja.'] });
  if (pide(l, /^masa$/)) { c.paso('m_{2}', 'F / g', 'kg'); c.resultado('m_{2}', ['la masa que hay que poner', 'masa oñemoĩva’erã'], 'kg'); } else c.resultado('F', ['la fuerza (o el peso) que hay que poner', 'fuerza (térã peso) oñemoĩva’erã'], 'N');
  c.prueba('mirado desde la punta también queda en equilibrio', 'puntágui jahechárõ avei opyta equilibrio-pe', (c.v.F + c.v.P) * c.v.x, c.v.F * c.v['x_{0}'] + c.v.P * c.v.L / 2);
  return c;
}

/* ---------- Para lados distintos ---------- */

export const EJE = { norte: [0, 1], sur: [0, -1], este: [1, 0], oeste: [-1, 0], derecha: [1, 0], izquierda: [-1, 0], arriba: [0, 1], abajo: [0, -1] };
export const rumboDe = (l, q) => /^\W*(?:(?:hacia|para|al|a|en|rumbo|direccion|de) )*(?:el |la |al )?(norte|sur|este|oeste|derecha|izquierda|arriba|abajo)\b/.exec(l.despues(q, 45))?.[1] ?? /\b(?:hacia|para|al|a) (?:el |la )?(norte|sur|este|oeste|derecha|izquierda)(?: \w+)? $/.exec(l.antes(q, 40))?.[1] ?? null;

/** Cruzar un río de costado o volar con viento cruzado. */
export function cruce(l) {
  const vs = l.de('V'), L1 = una(l, 'L');
  if (vs.length !== 2 || !solo(l, 'VL') || l.de('L').length > 1 || !l.pide.length || l.contadores.length || !/\brio\b|\barroyo\b|\bcorriente\b|\bcanal\b|\bviento\b/.test(l.s)) return null;
  const [r1, r2] = vs.map(v => rumboDe(l, v)), cruzados = r1 && r2 && EJE[r1][0] * EJE[r2][0] + EJE[r1][1] * EJE[r2][1] === 0;
  if ((r1 && r2 && !cruzados) || (!cruzados && !/\bperpendicular|angulo recto|derecho (?:hacia|a) la otra (?:orilla|costa)/.test(l.s))) return null;
  const lleva = vs.find(v => /\b(?:corriente|viento|agua)\b(?:(?!\bcruz)[^.?V]){0,30}$/.test(l.antes(v, 60)));
  if (!lleva) return null;
  const c = new Cuaderno(l, 'vectores', ['velocidades en ángulo recto', 'velocidad-kuéra ángulo recto-pe']);
  for (const s of ['corriente', 'aire', 'nave', 'direccion', 'vuelta']) c.maneja.add(s);
  c.dato('v_{1}', vs.find(v => v !== lleva), 'm/s', { nota: ['la propia', 'imba’etéva'] }); c.dato('v_{2}', lleva, 'm/s', { nota: ['la que lo arrastra', 'ombotyryrýva chupe'] });
  const cruza = () => { if (!L1) return false; if (!c.tiene('L')) c.dato('L', L1, 'm', { nota: ['el ancho', 'ipekue'] }); c.paso('t', 'L / v_{1}', 's', { porque: ['Para cruzar solo cuenta la velocidad hacia la otra orilla.', 'Ohasa hag̃ua ojepapa velocidad ambue costa gotyo año.'] }); return true; };
  for (const p of l.pide) {
    if (/^velocidad/.test(p.que) && !/angular|media/.test(p.que)) { c.paso('v', '√(v_{1}² + v_{2}²)', 'm/s', { porque: ['Forman un ángulo recto: se suman con Pitágoras.', 'Ojapo ángulo recto: ojejoapy Pitágoras rupi.'] }); c.resultado('v', ['la velocidad resultante', 'velocidad resultante'], 'm/s'); c.prueba('lo que avanza en un segundo, midiendo en línea recta', 'oguatáva peteĩ segundo-pe, línea recta-pe', Math.hypot(c.v['v_{1}'], c.v['v_{2}']), c.v.v); }
    else if (p.que === 'tiempo') { if (!cruza()) return falta('vectores', ['el ancho del río', 'río pekue']); c.resultado('t', ['lo que tarda en cruzar', 'mboy tiempopa ohasa'], 's'); }
    else if (/^(?:distancia|alcance)$/.test(p.que) && /desvi|arrastr|abajo|corrid|deriva|\bllev/.test(`${p.frase}`)) { if (!cruza()) return falta('vectores', ['el ancho del río', 'río pekue']); c.paso('d', 'v_{2} · t', 'm', { porque: ['Mientras cruza, la corriente lo lleva para el costado.', 'Ohasa aja, corriente ogueraha chupe ykére.'] }); c.resultado('d', ['lo que lo arrastra la corriente', 'corriente ombotyryrýva chupe'], 'm'); c.prueba('se desvía en la misma proporción que las velocidades', 'odesvia velocidad-kuéraicha', c.v.d / c.v.L, c.v['v_{2}'] / c.v['v_{1}']); }
    else return null;
  }
  if (L1 && !c.tiene('L')) c.sobraDato(L1, 'El ancho no hace falta para la velocidad.', 'Ipekue noñekotevẽi velocidad-pe g̃uarã.');
  if (c.tiene('t')) c.prueba('en ese tiempo recorre justo el ancho', 'upe tiempo-pe oguata ipekueite', c.v['v_{1}'] * c.v.t, c.v.L);
  return c;
}

/** Suma de caminatas o de fuerzas que van para lados distintos. */
export function conRumbo(l) {
  const letra = l.de('L').length > 1 ? 'L' : l.de('F').length > 1 ? 'F' : null, esL = letra === 'L', [t] = l.de('T');
  if (!letra || !l.pide.length || l.pide.length > 2 || l.de('T').length > 1 || !l.datos.every(q => q.letra === letra || (esL && q === t)) || l.datos.length > 5) return null;
  const qs = l.de(letra), rumbos = qs.map(q => rumboDe(l, q));
  if (rumbos.some(x => !x) || !l.pide.every(p => (esL ? /^(?:distancia|fuerza-neta)$/ : /^(?:fuerza|fuerza-neta)$/).test(p.que)) || /\bcada\b|\bveces\b|\bplano\b|momento|trabajo/.test(l.s)) return null;
  const dosEjes = [0, 1].every(k => rumbos.some(r => EJE[r][k]));
  if (!esL && !dosEjes) return null; // en una sola recta las suma la segunda ley
  const c = new Cuaderno(l, 'vectores', esL ? ['caminos para lados distintos', 'guata opáichagua ládo gotyo'] : ['fuerzas para lados distintos', 'fuerza opáichagua ládo gotyo']), s = esL ? 'd' : 'F', u = esL ? 'm' : 'N';
  c.contadores = true; for (const x of ['fases', 'otro', 'vuelta', 'direccion']) c.maneja.add(x);
  qs.forEach((q, i) => c.dato(`${s}_{${i + 1}}`, q, u, { nota: [`hacia ${/arriba|abajo/.test(rumbos[i]) ? '' : /derecha|izquierda/.test(rumbos[i]) ? 'la ' : 'el '}${rumbos[i]}`, `${rumbos[i]} gotyo`] }));
  if (t) c.sobraDato(t, 'El tiempo no hace falta para esta pregunta.', 'Tiempo noñekotevẽi ko porandúpe.');
  // Primero lo que va para adelante y después se resta lo que vuelve.
  const suma = k => { const mas = [], menos = []; rumbos.forEach((r, i) => { if (EJE[r][k]) (EJE[r][k] > 0 ? mas : menos).push(`${s}_{${i + 1}}`); }); return `${mas.join(' + ') || '0'}${menos.map(x => ` − ${x}`).join('')}`; };
  const angulo = r => Math.atan2(EJE[r][1], EJE[r][0]), X = qs.reduce((a, q, i) => a + q.si * Math.cos(angulo(rumbos[i])), 0), Y = qs.reduce((a, q, i) => a + q.si * Math.sin(angulo(rumbos[i])), 0);
  for (const p of l.pide) {
    if (esL && /distancia|recorri|trayecto|camin/.test(p.nombre) && !/desplazamiento/.test(p.nombre) && /recorr|camin|total|anduvo|\bandu/.test(`${p.nombre} ${p.cola}`) && !/partida|origen|inicio|\bcasa\b|linea recta/.test(p.cola)) {
      c.paso('d', qs.map((_, i) => `d_{${i + 1}}`).join(' + '), 'm', { porque: ['El camino recorrido se suma siempre, vaya para donde vaya.', 'Tape oguatáva ojejoapy akóinte, tohórõ jepe oimeraẽ hendápe.'] }); c.resultado('d', ['la distancia recorrida', 'distancia oguatáva'], 'm');
      c.prueba('sumando tramo por tramo', 'ojejoapývo tramo tramo rupi', qs.reduce((a, q) => a + q.si, 0), c.v.d); continue;
    }
    if (esL && !/desplazamiento|resultante/.test(p.nombre) && !/partida|origen|inicio|\bcasa\b|linea recta/.test(p.cola)) return falta('vectores', ['si querés el camino recorrido o qué tan lejos quedó de donde salió', 'reikuaasépa tape oguatáva térã mboýpa mombyry opyta osẽ haguégui']);
    if (dosEjes) {
      c.paso('x', suma(0), u, { porque: ['Lo que va hacia un costado y hacia el otro.', 'Ohóva peteĩ ykére ha ambue ykére.'] }); c.paso('y', suma(1), u); c.paso('R', '√(x² + y²)', u, { porque: ['Forman un ángulo recto: Pitágoras.', 'Ojapo ángulo recto: Pitágoras.'] });
      c.resultado('R', esL ? ['el desplazamiento', 'desplazamiento'] : ['la fuerza resultante', 'fuerza resultante'], u); c.prueba('sumando cada uno con su ángulo', 'ojejoapývo káda peteĩ iángulo reheve', Math.hypot(X, Y), c.v.R);
    } else {
      const k = rumbos.some(r => EJE[r][0]) ? 0 : 1; c.paso('Δx', suma(k), u); c.prueba('sumando cada uno con su ángulo', 'ojejoapývo káda peteĩ iángulo reheve', k ? Y : X, c.v['Δx']);
      const lado = rumbos.find(r => EJE[r][k] === Math.sign(c.v['Δx'])); if (lado && c.v['Δx'] < 0) c.nota(`El signo menos quiere decir que queda hacia ${/arriba|abajo/.test(lado) ? '' : /derecha|izquierda/.test(lado) ? 'la ' : 'el '}${lado}.`, `Signo menos he’ise opytaha ${lado} gotyo.`);
      c.resultado('Δx', ['el desplazamiento', 'desplazamiento'], u, Math.abs(c.v['Δx']));
    }
  }
  return c;
}

/** Componentes de una fuerza, y lo que se saca de dos que forman un ángulo. */
export function vectores(l) {
  const Fs = l.de('F'), G1 = una(l, 'G'), [p] = l.pide;
  if (!Fs.length || Fs.length > 2 || !solo(l, 'FG') || l.de('G').length > 1 || l.pide.length > 1 || /\bplano\b|rampa|trabajo|\bmasa\b|\bbloque\b|\bcuerpo de\b|aceler|palanca|\bbarra\b|momento|torque|rozamiento|paralel/.test(l.s)) return null;
  const c = new Cuaderno(l, 'vectores', ['fuerzas en ángulo', 'fuerza ángulo reheve']); c.contadores = true; for (const s of ['cada', 'otro']) c.maneja.add(s);
  const rad = () => c.v['θ'] * Math.PI / 180;
  if (Fs.length === 1 && G1 && p?.que === 'componentes') {
    const d = l.despues(G1, 45), vertical = /^\W*(?:con|respecto (?:de|a)|sobre|de)?(?: la| el)? ?(?:vertical|eje (?:de las )?y)\b/.test(d), horizontal = /^\W*(?:con|respecto (?:de|a)|sobre|de|por encima de)?(?: la| el)? ?(?:horizontal|eje (?:de las )?x|suelo)\b/.test(d);
    if (vertical === horizontal) return falta('vectores', ['si ese ángulo se mide desde la horizontal o desde la vertical', 'upe ángulo oñemedípa horizontal-gui térã vertical-gui']);
    c.dato('F', Fs[0], 'N'); c.dato('θ', G1, '°', { nota: vertical ? ['con la vertical', 'vertical ndive'] : ['con la horizontal', 'horizontal ndive'] });
    const soloX = /horizontal|\ben x\b|eje x/.test(p.cola), soloY = /vertical|\ben y\b|eje y/.test(p.cola);
    c.paso('F_{x}', vertical ? 'F · sen θ' : 'F · cos θ', 'N'); c.paso('F_{y}', vertical ? 'F · cos θ' : 'F · sen θ', 'N');
    if (soloX || !soloY) c.resultado('F_{x}', ['la componente horizontal', 'componente horizontal'], 'N'); if (soloY || !soloX) c.resultado('F_{y}', ['la componente vertical', 'componente vertical'], 'N');
    c.prueba('con Pitágoras vuelve a salir la fuerza', 'Pitágoras rupi osẽ jey fuerza', Math.hypot(c.v['F_{x}'], c.v['F_{y}']), c.v.F);
    return c;
  }
  if (Fs.length === 1 && G1 && p?.que === 'fuerza-neta' && /\bcada una\b|\biguales\b/.test(l.s) && l.contadores.some(x => x.n === 2)) {
    c.dato('F', Fs[0], 'N', { nota: ['cada una', 'káda peteĩ'] }); c.dato('θ', G1, '°');
    c.paso('R', '√(F² + F² + 2 · F · F · cos θ)', 'N'); c.resultado('R', ['la fuerza resultante', 'fuerza resultante'], 'N');
    c.prueba('como son iguales, la resultante va justo por el medio', 'peteĩchagui, resultante oho mbyteite rupi', 2 * c.v.F * Math.cos(rad() / 2), c.v.R, 1e-4);
    return c;
  }
  if (Fs.length !== 2 || G1 || !/perpendicular|angulo recto/.test(l.s)) return null;
  if (p?.que === 'angulo') {
    const ref = Fs.find(q => new RegExp(`\\bcon (?:la|el)(?: \\w+){0,2} ${q.marca}\\b`).test(p.cola));
    if (!ref) return null;
    c.dato('F_{1}', ref, 'N'); c.dato('F_{2}', Fs.find(q => q !== ref), 'N'); c.paso('θ', 'arctan (F_{2} / F_{1})', '°'); c.resultado('θ', ['el ángulo de la resultante con esa fuerza', 'resultante ángulo upe fuerza ndive'], '°');
    c.prueba('con ese ángulo la resultante tiene justo esa componente', 'upe ángulo reheve resultante oguereko upe componente-ite', Math.hypot(c.v['F_{1}'], c.v['F_{2}']) * Math.cos(rad()), c.v['F_{1}']);
    return c;
  }
  if (!/\bla otra\b(?: componente| fuerza)?\W*$/.test(l.s)) return null;
  c.pregunta = true;
  const R = Fs.find(q => /\bresultante(?: \w+){0,3} $/.test(l.antes(q, 40)));
  if (!R) return null;
  c.dato('R', R, 'N'); c.dato('F_{1}', Fs.find(q => q !== R), 'N');
  if (c.v['F_{1}'] > c.v.R) return imposible('vectores', 'una componente no puede ser mayor que la resultante de las dos', 'peteĩ componente ndaikatúi tuichave resultante-gui');
  c.paso('F_{2}', '√(R² − F_{1}²)', 'N', { porque: ['Son perpendiculares: Pitágoras, buscando un cateto.', 'Ha’e kuéra perpendicular: Pitágoras, ojejuhu hag̃ua cateto.'] }); c.resultado('F_{2}', ['la otra componente', 'ambue componente'], 'N');
  c.prueba('con las dos vuelve a salir la resultante', 'mokõive reheve osẽ jey resultante', Math.hypot(c.v['F_{1}'], c.v['F_{2}']), c.v.R);
  return c;
}

/* ---------- Líquidos ---------- */

const ponerLiquido = (c, l, D, sim = 'ρ') => { if (D) { c.dato(sim, D, 'kg/m³'); return true; } const x = liquido(l); if (x) c.fija(sim, x.v, 'kg/m³', [x.es, x.gn]); return Boolean(x); };
const SIN_LIQUIDO = () => falta('hidrostatica', ['la densidad del líquido', 'líquido densidad']);

/** Presión total: la del aire más la del líquido (o la del manómetro). */
export function presionTotal(l) {
  const Qs = l.de('Q'), h = una(l, 'L'), D = una(l, 'D'), gq = gravedadDe(l).q;
  if (!/presion (?:absoluta|total)/.test(l.s) || !solo(l, 'QLD', gq) || l.pide.length !== 1 || !Qs.length || Qs.length > 2 || l.de('L').length > 1 || l.de('D').length > 1 || /prensa|piston|embolo/.test(l.s)) return null;
  const atm = Qs.find(q => /atmosferic\w+(?: \w+){0,3} $/.test(l.antes(q, 50)) || /^\W*(?:de presion )?atmosferic/.test(l.despues(q, 30))), c = new Cuaderno(l, 'hidrostatica', ['presión total', 'presión total']);
  if (!atm) return null;
  if (Qs.length === 2) {
    if (h || D || !pide(l, /^presion$/) || !/manometr|neumatic|relativa|rueda/.test(l.s)) return null;
    c.dato('p_{m}', Qs.find(q => q !== atm), 'Pa', { nota: ['la del manómetro', 'manómetro mba’e'] }); c.dato('p_{0}', atm, 'Pa', { nota: ['la del aire', 'aire mba’e'] });
    c.paso('p', 'p_{m} + p_{0}', 'Pa', { porque: ['El manómetro marca cuánto hay de más sobre la presión del aire.', 'Manómetro ohechauka mboýpa oĩ hetave aire presión ári.'] }); c.resultado('p', ['la presión absoluta', 'presión absoluta'], 'Pa'); c.prueba('restando la del aire vuelve lo que marca', 'oñemboguévo aire mba’e ojevy omarkáva', c.v.p - c.v['p_{0}'], c.v['p_{m}']);
    return c;
  }
  if (!ponerLiquido(c, l, D)) return SIN_LIQUIDO();
  ponerG(c, l); c.dato('p_{0}', atm, 'Pa', { nota: ['la del aire', 'aire mba’e'] });
  if (h && pide(l, /^presion$/)) {
    c.dato('h', h, 'm'); c.paso('p_{l}', 'ρ · g · h', 'Pa', { porque: ['La que hace el líquido de arriba.', 'Líquido yvategua ojapóva.'] }); c.paso('p', 'p_{0} + p_{l}', 'Pa'); c.resultado('p', ['la presión absoluta', 'presión absoluta'], 'Pa');
    c.prueba('lo que pasa de la presión del aire es el peso del líquido', 'ohasáva aire presión-gui ha’e líquido peso', (c.v.p - c.v['p_{0}']) / c.v.g, c.v['ρ'] * c.v.h, 1e-5);
    return c;
  }
  if (h || !pide(l, /^(?:profundidad|distancia|altura)$/) || !/\bdoble\b/.test(l.s)) return null;
  c.relacion = true; c.paso('h', 'p_{0} / (ρ · g)', 'm', { porque: ['Para que sea el doble, el líquido tiene que agregar otro tanto como el aire.', 'Doble hag̃ua, líquido ombojoapy va’erã aire ojapoháicha.'] }); c.resultado('h', ['la profundidad', 'profundidad'], 'm');
  c.prueba('a esa profundidad la presión es el doble', 'upe pypukúpe presión ha’e doble', c.v['p_{0}'] + c.v['ρ'] * c.v.g * c.v.h, 2 * c.v['p_{0}']);
  return c;
}

/** Fuerza del agua sobre el fondo de una pileta de largo × ancho × profundidad. */
export function fuerzaEnElFondo(l) {
  const ls = l.de('L'), D = una(l, 'D'), gq = gravedadDe(l).q;
  if (ls.length !== 3 || !solo(l, 'LD', gq) || l.de('D').length > 1 || l.pide.length !== 1 || !pide(l, /^(?:fuerza|presion)$/) || !/\bfondo\b|\bbase\b/.test(l.s) || !/\bagua\b|pileta|piscina|tanque|liquido/.test(l.s)) return null;
  const h = ls.find(q => /^\W*de (?:profundidad|hondo|hondura|alto|altura)/.test(l.despues(q, 25)) || /(?:profundidad|hondura|altura)(?: \w+){0,2} $/.test(l.antes(q, 30)));
  if (!h) return null;
  const [a, b] = ls.filter(q => q !== h), c = new Cuaderno(l, 'hidrostatica', ['fuerza en el fondo', 'fuerza hugua rehe']);
  if (!ponerLiquido(c, l, D)) return SIN_LIQUIDO();
  ponerG(c, l); c.dato('h', h, 'm'); c.dato('a', a, 'm'); c.dato('b', b, 'm');
  c.paso('p', 'ρ · g · h', 'Pa'); if (pide(l, /^fuerza$/)) { c.paso('A', 'a · b', 'm²'); c.paso('F', 'p · A', 'N'); c.resultado('F', 'F', 'N'); } else { c.resultado('p', 'p', 'Pa'); return null; }
  c.prueba('es el peso de toda el agua que hay encima', 'ha’e y hi’ariguáva peso', c.v['ρ'] * c.v.a * c.v.b * c.v.h * c.v.g, c.v.F);
  return c;
}

/** Algo que flota: el empuje iguala a su peso. */
export function flota(l) {
  const Ds = l.de('D'), m = una(l, 'M'), F = una(l, 'F'), gq = gravedadDe(l).q, [p] = l.pide;
  if (!/\bflot\w+/.test(l.s) || l.pide.length !== 1 || l.contadores.length || /\bhund|\bencima\b|\bcarga\b|\bglobo\b/.test(l.s)) return null;
  const c = new Cuaderno(l, 'arquimedes', ['cuerpo que flota', 'cuerpo oflotáva']);
  if (p.que === 'razon' && Ds.length && Ds.length < 3 && solo(l, 'D')) {
    const esLiquido = q => /\b(?:agua|liquido|fluido|aceite|mar)\b(?: \w+){0,5} $/.test(l.antes(q, 50)), cuerpo = Ds.find(q => !esLiquido(q)), fluido = Ds.find(q => q !== cuerpo);
    if (!cuerpo || (fluido && !esLiquido(fluido))) return null;
    c.dato('ρ_{c}', cuerpo, 'kg/m³', { nota: ['la del cuerpo', 'cuerpo mba’e'] }); if (!ponerLiquido(c, l, fluido, 'ρ_{l}')) return SIN_LIQUIDO();
    if (c.v['ρ_{c}'] > c.v['ρ_{l}']) return imposible('arquimedes', 'es más denso que el líquido: se hunde, no flota', 'idensove líquido-gui: oñapymi, ndoflotái');
    c.paso('x', '100 · ρ_{c} / ρ_{l}', '%', { porque: ['Flota: el peso del agua que desaloja es igual a su propio peso.', 'Oflota: y ombotapykuéva peso ojoja ipeso rehe.'] });
    if (/fuera|asoma|emerg|sobresal|afuera|por encima|sobre el agua|arriba/.test(p.cola)) { c.paso('y', '100 − x', '%'); c.resultado('y', ['la parte que queda fuera', 'pehẽngue opytáva okápe'], '%'); } else c.resultado('x', ['la parte sumergida', 'pehẽngue oĩva y guýpe'], '%');
    c.prueba('el peso y el empuje de 1 m³ se equilibran', '1 m³ peso ha empuje ojojoko', c.v['ρ_{c}'] * G_, c.v['ρ_{l}'] * c.v.x / 100 * G_);
    return c;
  }
  if (/^(?:empuje|fuerza)$/.test(p.que) && (m ? 1 : 0) + (F ? 1 : 0) === 1 && solo(l, 'MF', gq)) {
    const P = pesoColgado(c, l, m, F); c.paso('E', 'P + 0', 'N', { formula: 'E = P', porque: ['Flota quieto: el empuje sostiene justo su peso.', 'Oflota opytávo: empuje ojoko ipesoite.'] }); c.resultado('E', ['el empuje', 'empuje'], 'N'); c.prueba('las fuerzas se equilibran', 'fuerza-kuéra ojojoko', c.v.E - P + 1, 1);
    return c;
  }
  if (p.que === 'volumen' && m && solo(l, 'MD') && Ds.length < 2) {
    c.dato('m', m, 'kg'); if (!ponerLiquido(c, l, Ds[0])) return SIN_LIQUIDO();
    c.paso('V', 'm / ρ', 'm³', { porque: ['Lo que flota desaloja un líquido que pesa lo mismo que él.', 'Oflotáva ombotapykue líquido ipohýiva ha’eichaite.'] }); c.resultado('V', ['el volumen de líquido que desaloja', 'líquido volumen ombotapykuéva'], 'm³'); c.prueba('ese líquido tiene la misma masa', 'upe líquido masa peteĩcha', c.v.V * c.v['ρ'], c.v.m);
    return c;
  }
  return null;
}
const G_ = 9.8;

/** Lo que pesa dentro del agua, y lo que se saca de ahí. */
export function pesoEnElAgua(l) {
  const m = una(l, 'M'), U = una(l, 'U'), Fs = l.de('F'), D = una(l, 'D'), gq = gravedadDe(l).q, [p] = l.pide;
  if (!/\bsumerg\w+|(?:dentro del|en el|en) agua\b/.test(l.s) || l.pide.length !== 1 || l.contadores.length || /\bflot\w+/.test(l.s) || l.de('D').length > 1) return null;
  const c = new Cuaderno(l, 'arquimedes', ['dentro del agua', 'y ryepýpe']); c.maneja.add('aparente');
  if (m && U && !Fs.length && solo(l, 'MUD', gq) && /peso aparente|cuanto pesa(?:ra)? (?:dentro|en el agua|sumerg)/.test(l.s)) {
    c.dato('m', m, 'kg'); c.dato('V', U, 'm³'); if (!ponerLiquido(c, l, D)) return SIN_LIQUIDO();
    ponerG(c, l); c.paso('P', 'm · g', 'N'); c.paso('E', 'ρ · g · V', 'N', { porque: ['El empuje es el peso del agua que desaloja.', 'Empuje ha’e y ombotapykuéva peso.'] });
    if (c.v.E >= c.v.P) return imposible('arquimedes', 'el empuje es mayor que el peso: no queda sumergido solo, sube y flota', 'empuje tuichave peso-gui: ndopytái y guýpe, ojupi ha oflota');
    c.paso('P_{a}', 'P − E', 'N'); c.resultado('P_{a}', ['el peso aparente', 'peso aparente'], 'N'); c.prueba('lo que falta es el peso del agua desalojada', 'ofaltáva ha’e y ombotapykuéva peso', (c.v.P - c.v['P_{a}']) / c.v.g, c.v['ρ'] * c.v.V);
    return c;
  }
  if (Fs.length !== 2 || !solo(l, 'FD', gq) || !/^(?:densidad|volumen|empuje)$/.test(p.que)) return null;
  const agua = Fs.find(q => /^\W*(?:sumerg\w+|(?:dentro del|en el|en) agua|cuando (?:esta|se) \w*sumerg)/.test(l.despues(q, 40)) || /(?:sumerg\w+|en (?:el )?agua)(?: \w+){0,3} $/.test(l.antes(q, 40))), aire = Fs.find(q => q !== agua);
  if (!agua || agua.si >= aire.si) return null;
  c.dato('P', aire, 'N', { nota: ['en el aire', 'aire-pe'] }); c.dato('P_{a}', agua, 'N', { nota: ['en el agua', 'y-pe'] }); c.paso('E', 'P − P_{a}', 'N', { porque: ['Lo que «pierde» de peso es el empuje.', 'Peso «operdéva» ha’e empuje.'] });
  if (p.que === 'empuje') c.resultado('E', ['el empuje', 'empuje'], 'N');
  else { if (!ponerLiquido(c, l, D)) return SIN_LIQUIDO(); ponerG(c, l); c.paso('V', 'E / (ρ · g)', 'm³'); if (p.que === 'volumen') c.resultado('V', ['el volumen', 'volumen'], 'm³'); else { c.paso('ρ_{c}', 'P / (g · V)', 'kg/m³'); c.resultado('ρ_{c}', ['la densidad del cuerpo', 'cuerpo densidad'], 'kg/m³'); } }
  c.prueba('peso en el agua más empuje da el peso en el aire', 'peso y-pe ha empuje ome’ẽ peso aire-pe', c.v['P_{a}'] + (c.tiene('V') ? c.v['ρ'] * c.v.g * c.v.V : c.v.E), c.v.P);
  return c;
}

/* ---------- Gravitación ---------- */

export function gravitacion(l) {
  const ms = l.de('M'), d = una(l, 'L'), [p] = l.pide, c = new Cuaderno(l, 'gravitacion', null);
  if (!d || l.pide.length !== 1 || !solo(l, 'ML') || l.contadores.some(x => x.n !== 2)) return null;
  c.contadores = true; for (const s of ['otro', 'cada']) c.maneja.add(s);
  const G = () => c.fija('G', 6.674e-11, 'N·m²/kg²', ['constante de gravitación', 'gravitación constante']);
  if (/gravita|atraccion|se atraen/.test(l.s) && /^fuerza$/.test(p.que) && (ms.length === 2 || (ms.length === 1 && l.contadores.some(x => x.n === 2)))) {
    G(); c.dato('m_{1}', ms[0], 'kg'); c.dato('m_{2}', ms[1] ?? ms[0], 'kg'); c.dato('d', d, 'm'); c.paso('F', 'G · m_{1} · m_{2} / d²', 'N'); c.resultado('F', ['la fuerza con que se atraen', 'fuerza ojogueraha haguã'], 'N');
    c.prueba('el campo de uno por la masa del otro', 'peteĩva campo ambue masa rehe', 6.674e-11 * c.v['m_{1}'] / c.v.d ** 2 * c.v['m_{2}'], c.v.F);
    return c;
  }
  if (p.que === 'gravedad' && ms.length === 1 && ms[0].si > 1e18 && /radio/.test(l.s) && !/altura|encima/.test(l.s)) {
    G(); c.dato('M', ms[0], 'kg'); c.dato('R', d, 'm'); c.paso('g', 'G · M / R²', 'm/s²'); c.resultado('g', ['la gravedad en la superficie', 'gravedad superficie-pe'], 'm/s²'); c.prueba('con esa gravedad vuelve a salir la masa', 'upe gravedad reheve osẽ jey masa', c.v.g * c.v.R ** 2 / 6.674e-11, c.v.M, 1e-5);
    return c;
  }
  return null;
}

/* ---------- Energía y potencia ---------- */

const LOMA = /\bcolina\b|\bloma\b|\blomada\b|\brampa\b|\bcuesta\b|\bpendiente\b|\bsubida\b|\btobogan\b|\bcerro\b/;

/** Va por el llano a una velocidad y sube una loma hasta frenarse. */
export function subeUnaLoma(l) {
  const v = una(l, 'V'), [m] = l.de('M'), gq = gravedadDe(l).q;
  if (!v || !LOMA.test(l.s) || !solo(l, 'MV', gq) || l.de('M').length > 1 || l.pide.length !== 1 || !pide(l, /^altura(?:-maxima)?$/) || !/\bsub[ei]\w*|\bllega\w*|\balcanza\w*/.test(l.s) || /constante|\bbaja\w*|\bfuerza\b|motor/.test(l.s) || l.contadores.length) return null;
  if (/rozamiento|friccion|\(aspero\)/.test(l.s)) return null;
  const c = new Cuaderno(l, 'energia', ['sube con lo que trae', 'ojupi oguerúva reheve']); c.maneja.add('curva');
  if (m) c.sobraDato(m, ...SIN_MASA);
  if (!/\(liso\)|conserv/.test(l.s)) c.supone('No hay rozamiento, porque el enunciado no lo nombra.', 'Ndaipóri rozamiento, enunciado nohenóiguinte.');
  c.dato('v', v, 'm/s'); ponerG(c, l); c.paso('h', 'v² / (2 · g)', 'm', { porque: ['Toda la energía de movimiento se vuelve altura.', 'Energía omýiva opaite oiko chugui altura.'] }); c.resultado('h', ['la altura a la que llega', 'altura og̃uahẽha'], 'm');
  c.prueba('bajando desde ahí volvería a tener la misma velocidad', 'upégui oguejývo oguerekóta jey upe velocidad', simular(0, c.v.g, c.v.v / c.v.g).x, c.v.h, 1e-4);
  return c;
}

/** Recién lanzado: su energía mecánica es la cinética. */
export function mecanicaAlSalir(l) {
  const m = una(l, 'M'), v = una(l, 'V');
  if (!m || !v || l.datos.length !== 2 || l.pide.length !== 1 || !pide(l, /^energia-mecanica$/) || !/\blanz\w+|\btir[ao]\w*|\bdispar\w+|\bpate\w+|\barroj\w+|\bpatead\w+/.test(l.s) || /altura|desde|puente|edificio|torre|techo|mitad/.test(l.s)) return null;
  const c = new Cuaderno(l, 'energia', ['recién lanzado', 'oñembohasa ramoitéva']);
  c.supone('Mido la altura desde donde sale: ahí la energía potencial es 0.', 'Amedi altura osẽ haguégui: upépe energía potencial ha’e 0.');
  c.dato('m', m, 'kg'); c.dato('v', v, 'm/s'); c.fija('E_{p}', 0, 'J', ['al nivel de donde sale', 'osẽ haguépe']); c.paso('E_{c}', '½ · m · v²', 'J'); c.paso('E_{m}', 'E_{c} + E_{p}', 'J'); c.resultado('E_{m}', 'Em', 'J');
  c.prueba('arriba de todo sería toda potencial', 'yvatetépe opaite potencial', c.v.m * 9.8 * (c.v.v ** 2 / (2 * 9.8)), c.v['E_{m}']);
  return c;
}

/** ¿A qué altura la cinética iguala a la potencial? A la mitad de la caída. */
export function mitadDeEnergia(l) {
  const H = una(l, 'L'), [m] = l.de('M');
  if (!H || !solo(l, 'LM', gravedadDe(l).q) || l.de('M').length > 1 || l.pide.length !== 1 || !pide(l, /^(?:altura|distancia)$/) || !/cinetica (?:es|sea|sera) igual a (?:la|su) (?:energia )?potencial|potencial (?:es|sea|sera) igual a (?:la|su) (?:energia )?cinetica|(?:cinetica y (?:la )?potencial|potencial y (?:la )?cinetica) (?:son|sean|seran) iguales/.test(l.s) || !/\bca[ei]\w*|\bsuelt\w+|\bsolt\w+|\bdej\w+/.test(l.s)) return null;
  const c = new Cuaderno(l, 'energia', ['mitad y mitad', 'mbyte ha mbyte']);
  if (m) c.sobraDato(m, ...SIN_MASA);
  c.dato('H', H, 'm'); c.paso('h', 'H / 2', 'm', { porque: ['La energía total es la que tenía arriba. Si las dos son iguales, cada una es la mitad, y la potencial es la mitad a la mitad de la altura.', 'Energía total ha’e oguerekova’ekue yvate. Mokõivéva peteĩchárõ, káda peteĩ ha’e mbyte, ha potencial ha’e mbyte altura mbytépe.'] });
  c.maneja.add('comparar'); c.resultado('h', ['la altura desde el suelo', 'altura yvy guive'], 'm'); c.prueba('ahí lo que cayó vale lo mismo que lo que le falta', 'upépe ho’ava’ekue ojoja ofaltávare', c.v.H - c.v.h, c.v.h);
  return c;
}

/** Subir una pendiente a velocidad constante. */
export function potenciaEnPendiente(l) {
  const m = una(l, 'M'), v = una(l, 'V'), G1 = una(l, 'G'), gq = gravedadDe(l).q;
  if (!m || !v || !G1 || !solo(l, 'MVG', gq) || !PLANO.test(l.s) || !/\bsub[ei]\w*/.test(l.s) || !/constante/.test(l.s) || !l.pide.length || !l.pide.every(p => /^(?:potencia|fuerza)$/.test(p.que)) || /rozamiento|friccion|\(aspero\)/.test(l.s)) return null;
  const c = new Cuaderno(l, 'potencia', ['sube una pendiente', 'ojupi peteĩ pendiente']);
  if (!/\(liso\)/.test(l.s)) c.supone('No hay rozamiento, porque el enunciado no lo nombra.', 'Ndaipóri rozamiento, enunciado nohenóiguinte.');
  c.dato('m', m, 'kg'); c.dato('θ', G1, '°'); c.dato('v', v, 'm/s'); ponerG(c, l); c.paso('F', 'm · g · sen θ', 'N', { porque: ['A velocidad constante, el motor solo iguala la parte del peso que tira para abajo.', 'Velocidad constante-pe, motor ojojoko peso pehẽngue ombotyryrýva iguy gotyo añoite.'] });
  if (pide(l, /^potencia$/)) c.paso('P', 'F · v', 'W');
  for (const p of l.pide) if (p.que === 'potencia') c.resultado('P', 'Pot', 'W'); else c.resultado('F', 'F', 'N');
  c.prueba('es la energía potencial que gana en cada segundo', 'ha’e energía potencial oganáva káda segundo-pe', c.v.m * c.v.g * c.v.v * Math.sin(c.v['θ'] * Math.PI / 180), c.v.F * c.v.v);
  return c;
}

/** «Subir 20 bolsas de 50 kg a 3 m en 5 minutos». */
export function variosIguales(l) {
  const m = una(l, 'M'), h = una(l, 'L'), t = una(l, 'T'), n = l.contadores.length === 1 ? l.contadores[0] : null, gq = gravedadDe(l).q, x = l.de('X')[0] ?? null;
  if (!m || !h || !n || n.n < 2 || !l.datos.every(q => [m, h, t, gq, x].includes(q)) || (x && x.marca !== n.marca && x.valor !== n.n) || !l.pide.length || !l.pide.every(p => /^(?:potencia|trabajo|energia|energia-potencial)$/.test(p.que))) return null;
  if (!/\bsub\w+|\blevant\w+|\belev\w+|\bcarg\w+|\bpon\w+ (?:sobre|en|arriba)/.test(l.s) || !new RegExp(`${n.que} (?:de |que pesan )(?:cada una |cada uno )?${m.marca}\\b|${m.marca} cada un[oa]\\b`).test(l.s)) return null;
  const c = new Cuaderno(l, t ? 'potencia' : 'trabajo', ['varios iguales', 'heta peteĩchagua']); c.contadores = true; c.maneja.add('cada'); if (x) c.usar(x);
  c.fija('n', n.n, '', ['cuántos son', 'mboýpa']); c.dato('m_{1}', m, 'kg', { nota: ['cada uno', 'káda peteĩ'] }); c.dato('h', h, 'm'); ponerG(c, l);
  c.paso('m', 'n · m_{1}', 'kg'); c.paso('W', 'm · g · h', 'J');
  for (const p of l.pide) if (p.que === 'potencia') { if (!t) return falta('potencia', ['el tiempo', 'tiempo']); if (!c.tiene('t')) c.dato('t', t, 's'); c.paso('P', 'W / t', 'W'); c.resultado('P', 'Pot', 'W'); } else c.resultado('W', 'W', 'J');
  if (t && !c.tiene('t')) c.sobraDato(t, 'Para el trabajo no importa cuánto tarda.', 'Trabajo-pe g̃uarã nimportái mboýpa otarda.');
  c.prueba('subiendo de a uno se gasta lo mismo', 'peteĩ teĩ ojejupíramo ojeporu peteĩcha', n.n * (m.si * c.v.g * h.si), c.v.W);
  return c;
}

/* ---------- Caídas cortas ---------- */

const CAE = /\b(?:cae|caen|cayo|caer|caida|cayendo)\b|\bsuelt\w*|\bsolt\w*|\bdej\w+ caer|se (?:le )?(?:resbala|desprende|desprendio|escapa)/, TIRADO = /\blanz\w+|\barroj\w+|\btir[aoe]\w*|\bdispar\w+|\bimpuls\w+|hacia arriba|horizontal|angulo|parabol/;
const SE_SUELTA = ['se suelta', 'ojepoi'];

/** Una caída desde el reposo con un solo dato que no es la altura. */
export function caidaCorta(l) {
  const gq = gravedadDe(l).q, V = una(l, 'V'), L1 = l.de('L'), T = una(l, 'T'), otros = l.datos.filter(q => q !== gq && q.letra !== 'M'), [m] = l.de('M');
  if (!l.pide.length || l.pide.length > 2 || l.de('M').length > 1 || !otros.length || otros.length > 2 || TIRADO.test(l.s) || /fuerza|energia|trabajo|potencia|resorte|\bplano\b|rampa|avion|helicoptero|globo|ascensor|\botr[oa]\b|\bdos\b/.test(l.s)) return null;
  const c = new Cuaderno(l, 'caida-libre', ['caída', 'ho’áva']), base = () => { if (m) c.sobraDato(m, ...SIN_MASA); };
  const caida = (v, nota) => { c.fija('v_{0}', 0, 'm/s', nota); ponerG(c, l); return v; };
  // «Cae a velocidad constante de 5 m/s desde 100 m»: el aire ya lo frena todo.
  if (V && L1.length === 1 && otros.length === 2 && /velocidad constante/.test(l.s) && /\bca[ei]\w*|\bdesc\w+|\bbaj\w+/.test(l.s) && l.pide.every(p => p.que === 'tiempo')) {
    base(); c.maneja.add('aire'); c.dato('v', V, 'm/s', { nota: ['constante', 'constante'] }); c.dato('h', L1[0], 'm'); c.paso('t', 'h / v', 's', { porque: ['No acelera: recorre lo mismo en cada segundo.', 'Ndoacelerái: oguata peteĩcha káda segundo-pe.'] }); c.resultado('t', 't', 's'); c.prueba('velocidad por tiempo da la altura', 'velocidad × tiempo ome’ẽ altura', c.v.v * c.v.t, c.v.h);
    return c;
  }
  // «Golpea el suelo a 14 m/s», «pasa por la ventana a 10 m/s».
  if (V && otros.length === 1 && CAE.test(l.s) && /\b(?:golpe\w+|toca\w*|toco|lleg\w+|choca\w*|choco|impact\w+|pasa\w*|paso|alcanz\w+|tiene|lleva)\b[^.?]*(?:a|con|de) (?:una (?:velocidad|rapidez) de )?$/.test(l.antes(V, 70)) && l.pide.every(p => /^(?:tiempo|altura|caida|distancia|profundidad)$/.test(p.que))) {
    base(); c.maneja.add('choque'); caida(V, SE_SUELTA); c.dato('v', V, 'm/s');
    for (const p of l.pide) if (p.que === 'tiempo') { c.paso('t', 'v / g', 's', { porque: ['Cada segundo gana 9,8 m/s.', 'Káda segundo ogana 9,8 m/s.'].map(x => (c.v.g === 9.8 ? x : x.replace('9,8', ver(c.v.g)))) }); c.resultado('t', ['lo que lleva cayendo', 'mboy tiempopa ho’a'], 's'); } else { c.paso('h', 'v² / (2 · g)', 'm'); c.resultado('h', ['lo que cayó hasta ahí', 'ho’ava’ekue upe peve'], 'm'); }
    c.prueba('sumando la caída de a tramos cortitos', 'ambojoapy rupi caída michĩmi rupi', simular(0, c.v.g, c.v.v / c.v.g).x, c.v.v ** 2 / (2 * c.v.g), 1e-4);
    return c;
  }
  // «Salta y sube 45 cm. ¿Con qué velocidad despegó?»
  if (L1.length === 1 && otros.length === 1 && /\bsalt\w+/.test(l.s) && /\b(?:sube|se eleva|alcanza|llega)\b/.test(l.s) && l.pide.length === 1 && pide(l, /^velocidad(?:-inicial)?$/) && !/\bca[ei]\w*|\bbaja|\bdesde\b/.test(l.s)) {
    base(); c.dato('h', L1[0], 'm'); ponerG(c, l); c.fija('v', 0, 'm/s', ['arriba de todo se detiene', 'yvatetépe opyta']); c.paso('v_{0}', '√(2 · g · h)', 'm/s'); c.resultado('v_{0}', ['la velocidad con que despega', 'velocidad oveve haguã'], 'm/s'); c.prueba('frenando con la gravedad sube justo eso', 'gravedad ofrenávo ojupi upéva', simular(c.v['v_{0}'], -c.v.g, c.v['v_{0}'] / c.v.g).x, c.v.h, 1e-4);
    return c;
  }
  // «Se suelta desde 2 m y rebota hasta 1,5 m»: cada altura tiene su velocidad.
  if (L1.length === 2 && otros.length === 2 && /\brebot\w+/.test(l.s) && l.pide.length === 1 && pide(l, /^velocidad(?:-final)?$/)) {
    const sube = L1.find(q => /\brebot\w+(?: \w+){0,5} $/.test(l.antes(q, 50))), baja = L1.find(q => q !== sube), q = preguntaDe(l.pide[0]);
    const antes = /antes de rebotar|\bllega\w*|\btoca\w*|\bgolpea\w*|\bcae\b/.test(q), despues = /(?:despues de|al) rebotar|\brebota\b|sale (?:para|hacia) arriba/.test(q) && !/antes de/.test(q);
    if (!sube || !baja || antes === despues) return null;
    base(); c.maneja.add('choque'); c.dato('h', antes ? baja : sube, 'm'); c.sobraDato(antes ? sube : baja, antes ? 'La altura del rebote es de después: no cambia con qué velocidad llega.' : 'La altura de donde cayó es de antes: acá cuenta la del rebote.', antes ? 'Rebote altura oiko upe rire: nomoambuéi velocidad og̃uahẽha.' : 'Altura ho’a haguégui oiko upe mboyve: ko’ápe ojepapa rebote mba’e.');
    ponerG(c, l); c.paso('v', '√(2 · g · h)', 'm/s'); c.resultado('v', antes ? ['la velocidad con que llega al piso', 'velocidad og̃uahẽha yvýpe'] : ['la velocidad con que sale del piso', 'velocidad osẽha yvýgui'], 'm/s'); c.prueba('cayendo de a tramos cortitos', 'ho’ávo michĩmi rupi', simular(0, c.v.g, c.v.v / c.v.g).x, c.v.h, 1e-4);
    return c;
  }
  // «Tarda 3 s en llegar al fondo de un pozo».
  if (T && otros.length === 1 && /\bpozo\b|\baljibe\b/.test(l.s) && l.pide.length === 1 && pide(l, /^(?:profundidad|altura|distancia)$/)) {
    const suena = /\boye\b|\boyo\b|\bescuch\w+|\bsonido\b/.test(l.s);
    if (suena && !/(?:sin (?:considerar|tener en cuenta|contar)|despreci\w+|ignor\w+) (?:el )?(?:tiempo )?(?:que (?:tarda|demora) (?:en (?:llegar|subir) )?)?(?:el |del )?sonido/.test(l.s)) return null;
    base(); for (const s of ['sonido', 'choque', 'desfase']) c.maneja.add(s);
    if (CAE.test(l.s)) caida(T, SE_SUELTA); else { c.supone('Se deja caer, sin impulso.', 'Ojepoínte, impulso’ỹre.'); caida(T, SE_SUELTA); }
    c.dato('t', T, 's'); c.paso('h', '½ · g · t²', 'm'); c.resultado('h', ['la profundidad', 'pypukukue'], 'm'); c.prueba('sumando la caída de a tramos cortitos', 'ambojoapy rupi caída michĩmi rupi', simular(0, c.v.g, c.v.t).x, c.v.h, 1e-4);
    return c;
  }
  return null;
}

/** «Desde el piso 10; cada piso mide 3 m». */
export function caidaPorPisos(l) {
  const h1 = una(l, 'L'), x = una(l, 'X'), gq = gravedadDe(l).q, [m] = l.de('M'), n = x?.valor ?? l.contadores.find(q => q.que === 'pisos')?.n;
  if (!h1 || !n || !Number.isInteger(n) || n < 2 || !solo(l, 'LXM', gq) || !CAE.test(l.s) || TIRADO.test(l.s) || !/\bcada (?:un[oa]|piso|suelo)\b|\bpor (?:piso|suelo)\b/.test(l.s) || !/\bpisos\b|\bsuelo X\d/.test(l.s) || !l.pide.length || !l.pide.every(p => /^(?:tiempo|velocidad|velocidad-final|altura)$/.test(p.que))) return null;
  const c = new Cuaderno(l, 'caida-libre', ['caída desde un edificio', 'ho’áva edificio-gui']); c.contadores = true; c.maneja.add('cada'); if (x) c.usar(x); if (m) c.sobraDato(m, ...SIN_MASA);
  c.fija('n', n, '', ['pisos', 'piso']); c.dato('h_{1}', h1, 'm', { nota: ['cada piso', 'káda piso'] }); c.fija('v_{0}', 0, 'm/s', SE_SUELTA); ponerG(c, l); c.paso('h', 'n · h_{1}', 'm'); c.supone(`Cuento ${ver(n)} pisos completos hasta el suelo.`, `Apapa ${ver(n)} piso tuichakue yvy peve.`);
  for (const p of l.pide) if (p.que === 'tiempo') { c.paso('t', '√(2 · h / g)', 's'); c.resultado('t', 't', 's'); } else if (p.que === 'altura') c.resultado('h', 'h', 'm'); else { c.paso('v', '√(2 · g · h)', 'm/s'); c.resultado('v', ['la velocidad con que llega al piso', 'velocidad og̃uahẽha yvýpe'], 'm/s'); }
  c.prueba('sumando la caída de a tramos cortitos', 'ambojoapy rupi caída michĩmi rupi', simular(0, c.v.g, Math.sqrt(2 * c.v.h / c.v.g)).x, c.v.h, 1e-4);
  return c;
}

/* ---------- Movimiento ---------- */

/** «La mitad del camino a 60 y la otra mitad a 40»: la media no es el promedio. */
export function mitadYMitad(l) {
  if (preguntaPorUnaParte(l)) return null;
  const vs = l.de('V'), [d] = l.de('L');
  if (vs.length !== 2 || !solo(l, 'VL') || l.de('L').length > 1 || l.pide.length !== 1 || !pide(l, /^velocidad(?:-media)?$/) || l.contadores.length) return null;
  const camino = /\b(?:primera )?mitad (?:de|del) (?:un |el |su |la )?(?:camino|recorrido|trayecto|viaje|distancia|ruta)\b/.test(l.s), tiempo = /\b(?:primera )?mitad (?:de|del) (?:el |su )?tiempo\b/.test(l.s);
  if (camino === tiempo || !/\b(?:otra|segunda) mitad\b|\bel resto\b/.test(l.s) || !/media|promedio/.test(l.s)) return null;
  const c = new Cuaderno(l, 'mru', ['mitad y mitad', 'mbyte ha mbyte']); c.relacion = true; for (const s of ['otro', 'parte', 'fases']) c.maneja.add(s);
  c.dato('v_{1}', vs[0], 'm/s'); c.dato('v_{2}', vs[1], 'm/s'); if (d) c.sobraDato(d, 'El largo del camino no cambia la velocidad media: se simplifica.', 'Tape puku nomoambuéi velocidad media: osimplifica.');
  if (camino) c.paso('v_{m}', '2 · v_{1} · v_{2} / (v_{1} + v_{2})', 'm/s', { porque: ['Va más tiempo a la velocidad más baja, así que la media queda más cerca de esa.', 'Oho are gueteri velocidad michĩvévape, upévare media opyta hi’aguĩve upévagui.'] }); else c.paso('v_{m}', '(v_{1} + v_{2}) / 2', 'm/s', { porque: ['Va el mismo tiempo a cada una: ahí sí es el promedio.', 'Oho peteĩchaite tiempo káda peteĩme: upépe ha’e promedio.'] });
  c.resultado('v_{m}', 'v-media', 'm/s'); const [a, b] = vs.map(q => q.si), D = d?.si ?? 1000; c.prueba('distancia total dividida por el tiempo total', 'distancia total oñemboja’óva tiempo total rehe', camino ? D / (D / 2 / a + D / 2 / b) : (a * 50 + b * 50) / 100, c.v['v_{m}']);
  return c;
}

/** Salen juntos para el mismo lado: cuánto se separan. */
export function seSeparan(l) {
  const vs = l.de('V'), d = una(l, 'L'), t = una(l, 'T');
  if (vs.length !== 2 || l.datos.length !== 3 || !(d || t) || l.pide.length !== 1 || !/mism[oa] (?:sentido|direccion|lado|rumbo)|peteĩ lado|peteicha gotyo/.test(l.s) || !/\bsepara\w*|\bdistancia (?:hay |habra )?entre\b|\bdiferencia\b|\bdista\w*/.test(l.s) || /aceler|\bfren|\bventaja\b|\balcanz/.test(l.s)) return null;
  if (!/\bjuntos\b|mism[oa] (?:lugar|punto|sitio|tiempo|momento|instante|hora)|a la vez/.test(l.s)) return null;
  if (d ? !pide(l, /^tiempo$/) : !pide(l, /^(?:distancia|razon)$/)) return null;
  const [r, k] = vs[0].si >= vs[1].si ? vs : [vs[1], vs[0]], c = new Cuaderno(l, 'mru', ['mismo sentido', 'peteĩ ládo gotyo']);
  if (r.si === k.si) return null;
  c.contadores = true; for (const s of ['otro', 'comparar', 'fases', 'desfase']) c.maneja.add(s);
  c.dato('v_{1}', r, 'm/s', { nota: ['el más rápido', 'ipya’evéva'] }); c.dato('v_{2}', k, 'm/s'); c.paso('v_{r}', 'v_{1} − v_{2}', 'm/s', { porque: ['Van para el mismo lado: se separan con la diferencia de velocidades.', 'Oho peteĩ ládo gotyo: ojei ojuehegui velocidad diferencia reheve.'] });
  if (d) { c.dato('d', d, 'm'); c.paso('t', 'd / v_{r}', 's'); c.resultado('t', 't', 's'); } else { c.dato('t', t, 's'); c.paso('d', 'v_{r} · t', 'm'); c.resultado('d', ['la distancia que los separa', 'distancia ojei haguã'], 'm'); }
  c.prueba('restando lo que recorrió cada uno', 'oñemboguévo oguatáva káda peteĩ', r.si * c.v.t - k.si * c.v.t, c.v.d);
  return c;
}

/** «Parte de un punto a 100 m del origen y se aleja a 5 m/s». */
export function desdeElOrigen(l) {
  const x0 = una(l, 'L'), v = una(l, 'V'), t = una(l, 'T');
  if (!x0 || !v || !t || l.datos.length !== 3 || l.pide.length !== 1 || !pide(l, /^(?:distancia|posicion)$/) || !/^\W*(?:del|de un|desde el|de la|de su) (?:origen|punto|semaforo|casa|poste|arbol|cruce|parada)/.test(l.despues(x0, 40)) || !/\borigen\b/.test(l.pide[0].frase) && !/^\W*del?\b/.test(l.pide[0].cola)) return null;
  const lejos = /\balej\w+/.test(l.s), cerca = /\bacerc\w+|hacia el origen/.test(l.s);
  if (lejos === cerca || /aceler|\bfren/.test(l.s)) return lejos === cerca && !/aceler|\bfren/.test(l.s) ? falta('mru', ['si se aleja o se acerca', 'oñemomombyrýpa térã oñemoag̃uípa']) : null;
  const c = new Cuaderno(l, 'mru', ['posición', 'posición']);
  c.dato('x_{0}', x0, 'm'); c.dato('v', v, 'm/s'); c.dato('t', t, 's'); c.paso('x', lejos ? 'x_{0} + v · t' : 'x_{0} − v · t', 'm', { porque: lejos ? ['Ya estaba lejos y se aleja más.', 'Mombyrýma oĩ ha oñemomombyryve.'] : ['Se acerca: se resta lo que avanza.', 'Oñemoag̃ui: oñemboguejy oguatáva.'] });
  c.resultado('x', ['la distancia al origen', 'distancia origen-gui'], 'm', Math.abs(c.v.x)); if (c.v.x < 0) c.nota('Ya pasó por el origen y quedó del otro lado.', 'Ohasáma origen rupi ha opyta ambue ládope.');
  c.prueba('sumando segundo a segundo', 'ojejoapývo segundo segundo rupi', simular(lejos ? v.si : -v.si, 0, t.si).x + x0.si, c.v.x, 1e-6);
  return c;
}

/* ---------- Un poco de otros temas ---------- */

/** Frecuencia y período de una onda. */
export function ondaCorta(l) {
  const T = una(l, 'T'), f = una(l, 'H');
  if (!/\bondas?\b|\boscila\w*|\bvibra\w*/.test(l.s) || l.datos.length !== 1 || l.pide.length !== 1 || !(T ? pide(l, /^frecuencia$/) : f && pide(l, /^periodo$/))) return null;
  const c = new Cuaderno(l, 'ondas', ['período y frecuencia', 'período ha frecuencia']);
  if (T) { c.dato('T', T, 's'); c.paso('f', '1 / T', 'Hz'); c.resultado('f', 'f', 'Hz'); } else { c.dato('f', f, 'Hz'); c.paso('T', '1 / f', 's'); c.resultado('T', 'periodo', 's'); }
  c.prueba('período por frecuencia da 1', 'período × frecuencia ome’ẽ 1', c.v.T * c.v.f, 1);
  return c;
}

/** Mezcla de agua fría y caliente. */
export function mezcla(l) {
  const ms = l.de('M'), Ts = l.de('J');
  if (ms.length !== 2 || Ts.length !== 2 || l.datos.length !== 4 || l.pide.length !== 1 || !pide(l, /^temperatura$/) || !/\bmezcl\w+|\bjunt\w+|\becha\w*|\bagreg\w+/.test(l.s) || (l.s.match(/\bagua\b/g) ?? []).length < 1 || /hielo|vapor|hierro|cobre|aluminio|plomo|metal|aceite|leche|alcohol/.test(l.s)) return null;
  const orden = [...ms, ...Ts].sort((a, b) => lugar(l, a) - lugar(l, b)).map(q => q.letra).join('');
  if (orden !== 'MJMJ') return null;
  const c = new Cuaderno(l, 'calorimetria', ['mezcla de agua', 'y jehe’a']); c.maneja.add('otro'); c.contadores = true;
  c.dato('m_{1}', ms[0], 'kg'); c.dato('T_{1}', Ts[0], '°C'); c.dato('m_{2}', ms[1], 'kg'); c.dato('T_{2}', Ts[1], '°C'); c.supone('No se pierde calor hacia afuera.', 'Ndoperdéi calor okápe.');
  c.paso('T', '(m_{1} · T_{1} + m_{2} · T_{2}) / (m_{1} + m_{2})', '°C'); c.resultado('T', ['la temperatura final', 'temperatura ipahápe'], '°C'); c.prueba('el calor que da una es el que recibe la otra', 'calor ome’ẽva peteĩ ha’e ambue ohupytýva', c.v['m_{1}'] * (c.v['T_{1}'] - c.v.T), c.v['m_{2}'] * (c.v.T - c.v['T_{2}']));
  return c;
}

export const MAS = { pendulo, resorteQueOscila, choque, retroceso, impulsoDeRebote, colgado, poleaSimple, planoLanzado, planoConColgante, quietoEnElPlano, barraConPeso, cruce, conRumbo, vectores, presionTotal, fuerzaEnElFondo, flota, pesoEnElAgua, gravitacion, subeUnaLoma, mecanicaAlSalir, mitadDeEnergia, potenciaEnPendiente, variosIguales, caidaCorta, caidaPorPisos, mitadYMitad, seSeparan, desdeElOrigen, ondaCorta, mezcla };
