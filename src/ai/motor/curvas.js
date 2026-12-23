// Giros con fuerzas y mecanismos: loma, rizo, curva con rozamiento, piedra
// atada en vertical, dos poleas con correa y las agujas del reloj.
import { Cuaderno, duda, falta, imposible, ver } from './nucleo.js';
import { ponerG, gravedadDe } from './cinematica.js';

const pide = (l, re) => l.pide.some(p => re.test(p.que));
const solo = (l, letras) => { const g = gravedadDe(l).q; return l.datos.every(q => letras.includes(q.letra) || q === g); };
const esDiametro = (l, q) => /diametro(?: \w+){0,3} $/.test(l.antes(q)) || /^ de diametro/.test(l.despues(q));
const radio = (c, l, q, sim = 'r') => { if (!esDiametro(l, q)) return c.dato(sim, q, 'm'); c.dato(`D${sim.slice(1)}`, q, 'm'); return c.paso(sim, `D${sim.slice(1)} / 2`, 'm', { porque: ['El radio es la mitad del diámetro.', 'Radio ha’e diámetro mbyte.'] }); };

/** Loma, pozo o rizo: en el punto más alto o más bajo la normal no es el peso. */
export function lomaYRizo(l) {
  const rizo = /\brizo|\blooping|circulo vertical|circunferencia vertical|vertical\w*/.test(l.s) && /\b(?:rizo|looping|gir\w+|vuelta|circulo|circunferencia|atad\w+|hilo|cuerda|soga)\b/.test(l.s), loma = /\b(?:loma|lomada|cima|colina|puente (?:curvo|arqueado)|baden|hondonada|depresion|valle)\b/.test(l.s);
  if ((!rizo && !loma) || !solo(l, 'MVL') || !l.pide.length || /horizontal|energia|desde (?:que|una) altura|se suelta/.test(l.s)) return null;
  const [m] = l.de('M'), [v] = l.de('V'), [r] = l.de('L');
  if (l.de('M').length > 1 || l.de('V').length > 1 || l.de('L').length !== 1 || l.contadores.length) return null;
  if (!/radio|curvatura|diametro|hilo|cuerda|soga/.test(`${l.antes(r)} ${l.despues(r)}`)) return null;
  const abajo = /\b(?:baden|hondonada|depresion|valle|fondo)\b|punto mas bajo|abajo de todo/.test(l.s), arriba = /\bcima\b|punto mas alto|arriba de todo|parte (?:mas alta|superior)|en lo alto|\bloma/.test(l.s) && !abajo;
  const atada = /\b(?:hilo|cuerda|soga|cordel)\b/.test(l.s);
  const c = new Cuaderno(l, 'movimiento-circular', loma ? ['el punto más alto o más bajo de una curva', 'curva yvatevéva térã iguypevéva'] : ['vuelta vertical', 'vuelta vertical']);
  for (const s of ['curva', 'aparente']) c.maneja.add(s);
  // La rapidez justa para no despegarse: el peso solo alcanza para doblar.
  if (l.pide.length === 1 && pide(l, /^velocidad$/) && !v) {
    if (!/minim|maxim|sin (?:despegar|perder contacto|caer)|no (?:despegar|caer|perder)|despeg|justo/.test(l.s) || abajo) return null;
    c.maneja.add('extremo'); c.maneja.add('negado');
    if (m) c.sobraDato(m, 'La masa se simplifica: no cambia el resultado.', 'Masa osẽ: nomoambuéi resultado.');
    radio(c, l, r); ponerG(c, l);
    c.paso('v', '√(g · r)', 'm/s', { porque: ['Justo ahí la pista (o la cuerda) no hace fuerza: el peso solo lo hace doblar.', 'Upépe pista (térã cuerda) ndojapói fuerza: peso año omojere chupe.'] });
    c.resultado('v', [loma ? 'la rapidez máxima sin despegarse' : 'la rapidez mínima arriba', loma ? 'rapidez tuichavéva odespega’ỹre' : 'rapidez michĩvéva yvatépe'], 'm/s');
    c.prueba('a esa rapidez la aceleración centrípeta es g', 'upe rapidez-pe aceleración centrípeta ha’e g', c.v.v ** 2 / c.v.r, c.v.g);
    return c;
  }
  if (l.pide.length !== 1 || !pide(l, /^(?:fuerza-normal|fuerza|tension|peso|reacciones)$/)) return null;
  if (!m || !v) return falta('movimiento-circular', ...[!m && ['la masa', 'masa'], !v && ['la rapidez', 'rapidez']].filter(Boolean));
  if (abajo === arriba) return duda('movimiento-circular', 'decime si es en el punto más alto o en el más bajo', 'ere chéve ha’épa yvatevévape térã iguypevévape');
  c.dato('m', m, 'kg'); c.dato('v', v, 'm/s'); radio(c, l, r); ponerG(c, l);
  const sim = atada ? 'T' : 'N';
  c.paso('F_{c}', 'm · v² / r', 'N', { porque: ['La fuerza que hace falta para doblar.', 'Fuerza oñeikotevẽva ojere hag̃ua.'] });
  // En una loma el centro está abajo: el peso ayuda. En un rizo, arriba, también.
  const rhs = abajo ? 'm · g + F_{c}' : loma ? 'm · g − F_{c}' : 'F_{c} − m · g';
  c.paso(sim, rhs, 'N', { porque: abajo ? ['Abajo tiene que sostener el peso y además hacerlo doblar.', 'Iguýpe ojoko va’erã peso ha avei omojere.'] : loma ? ['Arriba, parte del peso se usa para doblar: el piso aprieta menos.', 'Yvatépe, peso pehẽngue ojeipuru ojere hag̃ua: piso ojopy’ive.'] : ['Arriba el peso ya ayuda a doblar: falta el resto.', 'Yvatépe peso oipytyvõma ojere hag̃ua: ofalta hembýva.'] });
  if (c.v[sim] < -1e-9) return imposible('movimiento-circular', loma ? `a esa rapidez se despega del piso (como máximo √(g · r) = ${ver(Math.sqrt(c.v.g * c.v.r))} m/s)` : `a esa rapidez no llega a dar la vuelta (necesita al menos ${ver(Math.sqrt(c.v.g * c.v.r))} m/s arriba)`, loma ? `upe rapidez-pe odespega piso-gui (máximo √(g · r) = ${ver(Math.sqrt(c.v.g * c.v.r))} m/s)` : `upe rapidez-pe ndohupytýi ojere (oikotevẽ ${ver(Math.sqrt(c.v.g * c.v.r))} m/s yvatépe)`);
  c.resultado(sim, atada ? 'T' : 'N', 'N');
  const a = v.si ** 2 / c.v.r, neto = abajo ? c.v[sim] - m.si * c.v.g : loma ? m.si * c.v.g - c.v[sim] : m.si * c.v.g + c.v[sim];
  c.prueba('la fuerza neta hacia el centro da masa por v²/r', 'fuerza neta centro gotyo ome’ẽ masa × v²/r', neto, m.si * a);
  return c;
}

/** Curva plana: el rozamiento de las ruedas es lo que hace doblar. */
export function curvaPlana(l) {
  const us = l.datos.filter(q => q.dim === 'coeficiente');
  if (!/\bcurva\b|\brotonda\b/.test(l.s) || /peralt|inclinad/.test(l.s) || !(us.length || pide(l, /^coeficiente$/)) || l.pide.length !== 1) return null;
  const gq = gravedadDe(l).q, [r] = l.de('L'), [v] = l.de('V'), [m] = l.de('M');
  if (!l.datos.every(q => 'LVM'.includes(q.letra) || q === gq || us.includes(q)) || l.de('L').length !== 1 || us.length > 1 || l.de('V').length > 1 || l.de('M').length > 1) return null;
  if (!/radio|diametro/.test(`${l.antes(r)} ${l.despues(r)}`)) return null;
  const c = new Cuaderno(l, 'movimiento-circular', ['curva con rozamiento', 'curva rozamiento reheve']);
  for (const s of ['curva', 'rozamiento', 'extremo', 'negado']) c.maneja.add(s);
  if (m) c.sobraDato(m, 'La masa se simplifica: no cambia el resultado.', 'Masa osẽ: nomoambuéi resultado.');
  radio(c, l, r);
  const porque = ['El rozamiento (μ · m · g) es la fuerza que lo hace doblar (m · v² / r). La masa se va.', 'Rozamiento (μ · m · g) ha’e fuerza omojeréva (m · v² / r). Masa osẽ.'];
  if (us[0] && !v && pide(l, /^velocidad$/)) { c.dato('μ', us[0], ''); ponerG(c, l); c.paso('v', '√(μ · g · r)', 'm/s', { porque }); c.resultado('v', ['la velocidad máxima sin patinar', 'velocidad tuichavéva oresbala’ỹre'], 'm/s'); }
  else if (v && !us[0]) { c.dato('v', v, 'm/s'); ponerG(c, l); c.paso('μ', 'v² / (g · r)', '', { porque, cifras: 3 }); c.resultado('μ', 'mu', ''); }
  else return null;
  c.prueba('la aceleración que da el rozamiento es v² / r', 'aceleración ome’ẽva rozamiento ha’e v² / r', c.v['μ'] * c.v.g, c.v.v ** 2 / c.v.r);
  return c;
}

/** Dos poleas (o ruedas dentadas) unidas: el borde de las dos va igual de rápido. */
export function correa(l) {
  if (!/\bcorrea\b|\bcadena\b|\bengranajes?\b|\brueda dentada\b|\bbanda\b/.test(l.s) || !l.datos.every(q => 'LHWT'.includes(q.letra)) || l.de('L').length !== 2 || l.pide.length !== 1) return null;
  const [q1, q2] = l.de('L'), hs = l.de('H'), ws = l.de('W');
  if (hs.length + ws.length !== 1 || l.de('T').length) return null;
  const giro = hs[0] ?? ws[0], enTexto = [q1, q2, giro].map(q => l.s.indexOf(q.marca));
  if (!pide(l, hs[0] ? /^(?:frecuencia|vueltas)$/ : /^velocidad-angular$/)) return null;
  // ¿De cuál es el giro que me dan? La que se nombra más cerca, sin punto y coma en el medio.
  const corta = (a, b) => /[.;]|\by (?:la|el) (?:otr|segund|chic|grand|menor|mayor)/.test(l.s.slice(Math.min(a, b), Math.max(a, b)));
  const con1 = !corta(enTexto[0], enTexto[2]), con2 = !corta(enTexto[1], enTexto[2]);
  if (con1 === con2) return duda('movimiento-circular', 'no distingo cuál de las dos es la que gira así', 'ndaikuaái máva ojere upéicha');
  const c = new Cuaderno(l, 'movimiento-circular', ['dos ruedas unidas', 'mokõi rueda ojoajúva']), [A, B] = con1 ? [q1, q2] : [q2, q1], s = hs[0] ? 'f' : 'ω', u = hs[0] ? 'Hz' : 'rad/s';
  c.contadores = true; c.maneja.add('otro');
  if (esDiametro(l, q1) || esDiametro(l, q2) || /diametros/.test(l.s)) { c.dato('D_{1}', A, 'm'); c.dato('D_{2}', B, 'm'); c.paso('r_{1}', 'D_{1} / 2', 'm'); c.paso('r_{2}', 'D_{2} / 2', 'm'); } else { c.dato('r_{1}', A, 'm'); c.dato('r_{2}', B, 'm'); }
  c.dato(`${s}_{1}`, giro, u);
  c.paso(`${s}_{2}`, `${s}_{1} · r_{1} / r_{2}`, u, { porque: ['La correa obliga a que el borde de las dos vaya a la misma rapidez: la más chica gira más.', 'Correa ojapo mokõivéva rembe’y oho peteĩ rapidez-pe: imichĩvéva ojereve.'] });
  c.resultado(`${s}_{2}`, hs[0] ? 'f' : 'omega', u);
  c.prueba('el borde de las dos ruedas va igual de rápido', 'mokõive rueda rembe’y oho peteĩcha pya’e', c.v[`${s}_{1}`] * c.v['r_{1}'], c.v[`${s}_{2}`] * c.v['r_{2}']);
  return c;
}

const AGUJAS = [[/\bminutero\b/, 3600, ['el minutero da una vuelta en 1 hora', 'minutero ojere peteĩ hora-pe']], [/\bsegundero\b/, 60, ['el segundero da una vuelta en 1 minuto', 'segundero ojere peteĩ minuto-pe']], [/\bhorario\b|aguja de las horas|horero/, 43200, ['la aguja de las horas da una vuelta en 12 horas', 'hora aguja ojere 12 hora-pe']]];
/** Las agujas del reloj: el período lo sabe cualquiera que mire la hora. */
export function reloj(l) {
  const cual = AGUJAS.filter(([re]) => re.test(l.s));
  if (cual.length !== 1 || !/\breloj\b|aguja|minutero|segundero/.test(l.s) || !solo(l, 'L') || l.de('L').length > 1 || !l.pide.length) return null;
  const c = new Cuaderno(l, 'movimiento-circular', ['las agujas del reloj', 'reloj aguja-kuéra']), [r] = l.de('L');
  c.fija('T', cual[0][1], 's', cual[0][2]);
  if (r) c.dato('r', r, 'm', { nota: ['largo de la aguja', 'aguja puku'] });
  for (const p of l.pide) {
    if (p.que === 'periodo') c.resultado('T', 'periodo', 's');
    else if (p.que === 'frecuencia') { c.paso('f', '1 / T', 'Hz', { cifras: 5 }); c.resultado('f', 'f', 'Hz'); }
    else if (p.que === 'velocidad-angular') { c.paso('ω', '2 · π / T', 'rad/s', { cifras: 5 }); c.resultado('ω', 'omega', 'rad/s'); }
    else if (/^velocidad(?:-tangencial)?$/.test(p.que)) { if (!r) return falta('movimiento-circular', ['el largo de la aguja', 'aguja puku']); c.paso('v', '2 · π · r / T', 'm/s', { cifras: 5 }); c.resultado('v', 'v-tan', 'm/s'); }
    else return null;
  }
  if (c.tiene('ω')) c.prueba('el ángulo de una vuelta da 2π', 'peteĩ vuelta ángulo ome’ẽ 2π', c.v['ω'] * c.v.T, 2 * Math.PI);
  if (c.tiene('v')) c.prueba('en una vuelta la punta recorre el borde del círculo', 'peteĩ vuelta-pe punta oguata círculo rembe’y', c.v.v * c.v.T, 2 * Math.PI * r.si);
  if (c.tiene('f')) c.prueba('las vueltas por segundo coinciden con el período', 'vuelta káda segundo-pe ojojoguaite período ndive', c.v.f * c.v.T, 1);
  if (!c.pruebas.length) c.prueba('es la vuelta del reloj', 'ha’e reloj vuelta', c.v.T, cual[0][1]);
  return c;
}
// Enunciados completos aunque no traigan números: las agujas del reloj y «¿cuánto cae en el tercer segundo?».
export const RELOJ = /\bminutero\b|\bsegundero\b|aguja de las horas|\b(?:en|durante) el (?:primer|segundo|tercer|cuarto|quinto|sexto|septimo|octavo|noveno|decimo) segundo\b/;
